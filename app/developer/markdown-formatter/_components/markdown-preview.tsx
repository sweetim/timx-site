import clsx from "clsx"
import type { FC } from "react"
import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

type MarkdownPreviewProps = {
  content: string
  className?: string
}

const PREVIEW_STYLES = [
  "text-dev-text text-sm leading-relaxed",
  "[&_p]:my-2",
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2",
  "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2",
  "[&_li]:my-0.5",
  "[&_a]:text-dev-link [&_a]:underline",
  "[&_code]:bg-dev-inset [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_code]:font-mono",
  "[&_pre]:bg-dev-inset [&_pre]:p-3 [&_pre]:rounded [&_pre]:overflow-auto [&_pre]:my-2",
  "[&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-sm",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-dev-border-muted [&_blockquote]:pl-3 [&_blockquote]:text-dev-text-secondary [&_blockquote]:my-2",
  "[&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:border-collapse [&_table]:my-3",
  "[&_th]:border [&_th]:border-dev-border [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:bg-dev-button [&_th]:font-medium",
  "[&_td]:border [&_td]:border-dev-border [&_td]:px-2 [&_td]:py-1",
  "[&_hr]:border-dev-border [&_hr]:my-4",
  "[&_img]:max-w-full",
]

const PREVIEW_COMPONENTS: Components = {
  h1: ({ children }) => (
    <h2 className="mt-4 mb-2 text-lg font-semibold">{children}</h2>
  ),
  h2: ({ children }) => (
    <h3 className="mt-4 mb-2 text-base font-semibold">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 className="mt-3 mb-1 text-sm font-semibold">{children}</h4>
  ),
  h4: ({ children }) => (
    <h5 className="mt-2 mb-1 text-sm font-semibold">{children}</h5>
  ),
  h5: ({ children }) => (
    <h6 className="mt-2 mb-1 text-sm font-semibold">{children}</h6>
  ),
  h6: ({ children }) => (
    <p className="mt-2 mb-1 text-sm font-semibold">{children}</p>
  ),
}

const MarkdownPreview: FC<MarkdownPreviewProps> = ({ content, className }) => {
  return (
    <div className={clsx(PREVIEW_STYLES, className)}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={PREVIEW_COMPONENTS}
      >
        {content}
      </Markdown>
    </div>
  )
}

export default MarkdownPreview
