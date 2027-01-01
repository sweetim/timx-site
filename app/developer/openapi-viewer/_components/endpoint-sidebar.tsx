import clsx from "clsx"
import { ChevronDown, ChevronRight, Lock, X } from "lucide-react"
import { METHOD_BG, METHOD_COLORS } from "../_lib/constants"
import type {
  EndpointGroup,
  OpenApiOperation,
  OpenApiSecurityRequirement,
} from "./types"

function hasAuthorization(
  endpoint: OpenApiOperation,
  specSecurity: OpenApiSecurityRequirement[] | undefined,
): boolean {
  const security = endpoint.security ?? specSecurity
  return Boolean(
    security?.length
      && security.every((requirement) => Object.keys(requirement).length > 0),
  )
}

function EndpointSidebar({
  specTitle,
  specVersion,
  specServers,
  specSecurity,
  fileName,
  endpoints,
  selectedEndpoint,
  expandedGroups,
  onToggleGroup,
  onSelectEndpoint,
  onClose,
  className,
}: {
  specTitle: string
  specVersion: string
  specServers?: { url: string; description?: string }[]
  specSecurity?: OpenApiSecurityRequirement[]
  fileName: string | null
  endpoints: EndpointGroup[]
  selectedEndpoint: OpenApiOperation | null
  expandedGroups: Set<string>
  onToggleGroup: (tag: string) => void
  onSelectEndpoint: (endpoint: OpenApiOperation) => void
  onClose?: () => void
  className?: string
}) {
  return (
    <div
      className={clsx(
        "flex flex-col overflow-hidden bg-dev-canvas",
        className ?? "w-72 shrink-0 border-r border-dev-border",
      )}
    >
      <div className="px-3 py-2 border-b border-dev-border">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-dev-text truncate">
              {specTitle}
            </div>
            <div className="text-xs text-dev-text-secondary">
              v{specVersion}
              {fileName && <span className="ml-2">— {fileName}</span>}
            </div>
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close endpoints"
              className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded text-dev-text-secondary transition-colors hover:bg-dev-button hover:text-dev-text cursor-pointer"
            >
              <X size={16} />
            </button>
          ) : null}
        </div>
        {specServers && specServers.length > 0 && (
          <div className="text-xs text-dev-link font-mono mt-1 truncate">
            {specServers[0].url}
          </div>
        )}
      </div>
      <div className="flex-1 overflow-auto overscroll-contain">
        {endpoints.map((group) => {
          const isExpanded = expandedGroups.has(group.tag)
          return (
            <div key={group.tag}>
              <button
                type="button"
                className="w-full min-h-10 sm:min-h-0 flex items-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-medium text-dev-text-secondary uppercase tracking-wider bg-dev-inset sticky top-0 cursor-pointer hover:bg-dev-button-hover transition-colors"
                onClick={() => onToggleGroup(group.tag)}
              >
                {isExpanded ? (
                  <ChevronDown size={12} />
                ) : (
                  <ChevronRight size={12} />
                )}
                {group.tag}
                <span className="ml-auto bg-dev-button text-dev-text-secondary text-[10px] px-1.5 py-0.5 rounded-full font-normal normal-case tracking-normal">
                  {group.endpoints.length}
                </span>
              </button>
              {isExpanded
                && group.endpoints.map((endpoint) => {
                  const isSelected =
                    selectedEndpoint?.method === endpoint.method
                    && selectedEndpoint?.path === endpoint.path
                  const requiresAuthorization = hasAuthorization(
                    endpoint,
                    specSecurity,
                  )
                  return (
                    <button
                      key={`${endpoint.method}-${endpoint.path}`}
                      type="button"
                      className={clsx(
                        "w-full min-h-11 sm:min-h-0 text-left px-3 py-2.5 sm:py-2 flex items-center gap-2 transition-colors cursor-pointer",
                        isSelected ? "bg-dev-surface" : "hover:bg-dev-inset",
                      )}
                      onClick={() => onSelectEndpoint(endpoint)}
                    >
                      <span
                        className={clsx(
                          "text-xs font-mono font-bold uppercase px-1.5 py-0.5 rounded min-w-[44px] text-center",
                          METHOD_BG[endpoint.method],
                          METHOD_COLORS[endpoint.method],
                        )}
                      >
                        {endpoint.method}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-mono text-dev-text truncate">
                          {endpoint.path}
                        </div>
                        {endpoint.summary && (
                          <div className="text-xs text-dev-text-secondary truncate">
                            {endpoint.summary}
                          </div>
                        )}
                      </div>
                      {requiresAuthorization && (
                        <span
                          role="img"
                          aria-label="Requires authorization"
                          title="Requires authorization"
                          className="text-dev-accent-purple shrink-0"
                        >
                          <Lock size={13} />
                        </span>
                      )}
                      {endpoint.deprecated && (
                        <span className="text-xs text-dev-accent-orange shrink-0">
                          deprecated
                        </span>
                      )}
                    </button>
                  )
                })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { EndpointSidebar }
