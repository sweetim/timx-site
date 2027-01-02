import { execFileSync } from "node:child_process"
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { match } from "ts-pattern"

type GithubRepository = {
  owner: string
  repository: string
}

type PublishOptions = {
  filePaths: string[]
  branchName: string
  remoteName: string
  dryRun: boolean
}

const VERCEL_CONFIGURATION = '{"git":{"deploymentEnabled":false}}\n'
const DISALLOWED_BRANCH_NAMES = new Set(["main", "master", "HEAD"])

function runGit(argumentsList: string[], workingDirectory?: string): string {
  return execFileSync("git", argumentsList, {
    cwd: workingDirectory,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim()
}

export function parseGithubRepositoryFromRemote(
  remoteUrl: string,
): GithubRepository {
  const normalizedUrl = remoteUrl.trim()
  const matched = match(normalizedUrl)
    .when(
      (value) => value.startsWith("git@github.com:"),
      (value) => /^git@github\.com:([^/]+)\/([^/]+?)(?:\.git)?$/.exec(value),
    )
    .when(
      (value) => value.startsWith("ssh://git@github.com/"),
      (value) =>
        /^ssh:\/\/git@github\.com\/([^/]+)\/([^/]+?)(?:\.git)?$/.exec(value),
    )
    .when(
      (value) => value.startsWith("https://github.com/"),
      (value) =>
        /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?$/.exec(value),
    )
    .otherwise(() => null)

  if (!matched?.[1] || !matched[2]) {
    throw new Error(`Unsupported GitHub remote URL format: "${normalizedUrl}".`)
  }

  return {
    owner: matched[1],
    repository: matched[2],
  }
}

function buildAltTextFromFileName(fileName: string): string {
  const extension = path.extname(fileName)
  const baseName = fileName.slice(0, fileName.length - extension.length)
  const words = baseName.replace(/[-_]+/g, " ").trim()
  if (words === "") {
    return fileName
  }
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function buildRawAssetMarkdown(
  repository: GithubRepository,
  assetBranchName: string,
  fileName: string,
): string {
  const encodedBranchPath = assetBranchName
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")
  const encodedFileName = encodeURIComponent(fileName)
  const altText = buildAltTextFromFileName(fileName)
  return `![${altText}](https://raw.githubusercontent.com/${repository.owner}/${repository.repository}/${encodedBranchPath}/${encodedFileName})`
}

function validateInputFiles(rawFilePaths: string[]): string[] {
  if (rawFilePaths.length === 0) {
    throw new Error(
      "Usage: bun .agents/skills/verify/scripts/publish-pr-assets.ts [--branch <name>] [--remote <name>] [--dry-run] <file...>",
    )
  }

  const resolvedPaths: string[] = []
  const seenFileNames = new Set<string>()
  for (const rawFilePath of rawFilePaths) {
    const resolvedPath = path.resolve(rawFilePath)
    if (!existsSync(resolvedPath) || !statSync(resolvedPath).isFile()) {
      throw new Error(`Asset file does not exist: ${resolvedPath}`)
    }
    const fileName = path.basename(resolvedPath)
    if (fileName === "vercel.json") {
      throw new Error(
        "Refusing to overwrite vercel.json on the pr-assets branch.",
      )
    }
    if (seenFileNames.has(fileName)) {
      throw new Error(`Duplicate asset file name: ${fileName}`)
    }
    seenFileNames.add(fileName)
    resolvedPaths.push(resolvedPath)
  }

  return resolvedPaths
}

function parseCommandLine(repositoryRoot: string): PublishOptions {
  const parsedArguments = parseArgs({
    allowPositionals: true,
    options: {
      branch: { type: "string" },
      remote: { type: "string", default: "origin" },
      "dry-run": { type: "boolean", default: false },
    },
  })

  const filePaths = validateInputFiles(parsedArguments.positionals)
  const rawBranchName =
    parsedArguments.values.branch
    ?? runGit(["rev-parse", "--abbrev-ref", "HEAD"], repositoryRoot)
  const branchName = rawBranchName.replace(/^pr-assets\//, "").trim()

  if (branchName === "" || DISALLOWED_BRANCH_NAMES.has(branchName)) {
    throw new Error(
      `Invalid target branch "${rawBranchName}". Pass --branch <feature-branch> or run from a feature branch.`,
    )
  }

  return {
    filePaths,
    branchName,
    remoteName: parsedArguments.values.remote,
    dryRun: parsedArguments.values["dry-run"],
  }
}

function runPublish(): void {
  const repositoryRoot = runGit(["rev-parse", "--show-toplevel"])
  const options = parseCommandLine(repositoryRoot)
  const remoteUrl = runGit(
    ["remote", "get-url", options.remoteName],
    repositoryRoot,
  )
  const githubRepository = parseGithubRepositoryFromRemote(remoteUrl)
  const assetBranchName = `pr-assets/${options.branchName}`
  const temporaryDirectory = mkdtempSync(
    path.join(os.tmpdir(), "timx-pr-assets-"),
  )
  const stagingBranchName = `__pr-assets-staging-${process.pid}-${Date.now()}`
  let worktreeCreated = false

  try {
    runGit(
      ["worktree", "add", "--detach", temporaryDirectory, "HEAD"],
      repositoryRoot,
    )
    worktreeCreated = true

    runGit(["checkout", "--orphan", stagingBranchName], temporaryDirectory)
    runGit(
      ["rm", "-rf", "--quiet", "--ignore-unmatch", "."],
      temporaryDirectory,
    )

    writeFileSync(
      path.join(temporaryDirectory, "vercel.json"),
      VERCEL_CONFIGURATION,
      "utf8",
    )

    const fileNames: string[] = []
    for (const filePath of options.filePaths) {
      const fileName = path.basename(filePath)
      copyFileSync(filePath, path.join(temporaryDirectory, fileName))
      fileNames.push(fileName)
    }

    runGit(["add", "--", "vercel.json", ...fileNames], temporaryDirectory)
    runGit(
      [
        "commit",
        "-m",
        `chore(pr-assets): upload assets for ${options.branchName}`,
      ],
      temporaryDirectory,
    )

    if (options.dryRun) {
      const treeFiles = runGit(
        ["ls-tree", "--name-only", "HEAD"],
        temporaryDirectory,
      )
      const vercelContent = runGit(
        ["show", "HEAD:vercel.json"],
        temporaryDirectory,
      )
      console.log(`Dry run for branch: ${assetBranchName}`)
      console.log("Committed files:")
      console.log(treeFiles)
      console.log(`vercel.json: ${vercelContent}`)
    } else {
      runGit(
        [
          "push",
          "--force",
          options.remoteName,
          `HEAD:refs/heads/${assetBranchName}`,
        ],
        temporaryDirectory,
      )
      console.log(`Published to branch: ${assetBranchName}`)
    }

    console.log("Markdown embeds:")
    for (const fileName of fileNames) {
      console.log(
        buildRawAssetMarkdown(githubRepository, assetBranchName, fileName),
      )
    }
  } finally {
    if (worktreeCreated) {
      try {
        runGit(
          ["worktree", "remove", "--force", temporaryDirectory],
          repositoryRoot,
        )
      } catch {
        // Fallback cleanup below removes the directory if worktree removal failed.
      }
    }
    rmSync(temporaryDirectory, { recursive: true, force: true })
    try {
      runGit(["branch", "-D", stagingBranchName], repositoryRoot)
    } catch {
      // Staging branch may not have been created if an earlier step failed.
    }
  }
}

const isDirectExecution =
  process.argv[1] !== undefined
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectExecution) {
  try {
    runPublish()
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
