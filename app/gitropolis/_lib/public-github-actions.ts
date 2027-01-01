"use server"

import type { YearSelection } from "../_components/types"
import {
  fetchPublicGithubContributions,
  type PublicGithubDataResult,
} from "./public-github"

export async function fetchPublicGithubYearAction(
  username: string,
  yearSelection: YearSelection,
): Promise<PublicGithubDataResult> {
  return fetchPublicGithubContributions(username, yearSelection)
}
