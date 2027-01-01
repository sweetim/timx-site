"use client"

import clsx from "clsx"
import { AlignLeft, Braces, Check, Copy, Hash, List, X } from "lucide-react"
import {
  type FC,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import Markdown from "react-markdown"
import remarkGfm from "remark-gfm"

type ViewMode = "text" | "json" | "jsonl" | "markdown"

type CellDialogProps = {
  columnName: string
  value: string
  onClose: () => void
}

function detectMode(value: string): ViewMode {
  const trimmed = value.trim()
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      JSON.parse(trimmed)
      return "json"
    } catch {}
  }
  const lines = trimmed.split("\n")
  if (
    lines.length > 1
    && lines.every((line) => {
      try {
        JSON.parse(line.trim())
        return line.trim().length > 0
      } catch {
        return false
      }
    })
  ) {
    return "jsonl"
  }
  if (
    trimmed.includes("\n")
    && (trimmed.includes("# ")
      || trimmed.includes("- ")
      || trimmed.includes("* ")
      || trimmed.includes("```"))
  ) {
    return "markdown"
  }
  return "text"
}

const VIEW_MODES: { mode: ViewMode; label: string; icon: typeof AlignLeft }[] =
  [
    { mode: "text", label: "Text", icon: AlignLeft },
    { mode: "json", label: "JSON", icon: Braces },
    { mode: "jsonl", label: "JSONL", icon: List },
    { mode: "markdown", label: "Markdown", icon: Hash },
  ]

function formatJson(value: string): string {
  try {
    return JSON.stringify(JSON.parse(value.trim()), null, 2)
  } catch {
    return value
  }
}

function formatJsonl(value: string): string {
  return value
    .split("\n")
    .map((line) => {
      try {
        return JSON.stringify(JSON.parse(line.trim()), null, 2)
      } catch {
        return line
      }
    })
    .join("\n")
}

const JSON_TOKEN_RE =
  /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b|true|false|null|[{}[\]:,]/g

function highlightJson(formatted: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  JSON_TOKEN_RE.lastIndex = 0
  while ((match = JSON_TOKEN_RE.exec(formatted)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(formatted.slice(lastIndex, match.index))
    }
    const token = match[0]
    let className: string
    if (token === "true" || token === "false") {
      className = "text-dev-syntax-boolean"
    } else if (token === "null") {
      className = "text-dev-syntax-null"
    } else if (
      token === "{"
      || token === "}"
      || token === "["
      || token === "]"
      || token === ":"
      || token === ","
    ) {
      className = "text-dev-syntax-punctuation"
    } else if (token.startsWith('"')) {
      const afterToken = formatted.slice(JSON_TOKEN_RE.lastIndex)
      className = /^\s*:/.test(afterToken)
        ? "text-dev-syntax-property"
        : "text-dev-syntax-string"
    } else {
      className = "text-dev-syntax-number"
    }
    nodes.push(
      <span
        key={match.index}
        className={className}
      >
        {token}
      </span>,
    )
    lastIndex = JSON_TOKEN_RE.lastIndex
  }
  if (lastIndex < formatted.length) {
    nodes.push(formatted.slice(lastIndex))
  }
  return nodes
}

function highlightJsonl(formatted: string): React.ReactNode[] {
  const lines = formatted.split("\n")
  return lines.flatMap((line, i) => {
    const highlighted = highlightJson(line)
    if (i < lines.length - 1) {
      highlighted.push("\n")
    }
    return highlighted
  })
}

const CellDialog: FC<CellDialogProps> = ({ columnName, value, onClose }) => {
  const dialogRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<ViewMode>(() => detectMode(value))
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }, [value])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        onClose()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = ""
    }
  }, [onClose])

  const formatted = useMemo(() => {
    switch (mode) {
      case "json":
        return formatJson(value)
      case "jsonl":
        return formatJsonl(value)
      default:
        return value
    }
  }, [mode, value])

  const highlighted = useMemo(() => {
    switch (mode) {
      case "json":
        return highlightJson(formatted)
      case "jsonl":
        return highlightJsonl(formatted)
      default:
        return null
    }
  }, [mode, formatted])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close cell dialog"
        className="absolute inset-0 bg-black/60 cursor-default"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cell-dialog-title"
        tabIndex={-1}
        className="relative bg-dev-surface border border-dev-border rounded-lg shadow-2xl max-w-2xl w-full max-h-[90dvh] sm:max-h-[80vh] flex flex-col"
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-dev-border">
          <h2
            id="cell-dialog-title"
            className="text-sm font-medium text-dev-text truncate"
          >
            {columnName}
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex rounded-md border border-dev-border overflow-hidden">
              {VIEW_MODES.map(({ mode: m, label, icon: Icon }) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => setMode(m)}
                  aria-label={`View as ${label}`}
                  title={label}
                  className={clsx(
                    "inline-flex min-h-9 min-w-9 sm:min-h-0 sm:min-w-0 items-center justify-center px-1.5 py-1 transition-colors cursor-pointer",
                    mode === m
                      ? "bg-dev-inset text-dev-text"
                      : "bg-dev-surface text-dev-text-secondary hover:text-dev-text",
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="inline-flex min-h-9 min-w-9 sm:min-h-0 sm:min-w-0 items-center justify-center text-dev-text-secondary hover:text-dev-text cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto min-h-0 relative group">
          {mode === "markdown" ? (
            <div className="px-4 py-3 prose prose-invert prose-sm max-w-none text-dev-text">
              <Markdown remarkPlugins={[remarkGfm]}>{value}</Markdown>
            </div>
          ) : highlighted ? (
            <pre className="px-4 py-3 font-mono text-xs whitespace-pre-wrap break-all">
              {highlighted}
            </pre>
          ) : (
            <pre className="px-4 py-3 font-mono text-xs text-dev-text whitespace-pre-wrap break-all">
              {formatted}
            </pre>
          )}
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy cell value"
            className="absolute top-2 right-2 inline-flex min-h-9 min-w-9 sm:min-h-0 sm:min-w-0 items-center justify-center p-1 rounded bg-dev-surface border border-dev-border text-dev-text-secondary hover:text-dev-text opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
            title="Copy"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default CellDialog
