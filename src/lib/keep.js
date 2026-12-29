// Remembers things on this computer only. Nothing is sent anywhere.
import { useEffect, useState } from 'react'

export function useKept(name, first) {
  const key = `code-express.${name}`
  const [value, setValue] = useState(() => {
    try {
      const kept = localStorage.getItem(key)
      return kept === null ? first : JSON.parse(kept)
    } catch {
      return first
    }
  })
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* private window: just don't remember */ }
  }, [key, value])
  return [value, setValue]
}
