"use server"

import {
  fetchPublicGithubContributions,
  type PublicGithubDataResult,
} from "./public-github"

export async function fetchPublicGithubYearAction(
  username: string,
  year: number,
): Promise<PublicGithubDataResult> {
  return fetchPublicGithubContributions(username, year)
}
