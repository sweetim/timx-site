export type OgData = {
  url: string
  title: string | null
  description: string | null
  image: string | null
  siteName: string | null
  type: string | null
  twitterCard: string | null
  twitterTitle: string | null
  twitterDescription: string | null
  twitterImage: string | null
  favicon: string | null
}

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201c",
  rdquo: "\u201d",
  hellip: "\u2026",
  copy: "\u00a9",
  reg: "\u00ae",
  trade: "\u2122",
  middot: "\u00b7",
  bull: "\u2022",
  laquo: "\u00ab",
  raquo: "\u00bb",
  times: "\u00d7",
  divide: "\u00f7",
  plusmn: "\u00b1",
  euro: "\u20ac",
  pound: "\u00a3",
  yen: "\u00a5",
  cent: "\u00a2",
  deg: "\u00b0",
  sect: "\u00a7",
  para: "\u00b6",
}

const HTML_ENTITY_PATTERN = /&(?:#x([0-9a-fA-F]+)|#(\d+)|([a-zA-Z]+));/g
const TAG_ATTRIBUTE_PATTERN =
  /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g
const META_TAG_PATTERN = /<meta\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi
const LINK_TAG_PATTERN = /<link\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi
const TITLE_TAG_PATTERN = /<title\b[^>]*>([\s\S]*?)<\/title>/i

export function decodeHtmlEntities(input: string): string {
  return input.replace(
    HTML_ENTITY_PATTERN,
    (fullMatch, hexadecimalDigits, decimalDigits, entityName) => {
      if (hexadecimalDigits !== undefined || decimalDigits !== undefined) {
        const codePoint =
          hexadecimalDigits !== undefined
            ? Number.parseInt(hexadecimalDigits, 16)
            : Number.parseInt(decimalDigits, 10)
        if (
          codePoint >= 1
          && codePoint <= 0x10ffff
          && (codePoint < 0xd800 || codePoint > 0xdfff)
        ) {
          return String.fromCodePoint(codePoint)
        }
        return fullMatch
      }

      if (
        entityName !== undefined
        && Object.hasOwn(NAMED_HTML_ENTITIES, entityName)
      ) {
        return NAMED_HTML_ENTITIES[entityName]
      }

      return fullMatch
    },
  )
}

function parseTagAttributes(tagBody: string): Record<string, string> {
  const attributes: Record<string, string> = Object.create(null)
  TAG_ATTRIBUTE_PATTERN.lastIndex = 0

  let matchResult: RegExpExecArray | null
  while ((matchResult = TAG_ATTRIBUTE_PATTERN.exec(tagBody)) !== null) {
    const attributeName = matchResult[1].toLowerCase()
    if (Object.hasOwn(attributes, attributeName)) continue

    const rawValue = matchResult[2] ?? matchResult[3] ?? matchResult[4] ?? ""
    attributes[attributeName] = decodeHtmlEntities(rawValue)
  }

  return attributes
}

export function extractMeta(html: string): OgData {
  const propertyValues = new Map<string, string>()
  const nameValues = new Map<string, string>()

  META_TAG_PATTERN.lastIndex = 0
  let metaMatch: RegExpExecArray | null
  while ((metaMatch = META_TAG_PATTERN.exec(html)) !== null) {
    const attributes = parseTagAttributes(metaMatch[1])
    if (!Object.hasOwn(attributes, "content")) continue

    const contentValue = attributes.content
    const propertyName = attributes.property?.trim().toLowerCase()
    if (propertyName && !propertyValues.has(propertyName)) {
      propertyValues.set(propertyName, contentValue)
    }

    const metaName = attributes.name?.trim().toLowerCase()
    if (metaName && !nameValues.has(metaName)) {
      nameValues.set(metaName, contentValue)
    }
  }

  const titleMatch = html.match(TITLE_TAG_PATTERN)
  const decodedTitle = titleMatch
    ? decodeHtmlEntities(titleMatch[1]).trim()
    : ""
  const fallbackTitle = decodedTitle.length > 0 ? decodedTitle : null

  let favicon: string | null = null
  LINK_TAG_PATTERN.lastIndex = 0
  let linkMatch: RegExpExecArray | null
  while ((linkMatch = LINK_TAG_PATTERN.exec(html)) !== null) {
    const attributes = parseTagAttributes(linkMatch[1])
    const relation = attributes.rel?.trim().toLowerCase()
    if (relation !== "icon" && relation !== "shortcut icon") continue

    const hrefValue = attributes.href?.trim()
    if (hrefValue) {
      favicon = hrefValue
      break
    }
  }

  const title =
    propertyValues.get("og:title")
    ?? nameValues.get("og:title")
    ?? fallbackTitle
  const description =
    propertyValues.get("og:description")
    ?? nameValues.get("og:description")
    ?? nameValues.get("description")
    ?? null
  const image =
    propertyValues.get("og:image")
    ?? nameValues.get("og:image")
    ?? propertyValues.get("og:image:url")
    ?? nameValues.get("og:image:url")
    ?? null
  const siteName =
    propertyValues.get("og:site_name") ?? nameValues.get("og:site_name") ?? null
  const type =
    propertyValues.get("og:type") ?? nameValues.get("og:type") ?? null
  const twitterCard =
    nameValues.get("twitter:card") ?? propertyValues.get("twitter:card") ?? null
  const twitterTitle =
    nameValues.get("twitter:title")
    ?? propertyValues.get("twitter:title")
    ?? null
  const twitterDescription =
    nameValues.get("twitter:description")
    ?? propertyValues.get("twitter:description")
    ?? null
  const twitterImage =
    nameValues.get("twitter:image")
    ?? propertyValues.get("twitter:image")
    ?? null

  return {
    url: "",
    title,
    description,
    image,
    siteName,
    type,
    twitterCard,
    twitterTitle,
    twitterDescription,
    twitterImage,
    favicon,
  }
}
