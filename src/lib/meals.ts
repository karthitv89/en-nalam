import { curatedFoods } from './foods'

// Nalam's own meal moments (not "Breakfast/Lunch/Dinner/Snacks" diary sections)
export const MEALS: { key: string; en: string; ta: string; color: string; icon: string }[] = [
  { key: 'breakfast', en: 'Morning', ta: 'காலை', color: '#e5a330', icon: 'sunrise' },
  { key: 'lunch', en: 'Afternoon', ta: 'மதியம்', color: '#2f7a52', icon: 'sun' },
  { key: 'dinner', en: 'Night', ta: 'இரவு', color: '#4a5aa8', icon: 'moon' },
  { key: 'snacks', en: 'In-between', ta: 'இடையில்', color: '#c75d8a', icon: 'cup' },
]
export const mealOf = (k: string) => MEALS.find((m) => m.key === k) ?? MEALS[0]

// Tamil names for foods logged from the Nalam list
const TA = new Map(curatedFoods.map((f) => [f.ref, f.ta ?? '']))
export const displayName = (name: string, ref: string | null | undefined, lang: string) =>
  lang === 'ta' && ref && TA.get(ref) ? TA.get(ref)! : name

// Reminder times, kept on the phone
export type Reminders = Record<'breakfast' | 'lunch' | 'dinner', string>
const DEF: Reminders = { breakfast: '09:00', lunch: '14:00', dinner: '21:00' }
export const getReminders = (): Reminders => {
  try { return { ...DEF, ...JSON.parse(localStorage.getItem('nalam-reminders') || '{}') } } catch { return DEF }
}
export const setReminders = (r: Reminders) => localStorage.setItem('nalam-reminders', JSON.stringify(r))
