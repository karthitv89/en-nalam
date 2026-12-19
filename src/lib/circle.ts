export type Metric = 'minutes' | 'steps' | 'water' | 'days' | 'plan'
export type BoardRow = { user_id: string; display_name: string; minutes: number; steps: number; water: number; days: number; plan: number | null }

export const METRICS: Record<Metric, { en: string; ta: string; unit: string; unitTa: string; icon: string }> = {
  minutes: { en: 'Movement', ta: 'நகர்வு', unit: 'min', unitTa: 'நிமி', icon: 'run' },
  steps: { en: 'Steps', ta: 'அடிகள்', unit: 'steps', unitTa: 'அடி', icon: 'run' },
  water: { en: 'Water', ta: 'தண்ணீர்', unit: 'glasses', unitTa: 'குவளை', icon: 'drop' },
  days: { en: 'Days logged', ta: 'பதிவு நாட்கள்', unit: 'days', unitTa: 'நாள்', icon: 'leaf' },
  plan: { en: 'On plan', ta: 'திட்டப்படி', unit: 'days', unitTa: 'நாள்', icon: 'star' },
}
export const metricValue = (r: BoardRow, m: Metric) => Number(r[m] ?? 0)

export const inviteLink = (code: string) => `${location.origin}${location.pathname}#/join/${code}`

// Remember an invite code opened before sign-in, so we can finish joining afterwards
export function captureInvite() {
  const m = location.hash.match(/#\/join\/([a-z0-9]+)/i)
  if (m) localStorage.setItem('nalam-join', m[1])
}
export const pendingInvite = () => localStorage.getItem('nalam-join')
export const clearInvite = () => localStorage.removeItem('nalam-join')
