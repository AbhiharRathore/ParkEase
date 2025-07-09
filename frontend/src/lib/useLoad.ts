import { useEffect, useState } from 'react'

type State<T> = { data: T | null; loading: boolean; error: string }

// Loads data when deps change and tracks loading and error state.
export function useLoad<T>(fetcher: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<State<T>>({ data: null, loading: true, error: '' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    setState((s) => ({ ...s, loading: true, error: '' }))
    fetcher().then(
      (data) => current && setState({ data, loading: false, error: '' }),
      (e: Error) => current && setState((s) => ({ ...s, loading: false, error: e.message })),
    )
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])

  return { ...state, reload: () => setAttempt((n) => n + 1) }
}
