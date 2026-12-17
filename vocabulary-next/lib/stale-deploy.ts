/**
 * After a deploy, a page the browser kept from before can ask for app files
 * (/_next/static/...) that the deploy replaced. They fail to load and the app
 * shows "Application error" or a blank screen. A fresh load fixes it, so we
 * reload once. A 30-second guard stops reload loops if something else is wrong.
 */

export const STALE_DEPLOY_RELOAD_KEY = "stale-deploy-reload-at"
export const STALE_DEPLOY_RELOAD_GUARD_MS = 30_000

/** Errors that mean "this app file could not be loaded". */
export function isStaleDeployError(error: unknown): boolean {
  if (!error) return false
  const name = typeof error === "object" && error !== null && "name" in error ? String(error.name) : ""
  const message =
    typeof error === "string"
      ? error
      : typeof error === "object" && error !== null && "message" in error
        ? String(error.message)
        : ""
  return (
    name === "ChunkLoadError" ||
    /Loading (CSS )?chunk [\w-]+ failed/i.test(message) ||
    /Failed to fetch dynamically imported module/i.test(message) ||
    /error loading dynamically imported module/i.test(message) ||
    /Importing a module script failed/i.test(message)
  )
}

type ReloadDeps = {
  storage: Pick<Storage, "getItem" | "setItem">
  now: () => number
  reload: () => void
}

/** Reloads unless we already reloaded in the last 30 seconds. Returns true if it reloaded. */
export function reloadOnceForStaleDeploy(deps?: ReloadDeps): boolean {
  const { storage, now, reload } = deps ?? {
    storage: window.sessionStorage,
    now: () => Date.now(),
    reload: () => window.location.reload(),
  }
  try {
    const last = Number(storage.getItem(STALE_DEPLOY_RELOAD_KEY) || 0)
    if (now() - last < STALE_DEPLOY_RELOAD_GUARD_MS) return false
    storage.setItem(STALE_DEPLOY_RELOAD_KEY, String(now()))
  } catch {
    // No storage (e.g. blocked): don't reload, so we can't loop.
    return false
  }
  reload()
  return true
}

/**
 * Runs as an inline script in <head>, before the app's own files load, so it
 * also catches files that fail before React starts. Self-contained on purpose:
 * it is turned into a string with toString(), so it can't use the helpers above.
 */
export function installStaleDeployReload(win: Window) {
  const KEY = "stale-deploy-reload-at"
  const GUARD_MS = 30000
  const isStale = (error: unknown) => {
    if (!error) return false
    const e = error as { name?: unknown; message?: unknown }
    const name = typeof error === "object" ? String(e.name || "") : ""
    const message = typeof error === "string" ? error : String((typeof error === "object" && e.message) || "")
    return (
      name === "ChunkLoadError" ||
      /Loading (CSS )?chunk [\w-]+ failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i.test(
        message,
      )
    )
  }
  const reloadOnce = () => {
    try {
      const last = Number(win.sessionStorage.getItem(KEY) || 0)
      if (Date.now() - last < GUARD_MS) return
      win.sessionStorage.setItem(KEY, String(Date.now()))
    } catch {
      return
    }
    win.location.reload()
  }
  win.addEventListener(
    "error",
    (event) => {
      const target = event.target as (HTMLScriptElement & HTMLLinkElement) | null
      if (target && target !== (win as unknown) && (target.tagName === "SCRIPT" || target.tagName === "LINK")) {
        const url = target.src || target.href || ""
        if (url.indexOf("/_next/static/") !== -1) reloadOnce()
        return
      }
      if (isStale((event as ErrorEvent).error || (event as ErrorEvent).message)) reloadOnce()
    },
    true,
  )
  win.addEventListener("unhandledrejection", (event) => {
    if (isStale((event as PromiseRejectionEvent).reason)) reloadOnce()
  })
}

/** The inline script text for <head>. */
export const STALE_DEPLOY_RELOAD_SCRIPT = `(${installStaleDeployReload.toString()})(window);`
