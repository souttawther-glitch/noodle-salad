import { useNavigate } from '@tanstack/react-router'
import { Check, Copy, RotateCcw, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { deletePlan, setPlanStatus } from '@/lib/api.functions'
import type { PlanSummary } from '@/lib/api.functions'
import { ConfirmDialog } from './confirm-dialog'
import { useAction } from './use-action'

export function shareUrl(token: string) {
  return `${window.location.origin}/p/${token}`
}

export async function copyShareLink(plan: PlanSummary) {
  const url = shareUrl(plan.shareToken)
  try {
    if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
      await navigator.share({ title: plan.name, text: `🍜 ${plan.name} — order here:`, url })
      return
    }
    await navigator.clipboard.writeText(url)
    toast.success('Share link copied! Paste it in the group chat 📋')
  } catch {
    window.prompt('Copy this link:', url)
  }
}

export function PlanActions({ plan, afterDelete }: { plan: PlanSummary; afterDelete?: boolean }) {
  const { run, pending } = useAction()
  const navigate = useNavigate()
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size="sm" onClick={() => copyShareLink(plan)}>
        <Copy /> Share link
      </Button>
      {plan.status !== 'confirmed' && (
        <Button
          size="sm"
          className="bg-success text-white hover:bg-success/90"
          disabled={pending}
          onClick={() =>
            run(() => setPlanStatus({ data: { id: plan.id, status: 'confirmed' } }), 'Plan confirmed ✅').catch(() => {})
          }
        >
          <Check /> Confirm
        </Button>
      )}
      {plan.status === 'open' ? (
        <ConfirmDialog
          trigger={
            <Button variant="outline" size="sm">
              <X /> Cancel
            </Button>
          }
          title="Cancel this plan?"
          description="Ordering stops and everyone sees it was cancelled. Orders are kept, and you can reopen it later."
          confirmLabel="Cancel plan"
          onConfirm={() => run(() => setPlanStatus({ data: { id: plan.id, status: 'cancelled' } }), 'Plan cancelled')}
        />
      ) : (
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() =>
            run(() => setPlanStatus({ data: { id: plan.id, status: 'open' } }), 'Plan reopened for orders').catch(() => {})
          }
        >
          <RotateCcw /> Reopen
        </Button>
      )}
      <ConfirmDialog
        trigger={
          <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
            <Trash2 /> Delete
          </Button>
        }
        title={`Delete “${plan.name}”?`}
        description="This removes the plan and every order in it. This can’t be undone."
        onConfirm={async () => {
          await run(() => deletePlan({ data: { id: plan.id } }), 'Plan deleted')
          if (afterDelete) navigate({ to: '/admin' })
        }}
      />
    </div>
  )
}
