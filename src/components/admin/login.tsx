import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { Lock } from 'lucide-react'

import { BrandMark } from '@/components/app/brand'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { adminLogin } from '@/lib/api.functions'

export function AdminLogin() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await adminLogin({ data: { username, password } })
      toast.success('Welcome back, head chef 👨‍🍳')
      await router.invalidate()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-noodle flex min-h-screen flex-col px-4 py-4 sm:px-6">
      <BrandMark />
      <div className="flex flex-1 items-center justify-center py-10">
        <form
          onSubmit={submit}
          className="w-full max-w-sm rounded-3xl bg-card p-6 shadow-xl shadow-primary/10 ring-1 ring-border sm:p-8"
        >
          <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="size-5" />
          </span>
          <h1 className="mb-1 font-display text-3xl font-extrabold">Admin kitchen</h1>
          <p className="mb-6 text-sm text-muted-foreground">Only the head chef gets past this door.</p>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                autoComplete="username"
                autoCapitalize="none"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? 'Checking…' : 'Log in'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
