export const iso = (d: Date) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return z.toISOString().slice(0, 10)
}
export const today = () => iso(new Date())
export const addDays = (s: string, n: number) => {
  const d = new Date(s + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return iso(d)
}
export const pretty = (s: string, lang: string) => {
  const t = today()
  if (s === t) return lang === 'ta' ? 'இன்று' : 'Today'
  if (s === addDays(t, -1)) return lang === 'ta' ? 'நேற்று' : 'Yesterday'
  return new Date(s + 'T12:00:00').toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}
