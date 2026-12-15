import { Link, createFileRoute } from '@tanstack/react-router'
import { ChefHat, Link2, ListChecks, Timer } from 'lucide-react'

import { BrandMark } from '@/components/app/brand'
import { Button } from '@/components/ui/button'
import { img } from '@/lib/format'

export const Route = createFileRoute('/')({
  component: Home,
})

const steps = [
  {
    icon: ChefHat,
    title: 'Admin sets the table',
    text: 'Shops, menus, prices and add-ons are added once and reused for every lunch run.',
  },
  {
    icon: Link2,
    title: 'One link per plan',
    text: 'Each plan gets a private link. No link, no noodles — that’s the rule.',
  },
  {
    icon: ListChecks,
    title: 'Pick your name & dishes',
    text: 'Choose yourself from the list, stack up dishes and as many add-ons as you like.',
  },
  {
    icon: Timer,
    title: 'Watch the countdown',
    text: 'Everyone sees who ordered what, and a ticking clock until the food lands.',
  },
]

function Home() {
  return (
    <div className="bg-noodle min-h-screen">
      <header className="mx-auto flex max-w-content items-center justify-between px-4 py-4 sm:px-6">
        <BrandMark />
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/admin">Admin</Link>
        </Button>
      </header>

      <main>
        <section className="mx-auto grid max-w-content items-center gap-8 px-4 pt-6 pb-12 sm:px-6 md:grid-cols-2 md:pt-12">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm font-bold text-secondary-foreground">
              <span className="animate-wiggle inline-block">🥢</span> Lunch, but organised
            </p>
            <h1 className="mb-4 font-display text-5xl leading-[1.05] font-extrabold sm:text-6xl">
              ခေါက်ဆွဲသုပ်
              <span className="mt-2 block text-3xl text-primary sm:text-4xl">
                Order together. Eat together.
              </span>
            </h1>
            <p className="mb-8 max-w-md text-lg text-muted-foreground">
              The office food run, without the 47-message group chat. Open your plan link, tap your
              name, pick your dishes and add-ons — done before the noodles get cold.
            </p>
            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl border-2 border-dashed border-primary/40 bg-card/70 px-4 py-3 text-sm">
                <p className="font-bold">Hungry? 🍜</p>
                <p className="text-muted-foreground">
                  Ask your admin for today’s plan link to order.
                </p>
              </div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute -inset-4 -z-0 rotate-3 rounded-[2.5rem] bg-accent/50" aria-hidden />
            <img
              src={img('/img/hero.png', 900)}
              alt="A bowl of Burmese noodle salad with chili oil, fried garlic, cabbage and lime"
              width={1152}
              height={864}
              className="relative aspect-[4/3] w-full rounded-[2rem] object-cover shadow-2xl shadow-primary/20"
            />
            <div className="absolute -bottom-5 left-4 rounded-2xl bg-card px-4 py-3 shadow-lg">
              <p className="text-xs font-bold text-muted-foreground uppercase">Food arrives in</p>
              <p className="font-display text-2xl font-extrabold tabular-nums text-primary">
                12:34 ⏱
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-content px-4 py-12 sm:px-6">
          <h2 className="mb-8 text-center font-display text-3xl font-extrabold">How lunch happens</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <div key={s.title} className="rounded-3xl bg-card p-5 shadow-sm ring-1 ring-border">
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <s.icon className="size-5" />
                  </span>
                  <span className="font-display text-3xl font-extrabold text-accent">{i + 1}</span>
                </div>
                <h3 className="mb-1 text-lg font-bold">{s.title}</h3>
                <p className="text-sm text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-content px-4 pb-16 sm:px-6">
          <div className="grid overflow-hidden rounded-[2rem] bg-primary text-primary-foreground md:grid-cols-2">
            <img
              src={img('/img/spread.png', 900)}
              alt="A table full of Myanmar dishes in takeaway boxes"
              loading="lazy"
              className="h-56 w-full object-cover md:h-full"
            />
            <div className="p-8 sm:p-10">
              <h2 className="mb-3 font-display text-3xl font-extrabold">Running the lunch run?</h2>
              <p className="mb-6 text-primary-foreground/85">
                Add shops and menus, register your teammates, create a plan with an arrival time,
                and share the link. Confirm when you’ve called the shop.
              </p>
              <Button asChild size="lg" variant="secondary" className="rounded-full">
                <Link to="/admin">Open admin kitchen →</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="pb-8 text-center text-sm text-muted-foreground">
        Made with chili oil & love · ခေါက်ဆွဲသုပ်
      </footer>
    </div>
  )
}
