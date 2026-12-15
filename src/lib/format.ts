import { useEffect, useState } from 'react'

export function formatKs(amount: number) {
  return `${amount.toLocaleString('en-US')} Ks`
}

/** Public file path. The width argument is kept so existing call sites stay the same. */
export function img(path: string, _width: number) {
  return path
}

/** Current time, ticking every `ms`. `null` during SSR and the first client render. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

export function useMounted() {
  const [m, setM] = useState(false)
  useEffect(() => setM(true), [])
  return m
}

/** Browser-local date/time formatting. Only call after mount. */
export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}
export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}
export function formatPlanDate(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/** Local `YYYY-MM-DD` and `HH:MM` for form inputs. */
export function toDateInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export function toTimeInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}

export function splitDuration(ms: number) {
  const total = Math.floor(Math.abs(ms) / 1000)
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  }
}

const BEFORE: { over: number; lines: string[] }[] = [
  {
    over: 120,
    lines: [
      'Patience, young noodle. The chef is still stretching. 🧘',
      'Way too early. Go do some actual work. 💼',
    ],
  },
  {
    over: 60,
    lines: [
      'Your stomach has filed a formal complaint. 📝',
      'Thinking about chili oil again, aren’t you? 🌶️',
    ],
  },
  {
    over: 30,
    lines: [
      'Half-time! Stretch your chopstick fingers. 🥢',
      'The noodles are getting tossed. Probably. 🍜',
    ],
  },
  {
    over: 10,
    lines: [
      'Clear your desk. Lunch is a contact sport. 🏉',
      'Smell that? Neither do we. Yet. 👃',
    ],
  },
  {
    over: 1,
    lines: [
      'Chopsticks up! Single-digit minutes! 🥢',
      'Rider spotted somewhere on Earth. 🛵',
    ],
  },
  {
    over: 0,
    lines: ['FINAL COUNTDOWN! Do not blink! 🚨', 'Hold the door, food incoming! 🚪'],
  },
]

const AFTER: { under: number; lines: string[] }[] = [
  { under: 15, lines: ['Food has landed! Go go go! 🛬', 'စားကြမယ်! Dig in, legends. 🎉'] },
  { under: 60, lines: ['Still eating? Respect. 😋', 'Noodles: 0 · You: 1 🏆'] },
  {
    under: Infinity,
    lines: [
      'Arrived ages ago. If it’s still in the bag, that’s on you. 😤',
      'This lunch is now ancient history. 🦖',
    ],
  },
]

export function funnyMessage(msLeft: number) {
  const mins = msLeft / 60000
  const pick = (lines: string[]) => lines[Math.floor(Math.abs(mins) / 3) % lines.length]
  if (msLeft > 0) {
    const bucket = BEFORE.find((b) => mins > b.over) ?? BEFORE[BEFORE.length - 1]
    return pick(bucket.lines)
  }
  const bucket = AFTER.find((b) => -mins < b.under)!
  return pick(bucket.lines)
}

export function dishEmoji(name: string) {
  const n = name.toLowerCase()
  const table: [RegExp, string][] = [
    [/tea|coffee|လက်ဖက်ရည်|ကော်ဖီ|latte|milk/, '🧋'],
    [/juice|drink|water|cola|soda|ဖျော်ရည်/, '🥤'],
    [/rice|ထမင်း|biryani|ဒံပေါက်/, '🍛'],
    [/salad|သုပ်/, '🥗'],
    [/noodle|ခေါက်ဆွဲ|mohinga|မုန့်ဟင်းခါး|ramen|pho|mee/, '🍜'],
    [/chicken|ကြက်/, '🍗'],
    [/pork|ဝက်|bacon/, '🥓'],
    [/fish|ငါး|shrimp|ပုစွန်|seafood/, '🍤'],
    [/egg|ကြက်ဥ/, '🍳'],
    [/burger/, '🍔'],
    [/pizza/, '🍕'],
    [/bread|toast|ပေါင်မုန့်|paratha|ပလာတာ/, '🥞'],
    [/cake|dessert|sweet|ice/, '🍰'],
    [/soup|ဟင်းချို/, '🥣'],
  ]
  return table.find(([re]) => re.test(n))?.[1] ?? '🍱'
}
