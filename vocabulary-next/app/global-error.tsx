"use client"

import { useEffect, useState } from "react"

import { isStaleDeployError, reloadOnceForStaleDeploy } from "@/lib/stale-deploy"

/**
 * Shown when the app hits an error it can't recover from (instead of a blank
 * "Application error" page). If the error is an app file that failed to load
 * after a deploy, reload once to get the new files.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  const [reloading, setReloading] = useState(false)

  useEffect(() => {
    if (isStaleDeployError(error) && reloadOnceForStaleDeploy()) setReloading(true)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f8fafc",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#0f172a",
          padding: 16,
        }}
      >
        <div style={{ maxWidth: 360, textAlign: "center" }}>
          {reloading ? (
            <p style={{ fontSize: 18 }}>Loading the new version… | 正在加载新版本…</p>
          ) : (
            <>
              <p style={{ fontSize: 22, fontWeight: 700, margin: "0 0 8px" }}>Something went wrong.</p>
              <p style={{ fontSize: 18, margin: "0 0 20px", color: "#475569" }}>出了点问题。请重新加载。</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  padding: "12px 24px",
                  borderRadius: 16,
                  border: "none",
                  background: "#0284c7",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                Reload | 重新加载
              </button>
            </>
          )}
        </div>
      </body>
    </html>
  )
}
