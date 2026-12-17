import assert from "node:assert/strict"
import test from "node:test"

import {
  STALE_DEPLOY_RELOAD_SCRIPT,
  installStaleDeployReload,
  isStaleDeployError,
  reloadOnceForStaleDeploy,
} from "./stale-deploy.ts"

function memoryStorage() {
  const data = new Map()
  return { getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) }
}

test("recognizes app-file load failures and ignores other errors", () => {
  const chunk = new Error("Loading chunk 3096 failed.\n(error: https://x/_next/static/chunks/3096.js)")
  chunk.name = "ChunkLoadError"
  assert.ok(isStaleDeployError(chunk))
  assert.ok(isStaleDeployError(new Error("Loading CSS chunk 4521 failed.")))
  assert.ok(isStaleDeployError(new TypeError("Failed to fetch dynamically imported module: https://x/a.js")))
  assert.ok(isStaleDeployError(new TypeError("Importing a module script failed.")))
  assert.ok(!isStaleDeployError(new TypeError("Cannot read properties of undefined (reading 'map')")))
  assert.ok(!isStaleDeployError(null))
})

test("reloads once, then not again within 30 seconds", () => {
  const storage = memoryStorage()
  let reloads = 0
  let clock = 1_000_000
  const deps = { storage, now: () => clock, reload: () => reloads++ }
  assert.equal(reloadOnceForStaleDeploy(deps), true)
  clock += 5_000
  assert.equal(reloadOnceForStaleDeploy(deps), false)
  clock += 30_000
  assert.equal(reloadOnceForStaleDeploy(deps), true)
  assert.equal(reloads, 2)
})

test("does not reload when storage is blocked (no loops)", () => {
  let reloads = 0
  const blocked = { getItem: () => { throw new Error("blocked") }, setItem: () => {} }
  assert.equal(reloadOnceForStaleDeploy({ storage: blocked, now: () => 1, reload: () => reloads++ }), false)
  assert.equal(reloads, 0)
})

function fakeWindow() {
  const listeners = {}
  const win = {
    reloads: 0,
    sessionStorage: memoryStorage(),
    location: { reload: () => win.reloads++ },
    addEventListener: (type, fn) => (listeners[type] = fn),
    fire: (type, event) => listeners[type](event),
  }
  return win
}

test("inline script reloads once when an app file fails to load", () => {
  const win = fakeWindow()
  installStaleDeployReload(win)
  win.fire("error", { target: { tagName: "SCRIPT", src: "https://x/practice/_next/static/chunks/a.js" } })
  win.fire("error", { target: { tagName: "SCRIPT", src: "https://x/practice/_next/static/chunks/b.js" } })
  assert.equal(win.reloads, 1)
})

test("inline script ignores other failed files and ordinary errors", () => {
  const win = fakeWindow()
  installStaleDeployReload(win)
  win.fire("error", { target: { tagName: "SCRIPT", src: "https://www.gstatic.com/firebase.js" } })
  win.fire("error", { target: win, error: new TypeError("x is undefined"), message: "x is undefined" })
  win.fire("unhandledrejection", { reason: new Error("network down") })
  assert.equal(win.reloads, 0)
  win.fire("unhandledrejection", { reason: Object.assign(new Error("Loading chunk 9 failed."), { name: "ChunkLoadError" }) })
  assert.equal(win.reloads, 1)
})

test("inline script text is a self-contained call", () => {
  assert.match(STALE_DEPLOY_RELOAD_SCRIPT, /^\(.*\)\(window\);$/s)
  assert.doesNotMatch(STALE_DEPLOY_RELOAD_SCRIPT, /isStaleDeployError|reloadOnceForStaleDeploy/)
})
