import type { Register } from 'claude-code'

type Limit = { kind: string; percentUsed: number; resetsAt?: string }

const KREISE = ['○', '◔', '◑', '◕', '●']

const kreis = (p: number) => KREISE[Math.min(4, Math.max(0, Math.round(p / 25)))]

const zeile = (limits: Limit[]) => {
  const fuenf = limits.find(l => l.kind === 'five_hour')
  const woche = limits.find(l => l.kind === 'seven_day')
  const teil = (name: string, l?: Limit) =>
    l ? `${kreis(l.percentUsed)} ${name} ${Math.round(l.percentUsed)}%` : `○ ${name} –`
  return `${teil('5h', fuenf)}   ${teil('Woche', woche)}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    const { rateLimits } = await $.session.usage()
    $.ui.status(zeile(rateLimits))
    return r
  })

  on('session.measure', ($, e, next) => {
    if (e.changed.includes('rateLimits')) $.ui.status(zeile(e.rateLimits))
    return next(e)
  })
}
