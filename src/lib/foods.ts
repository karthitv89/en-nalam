import { CURATED, CATEGORIES } from '../data/curated'
import indbRaw from '../data/indb.json'

export type Unit = { label: string; grams: number }
export type Food = {
  ref: string
  name: string
  ta?: string
  cat?: string
  source: 'nalam' | 'indb' | 'custom' | 'barcode' | 'photo'
  units: Unit[]
  // per gram (for indb/barcode) or per first unit
  per100?: { kcal: number; p: number; c: number; f: number; fib: number }
  perUnit?: { kcal: number; p: number; c: number; f: number; fib: number }
}

const HOUSE_UNITS: Unit[] = [
  { label: '1 katori / small bowl (150 g)', grams: 150 },
  { label: '1 cup (200 g)', grams: 200 },
  { label: '1 tbsp (15 g)', grams: 15 },
  { label: '100 g', grams: 100 },
]

export const curatedFoods: Food[] = CURATED.map(([id, en, ta, cat, unit, g, kcal, p, c, f, fib]) => ({
  ref: 'n:' + id, name: en, ta, cat, source: 'nalam',
  units: [{ label: unit, grams: g }, { label: '100 g', grams: 100 }],
  perUnit: { kcal, p, c, f, fib },
  per100: g ? { kcal: (kcal * 100) / g, p: (p * 100) / g, c: (c * 100) / g, f: (f * 100) / g, fib: (fib * 100) / g } : undefined,
}))

const indbFoods: Food[] = (indbRaw as [string, string, number, number, number, number, number][]).map(
  ([code, name, kcal, p, c, f, fib]) => ({
    ref: 'i:' + code, name, source: 'indb', units: HOUSE_UNITS,
    per100: { kcal, p, c, f, fib },
  }),
)

export const ALL_FOODS = [...curatedFoods, ...indbFoods]

// Synonyms help people type what they say at home
const SYN: Record<string, string> = {
  dosai: 'dosa', thosai: 'dosa', idly: 'idli', vadai: 'vada', chapati: 'chapathi', chappathi: 'chapathi',
  biriyani: 'biryani', briyani: 'biryani', kozhi: 'chicken', meen: 'fish', muttai: 'egg', paruppu: 'dal',
  kuzhambu: 'curry', saadham: 'rice', sadam: 'rice', satham: 'rice', parota: 'parotta', porotta: 'parotta',
  noodle: 'noodles', spaghetti: 'pasta', macaroni: 'pasta', badam: 'almonds', kaju: 'cashews', mundhiri: 'cashews',
  kadalai: 'peanuts', groundnut: 'peanuts', curd: 'curd', yogurt: 'curd', thayir: 'curd', paal: 'milk',
  murungai: 'drumstick', murungakkai: 'drumstick', vazhaipoo: 'banana flower', valaipoo: 'banana flower', vazhaithandu: 'banana stem',
  vazhakkai: 'raw banana', vendakkai: 'ladies finger', bhindi: 'ladies finger', okra: 'ladies finger', kathirikai: 'brinjal', eggplant: 'brinjal',
  pudalangai: 'snake gourd', pagarkai: 'bitter gourd', karela: 'bitter gourd', peerkangai: 'ridge gourd', suraikai: 'bottle gourd', lauki: 'bottle gourd',
  poosanikai: 'pumpkin', kovakkai: 'ivy gourd', chowchow: 'chow chow', avarakkai: 'avarakkai', keerai: 'leaves', palak: 'spinach',
  vellarikai: 'cucumber', mullangi: 'radish', urulai: 'potato', aloo: 'potato', senai: 'yam', maravalli: 'tapioca', kappa: 'tapioca',
  nellikai: 'amla', naval: 'jamun', sathukudi: 'sweet lime', mosambi: 'sweet lime', seetha: 'custard apple', sitaphal: 'custard apple',
  koyya: 'guava', maambazham: 'mango', mambazham: 'mango', pappali: 'papaya', elaneer: 'tender coconut', thengai: 'coconut', chikoo: 'sapota', anjeer: 'fig',
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim()

export function searchFoods(q: string, extra: Food[] = [], limit = 60): Food[] {
  const words = norm(q).split(' ').filter(Boolean).map((w) => SYN[w] ?? w)
  if (!words.length) return []
  const scored: [number, Food][] = []
  for (const f of [...extra, ...ALL_FOODS]) {
    const hay = norm(f.name + ' ' + (f.ta ?? ''))
    let score = 0
    let ok = true
    for (const w of words) {
      const i = hay.indexOf(w)
      if (i < 0) { ok = false; break }
      score += i === 0 ? 3 : hay[i - 1] === ' ' ? 2 : 1
    }
    if (!ok) continue
    if (f.source === 'custom') score += 6
    if (f.source === 'nalam') score += 4
    score -= hay.length / 60
    scored.push([score, f])
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map((x) => x[1])
}

export function nutrition(f: Food, unitIdx: number, qty: number) {
  const u = f.units[unitIdx] ?? f.units[0]
  if (unitIdx === 0 && f.perUnit) {
    const n = f.perUnit
    return { kcal: n.kcal * qty, p: n.p * qty, c: n.c * qty, f: n.f * qty, fib: n.fib * qty, grams: u.grams * qty }
  }
  const n = f.per100!
  const m = (u.grams * qty) / 100
  return { kcal: n.kcal * m, p: n.p * m, c: n.c * m, f: n.f * m, fib: n.fib * m, grams: u.grams * qty }
}

export const byCategory = (cat: string) => curatedFoods.filter((f) => f.cat === cat)
export { CATEGORIES }

// Packaged food by barcode: Open Food Facts (free, open database)
export async function lookupBarcode(code: string): Promise<Food | null> {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,nutriments,serving_quantity,serving_size`)
  if (!r.ok) return null
  const j = await r.json()
  const p = j.product
  if (!p || !p.nutriments) return null
  const n = p.nutriments
  const kcal = n['energy-kcal_100g'] ?? (n['energy_100g'] ? n['energy_100g'] / 4.184 : undefined)
  if (kcal == null) return null
  const units: Unit[] = []
  if (p.serving_quantity) units.push({ label: `1 serving (${p.serving_size || p.serving_quantity + ' g'})`, grams: Number(p.serving_quantity) })
  units.push({ label: '100 g', grams: 100 }, { label: '10 g', grams: 10 })
  return {
    ref: 'b:' + code, name: [p.product_name, p.brands].filter(Boolean).join(' · ') || 'Product ' + code,
    source: 'barcode', units,
    per100: { kcal, p: n.proteins_100g ?? 0, c: n.carbohydrates_100g ?? 0, f: n.fat_100g ?? 0, fib: n.fiber_100g ?? 0 },
  }
}
