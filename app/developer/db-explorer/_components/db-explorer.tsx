"use client"

import clsx from "clsx"
import { PanelLeft, Upload, X } from "lucide-react"
import {
  type FC,
  type ReactNode,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react"
import { match } from "ts-pattern"
import {
  dbExplorerReducer,
  initialDbExplorerState,
} from "./db-explorer-reducer"
import EmptyState from "./empty-state"
import QueryEditor from "./query-editor"
import ResultView from "./result-view"
import TableSidebar from "./table-sidebar"
import { escapeSqlIdentifier, PAGE_SIZE } from "./types"
import useDbWorker from "./use-db-worker"
import { loadFileFromHandle, useFileHandles } from "./use-file-handle"

const isFileSystemAccessSupported =
  typeof window !== "undefined" && "showOpenFilePicker" in window

const DbExplorer: FC<{
  landingHeader: ReactNode
  landingFeatures: ReactNode
}> = ({ landingHeader, landingFeatures }) => {
  const [state, dispatch] = useReducer(
    dbExplorerReducer,
    initialDbExplorerState,
  )
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const {
    dbState,
    selectedTable,
    tableData,
    tableLoading,
    query,
    queryResult,
    queryRunning,
    page,
    fileName,
  } = state
  const fileInputRef = useRef<HTMLInputElement>(null)
  const requestIdRef = useRef(0)

  const { recentFiles, addHandle, removeHandle, refreshFiles } =
    useFileHandles()

  const {
    initDb,
    execQuery,
    getTablePage,
    closeDb: closeDbWorker,
  } = useDbWorker({
    onCountUpdate: (index, rowCount) =>
      dispatch({ type: "UPDATE_TABLE_COUNT", index, rowCount }),
  })

  const loadDb = useCallback(
    (file: File) => {
      dispatch({ type: "LOAD_START", fileName: file.name })

      initDb(file)
        .then(({ tables }) => {
          dispatch({ type: "LOAD_READY", tables })
        })
        .catch((err: unknown) => {
          const message =
            err instanceof Error ? err.message : "Failed to open database"
          dispatch({ type: "LOAD_ERROR", message })
        })
    },
    [initDb],
  )

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) loadDb(file)
    },
    [loadDb],
  )

  const selectTable = useCallback(
    (name: string) => {
      if (dbState.phase !== "ready") return
      setIsSidebarOpen(false)
      const queryStr = `SELECT * FROM ${escapeSqlIdentifier(name)}`
      dispatch({
        type: "SELECT_TABLE",
        name,
        tableData: null,
        query: queryStr,
      })
      const requestId = ++requestIdRef.current
      getTablePage(name, PAGE_SIZE, 0).then((result) => {
        if (result && requestId === requestIdRef.current) {
          dispatch({
            type: "SELECT_TABLE",
            name,
            tableData: result,
            query: queryStr,
          })
        }
      })
    },
    [dbState, getTablePage],
  )

  const loadPage = useCallback(
    (newPage: number) => {
      if (dbState.phase !== "ready" || !selectedTable) return
      dispatch({
        type: "SET_PAGE",
        page: newPage,
        tableData: null,
      })
      const requestId = ++requestIdRef.current
      getTablePage(selectedTable, PAGE_SIZE, newPage * PAGE_SIZE).then(
        (result) => {
          if (requestId === requestIdRef.current) {
            dispatch({ type: "SET_PAGE", page: newPage, tableData: result })
          }
        },
      )
    },
    [dbState, selectedTable, getTablePage],
  )

  const runQuery = useCallback(() => {
    if (dbState.phase !== "ready" || !query.trim() || queryRunning) return

    dispatch({ type: "SET_QUERY_RUNNING", running: true })

    execQuery(query)
      .then((result) => {
        dispatch({ type: "SET_QUERY_RESULT", result })
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error ? err.message : "Query execution failed"
        dispatch({ type: "SET_QUERY_RESULT", result: message })
      })
  }, [dbState, query, queryRunning, execQuery])

  const closeDb = useCallback(() => {
    setIsSidebarOpen(false)
    closeDbWorker().catch(() => {})
    dispatch({ type: "RESET" })
  }, [closeDbWorker])

  useEffect(() => {
    if (!isSidebarOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSidebarOpen(false)
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [isSidebarOpen])

  const openFilePicker = useCallback(async () => {
    if (isFileSystemAccessSupported) {
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [
            {
              description: "SQLite databases",
              accept: {
                "application/x-sqlite3": [".db", ".sqlite", ".sqlite3"],
              },
            },
          ],
        })
        const file = await handle.getFile()
        loadDb(file)
        addHandle(handle).catch(() => {})
      } catch {}
    } else {
      fileInputRef.current?.click()
    }
  }, [addHandle, loadDb])

  const handleOpenRecent = useCallback(
    async (name: string) => {
      dispatch({ type: "LOAD_START", fileName: name })
      try {
        const file = await loadFileFromHandle(name)
        if (file) {
          await refreshFiles()
          loadDb(file)
        } else {
          dispatch({ type: "RESET" })
        }
      } catch {
        dispatch({ type: "RESET" })
      }
    },
    [loadDb, refreshFiles],
  )

  const setQuery = useCallback(
    (q: string) => dispatch({ type: "SET_QUERY", query: q }),
    [],
  )

  return (
    <div
      className={clsx(
        "flex flex-col bg-dev-canvas text-dev-text",
        dbState.phase === "ready" ? "h-full" : "min-h-full",
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".db,.sqlite,.sqlite3"
        className="hidden"
        onChange={handleFileChange}
      />
      {match(dbState)
        .with({ phase: "empty" }, () => (
          <EmptyState
            landingHeader={landingHeader}
            landingFeatures={landingFeatures}
            recentFiles={recentFiles}
            onRemoveRecent={removeHandle}
            onOpenRecent={handleOpenRecent}
            onOpenFilePicker={openFilePicker}
          />
        ))
        .with({ phase: "loading" }, () => (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-dev-text-secondary">Loading database...</div>
          </div>
        ))
        .with({ phase: "error" }, ({ message }) => (
          <div className="flex-1 flex items-center justify-center px-4 py-6">
            <div className="text-center">
              <div className="text-dev-accent-red mb-2">Error: {message}</div>
              <button
                type="button"
                className="inline-flex min-h-10 sm:min-h-0 items-center gap-2 px-4 py-2 rounded bg-dev-button hover:bg-dev-button-hover transition-colors cursor-pointer text-dev-text"
                onClick={() => {
                  dispatch({ type: "RESET" })
                  if (fileInputRef.current) fileInputRef.current.value = ""
                }}
              >
                Try Again
              </button>
            </div>
          </div>
        ))
        .with({ phase: "ready" }, ({ tables }) => (
          <div className="flex flex-1 flex-col md:flex-row overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-dev-border bg-dev-inset px-3 py-2 md:hidden">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="inline-flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded bg-dev-button px-3 py-2 text-xs font-medium text-dev-text transition-colors hover:bg-dev-button-hover cursor-pointer"
              >
                <PanelLeft className="size-4 shrink-0" />
                <span className="truncate">
                  {selectedTable
                    ? `${selectedTable} · Tables (${tables.length})`
                    : `Tables (${tables.length})`}
                </span>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={openFilePicker}
                  aria-label="Open a different database"
                  title="Open a different database"
                  className="inline-flex size-10 items-center justify-center rounded bg-dev-button text-dev-text-secondary transition-colors hover:bg-dev-button-hover hover:text-dev-text cursor-pointer"
                >
                  <Upload size={16} />
                </button>
                <button
                  type="button"
                  onClick={closeDb}
                  aria-label="Close database"
                  title="Close database"
                  className="inline-flex size-10 items-center justify-center rounded bg-dev-button text-dev-text-secondary transition-colors hover:bg-dev-button-hover hover:text-dev-text cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="hidden md:flex">
              <TableSidebar
                fileName={fileName}
                tables={tables}
                selectedTable={selectedTable}
                onSelectTable={selectTable}
                onOpenFilePicker={openFilePicker}
                onCloseDb={closeDb}
              />
            </div>

            {isSidebarOpen ? (
              <div className="fixed inset-0 z-40 flex md:hidden">
                <button
                  type="button"
                  aria-label="Close tables drawer"
                  onClick={() => setIsSidebarOpen(false)}
                  className="no-bounce absolute inset-0 bg-black/60 cursor-default"
                />
                <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col shadow-2xl overscroll-contain">
                  <TableSidebar
                    fileName={fileName}
                    tables={tables}
                    selectedTable={selectedTable}
                    onSelectTable={selectTable}
                    onOpenFilePicker={() => {
                      setIsSidebarOpen(false)
                      void openFilePicker()
                    }}
                    onCloseDb={() => setIsSidebarOpen(false)}
                    className="w-full h-full border-r border-dev-border"
                  />
                </div>
              </div>
            ) : null}

            <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
              <QueryEditor
                query={query}
                tables={tables}
                queryRunning={queryRunning}
                onQueryChange={setQuery}
                onRunQuery={runQuery}
              />
              <ResultView
                queryResult={queryResult}
                queryRunning={queryRunning}
                tableData={tableData}
                tableLoading={tableLoading}
                selectedTable={selectedTable}
                tables={tables}
                page={page}
                onLoadPage={loadPage}
              />
            </div>
          </div>
        ))
        .exhaustive()}
    </div>
  )
}

export default DbExplorer
