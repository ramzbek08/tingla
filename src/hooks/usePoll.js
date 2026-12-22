import { useCallback, useEffect, useState } from 'react'

async function fetchJson(url, signal) {
  const res = await fetch(url, { signal, cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// Results are tagged with their url so a slow response for the previous station is never shown.
export function usePoll(url, parse, intervalMs) {
  const [state, setState] = useState({ url: null, data: null, error: null })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    const run = () =>
      fetchJson(url, controller.signal).then(
        (json) => {
          if (!cancelled) setState({ url, data: parse(json), error: null })
        },
        (error) => {
          if (cancelled || error.name === 'AbortError') return
          setState((prev) => (prev.url === url ? { ...prev, error } : { url, data: null, error }))
        },
      )

    run()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') run()
    }, intervalMs)

    return () => {
      cancelled = true
      controller.abort()
      clearInterval(timer)
    }
  }, [url, parse, intervalMs, tick])

  const refresh = useCallback(() => setTick((t) => t + 1), [])
  const current = state.url === url
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: !current,
    refresh,
  }
}
