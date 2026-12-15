import { useRouter } from '@tanstack/react-router'
import { LogOut } from 'lucide-react'

import { BrandMark } from '@/components/app/brand'
import { Button } from '@/components/ui/button'
import { adminLogout } from '@/lib/api.functions'

export function AdminHeader() {
  const router = useRouter()
  return (
    <header className="mx-auto flex max-w-content items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <BrandMark />
      <Button
        variant="ghost"
        size="sm"
        onClick={async () => {
          await adminLogout()
          await router.invalidate()
        }}
      >
        <LogOut /> Log out
      </Button>
    </header>
  )
}
