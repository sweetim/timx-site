import type { Metadata } from "next"
import {
  BreadcrumbListJsonLd,
  WebApplicationJsonLd,
} from "@/app/_components/json-ld"
import { buildPageMetadata, SITE_ORIGIN } from "@/app/_lib/metadata"
import { ToolGuideSection } from "../_components/tool-guide-section"
import LlmUsage from "./_components/llm-usage"
import { LlmUsageInfo } from "./_components/llm-usage-info"

const pagePath = "/developer/llm-usage"
const pageUrl = `${SITE_ORIGIN}${pagePath}`
const pageDescription =
  "Compare live LLM API pricing across OpenAI, Anthropic, Google, DeepSeek, and more via OpenRouter. Filter free models and estimate prompt and output costs."

export const metadata: Metadata = buildPageMetadata({
  title: "LLM API Pricing Comparison & Token Calculator",
  description: pageDescription,
  path: pagePath,
  openGraphImagePath: "/llm-pricing-og.jpg",
  openGraphImageAlt:
    "LLM API Pricing Comparison and Token Cost Calculator powered by live OpenRouter data",
})

export default function LlmUsagePage() {
  return (
    <>
      <BreadcrumbListJsonLd
        items={[
          { name: "Home", url: SITE_ORIGIN },
          { name: "Developer Tools", url: `${SITE_ORIGIN}/developer` },
          { name: "LLM Pricing", url: pageUrl },
        ]}
      />
      <WebApplicationJsonLd
        name="LLM Pricing Comparison"
        description={pageDescription}
        url={pageUrl}
        applicationCategory="DeveloperApplication"
        screenshot="/llm-pricing-og.jpg"
        featureList={[
          "Compare live LLM prompt, completion, and cache token pricing per 1M tokens",
          "Filter free models and models released in the last 7, 30, or 90 days",
          "Sort across OpenAI, Anthropic, Google, DeepSeek, Qwen, Mistral, and more",
          "Estimate exact request and monthly bills with the interactive token cost calculator",
        ]}
      />
      <LlmUsage>
        <LlmUsageInfo />
      </LlmUsage>
      <ToolGuideSection
        identifier="llm-pricing-faq"
        heading="LLM Pricing FAQ & Related Tools"
        overview="Use live OpenRouter catalog pricing to evaluate model cost-efficiency before locking an AI provider into production workflows, coding assistants, or batch pipelines."
        privacyNote="Fetches public pricing directly from the OpenRouter API in your browser"
        highlights={[
          {
            title: "Per-1M token transparency",
            description:
              "Compare prompt input, cache read, and completion output rates side by side across hundreds of hosted models.",
          },
          {
            title: "Fresh release & free filters",
            description:
              "Narrow the catalog to newly launched models or zero-cost endpoints when prototyping and benchmarking.",
          },
          {
            title: "Interactive cost calculator",
            description:
              "Enter your expected prompt, cached, and completion token counts to rank every model by total request cost.",
          },
        ]}
        frequentlyAskedQuestions={[
          {
            question: "Where does the LLM pricing data come from?",
            answer:
              "Model listings, context windows, and per-token rates are fetched live from the public OpenRouter models API directly in your browser.",
          },
          {
            question: "Why do completion tokens cost more than prompt tokens?",
            answer:
              "Generating output tokens requires sequential decoding passes per token, whereas input prompt tokens are processed in parallel. As a result, output pricing is often 2x to 5x higher than input pricing.",
          },
          {
            question: "How much can prompt caching reduce my LLM bill?",
            answer:
              "For workflows with large repeated system prompts or codebases, cache read tokens are frequently discounted by 75% to 90% compared to uncached input tokens.",
          },
        ]}
        relatedToolSlugs={["json-viewer", "openapi-viewer", "markdown-formatter"]}
      />
    </>
  )
}
