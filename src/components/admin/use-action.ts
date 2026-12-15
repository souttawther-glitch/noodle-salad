import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

/** Run a server mutation, toast the result, then refresh route data. */
export function useAction() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  async function run<T>(fn: () => Promise<T>, success?: string | ((r: T) => string)) {
    setPending(true)
    try {
      const r = await fn()
      if (success) toast.success(typeof success === 'function' ? success(r) : success)
      await router.invalidate()
      return r
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong.')
      throw err
    } finally {
      setPending(false)
    }
  }
  return { run, pending }
}
