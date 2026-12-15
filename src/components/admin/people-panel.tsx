import { useState } from 'react'
import { Trash2, UserPlus, Users } from 'lucide-react'

import { avatarClass } from '@/components/app/order-card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { addPeople, deletePerson, updatePerson } from '@/lib/api.functions'
import type { Person } from '@/lib/api.functions'
import { ConfirmDialog } from './confirm-dialog'
import { useAction } from './use-action'

export function PeoplePanel({ people }: { people: Person[] }) {
  const [text, setText] = useState('')
  const { run, pending } = useAction()
  const names = text
    .split(/[\n,]/)
    .map((n) => n.trim())
    .filter(Boolean)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (names.length === 0) return
    try {
      await run(
        () => addPeople({ data: { names } }),
        (r) =>
          r.skipped
            ? `Added ${r.added} · skipped ${r.skipped} already on the list`
            : `Added ${r.added} hungry ${r.added === 1 ? 'person' : 'people'} 🙌`,
      )
      setText('')
    } catch {
      /* toasted */
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="space-y-3 rounded-3xl bg-card p-4 shadow-sm ring-1 ring-border">
        <label htmlFor="people-input" className="flex items-center gap-2 font-bold">
          <UserPlus className="size-4 text-primary" /> Add people
        </label>
        <Textarea
          id="people-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder={'One name per line, or separated by commas\nAung Aung, Su Su, Ko Zaw'}
          className="rounded-xl bg-card text-base"
        />
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending || names.length === 0}>
          Add {names.length > 0 ? names.length : ''} {names.length === 1 ? 'person' : 'people'}
        </Button>
      </form>

      {people.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-border p-8 text-center">
          <Users className="mx-auto mb-2 size-8 text-muted-foreground" />
          <p className="font-bold">Nobody here yet</p>
          <p className="text-sm text-muted-foreground">Only people on this list can order from a plan link.</p>
        </div>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-card p-3 ring-1 ring-border">
              <span
                className={`grid size-9 shrink-0 place-items-center rounded-full font-display font-extrabold ${p.active ? avatarClass(p.id) : 'bg-muted text-muted-foreground'}`}
                aria-hidden
              >
                {p.name.charAt(0).toUpperCase()}
              </span>
              <span className={`min-w-0 flex-1 truncate font-bold ${p.active ? '' : 'text-muted-foreground line-through'}`}>
                {p.name}
              </span>
              <Switch
                checked={p.active}
                aria-label={`${p.name} can order`}
                onCheckedChange={(v) =>
                  run(() => updatePerson({ data: { id: p.id, active: v } }), v ? `${p.name} can order again` : `${p.name} hidden from lists`).catch(() => {})
                }
              />
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label={`Remove ${p.name}`} className="text-destructive">
                    <Trash2 />
                  </Button>
                }
                title={`Remove ${p.name}?`}
                description="Their past orders are deleted too. To just hide them from the list, use the switch instead."
                onConfirm={() => run(() => deletePerson({ data: { id: p.id } }), 'Removed')}
              />
            </li>
          ))}
        </ul>
      )}
      {people.length > 0 && (
        <p className="text-xs text-muted-foreground">
          The switch controls whether someone appears in plan dropdowns.
        </p>
      )}
    </div>
  )
}
