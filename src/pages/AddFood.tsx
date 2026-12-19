import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { Ctx } from '../App'
import { supabase } from '../lib/supabase'
import { useT, useLang } from '../lib/i18n'
import { searchFoods, nutrition, byCategory, CATEGORIES, lookupBarcode, type Food } from '../lib/foods'
import { Icon } from '../components/Icon'
import Scanner from '../components/Scanner'
import { mealOf } from '../lib/meals'
import PhotoSheet, { type PhotoLog } from '../components/PhotoSheet'

type Tab = 'recent' | 'browse' | 'mine'
type CustomRow = { id: string; name: string; serving_label: string; serving_g: number | null; kcal: number; protein: number; carbs: number; fat: number; fibre: number }

const customToFood = (r: CustomRow): Food => ({
  ref: 'c:' + r.id, name: r.name, source: 'custom',
  units: [{ label: r.serving_label, grams: r.serving_g ?? 0 }],
  perUnit: { kcal: +r.kcal, p: +r.protein, c: +r.carbs, f: +r.fat, fib: +r.fibre },
})

export default function AddFood({ ctx }: { ctx: Ctx }) {
  void ctx
  const { date = '', meal = 'breakfast' } = useParams()
  const nav = useNavigate()
  const t = useT()
  const lang = useLang()
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<Tab>('recent')
  const [cat, setCat] = useState<string | null>(null)
  const [recent, setRecent] = useState<Food[]>([])
  const [mine, setMine] = useState<Food[]>([])
  const [pick, setPick] = useState<Food | null>(null)
  const [sheet, setSheet] = useState<'quick' | 'custom' | 'scan' | 'photo' | null>(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase.from('nalam_custom_foods').select('*').order('created_at', { ascending: false })
      .then(({ data }) => setMine(((data as CustomRow[]) ?? []).map(customToFood)))
    supabase.from('nalam_food_logs').select('food_name,food_ref,qty,unit_label,grams,kcal,protein,carbs,fat,fibre')
      .order('created_at', { ascending: false }).limit(80)
      .then(({ data }) => {
        const seen = new Set<string>()
        const out: Food[] = []
        for (const r of data ?? []) {
          const key = r.food_name + '|' + r.unit_label
          if (seen.has(key)) continue
          seen.add(key)
          const q1 = +r.qty || 1
          out.push({
            ref: r.food_ref ?? 'r:' + key, name: r.food_name, source: 'custom',
            units: [{ label: r.unit_label ?? '1 serving', grams: (+r.grams || 0) / q1 }],
            perUnit: { kcal: r.kcal / q1, p: r.protein / q1, c: r.carbs / q1, f: r.fat / q1, fib: (r.fibre ?? 0) / q1 },
          })
          if (out.length >= 25) break
        }
        setRecent(out)
      })
  }, [])

  const results = useMemo(() => (q.trim().length >= 2 ? searchFoods(q, mine) : []), [q, mine])
  const mealName = lang === 'ta' ? mealOf(meal).ta : mealOf(meal).en

  async function add(f: Food, unitIdx: number, qty: number) {
    const n = nutrition(f, unitIdx, qty)
    const { error } = await supabase.from('nalam_food_logs').insert({
      log_date: date, meal, food_name: f.name, food_ref: f.ref, qty, unit_label: f.units[unitIdx]?.label ?? '1 serving',
      grams: n.grams || null, kcal: Math.round(n.kcal), protein: +n.p.toFixed(1), carbs: +n.c.toFixed(1), fat: +n.f.toFixed(1), fibre: +n.fib.toFixed(1),
    })
    if (error) { setMsg(error.message); return }
    nav('/')
  }

  async function addPhoto(items: PhotoLog[]) {
    const { error } = await supabase.from('nalam_food_logs').insert(items.map((x) => ({
      log_date: date, meal, food_name: x.name, food_ref: x.ref, qty: +x.qty.toFixed(2), unit_label: x.unit,
      grams: Math.round(x.grams) || null, kcal: Math.round(x.kcal), protein: +x.p.toFixed(1), carbs: +x.c.toFixed(1), fat: +x.f.toFixed(1), fibre: +x.fib.toFixed(1),
    })))
    if (error) { setMsg(error.message); setSheet(null); return }
    nav('/')
  }

  async function onBarcode(code: string) {
    setSheet(null)
    setMsg(lang === 'ta' ? 'தேடுகிறது…' : 'Looking up product…')
    try {
      const f = await lookupBarcode(code)
      if (f) { setMsg(''); setPick(f) }
      else setMsg(lang === 'ta' ? 'இந்தப் பொருள் கிடைக்கவில்லை. "புதிய உணவு" மூலம் சேர்க்கவும்.' : 'Product not found. Add it with "My recipe" using the label.')
    } catch { setMsg('Network error') }
  }

  const list = (foods: Food[]) => foods.map((f) => <FoodRow key={f.ref + f.units[0].label} f={f} onClick={() => setPick(f)} />)

  return (
    <div className="page">
      <header className="top slim">
        <button className="icon-btn" onClick={() => nav('/')} aria-label="back"><Icon name="left" /></button>
        <h2>{mealName}</h2>
        <span />
      </header>

      <div className="searchbox">
        <Icon name="search" size={18} />
        <input autoFocus placeholder={lang === 'ta' ? 'இட்லி, பிரியாணி, பாதாம்…' : 'Idli, biryani, pasta, almonds…'} value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button className="icon-btn" onClick={() => setQ('')} aria-label="clear"><Icon name="x" size={16} /></button>}
      </div>

      <div className="tools">
        <button className="tool" onClick={() => setSheet('scan')}><Icon name="barcode" /><span>{t('Packet scan')}</span></button>
        <button className="tool photo" onClick={() => setSheet('photo')}><Icon name="camera" /><span>{t('Photo')}</span></button>
        <button className="tool" onClick={() => setSheet('quick')}><Icon name="bolt" /><span>{t('Just the number')}</span></button>
        <button className="tool" onClick={() => setSheet('custom')}><Icon name="plus" /><span>{t('My recipe')}</span></button>
      </div>
      {msg && <p className="note">{msg}</p>}

      {q.trim().length >= 2 ? (
        <div className="list">
          {results.length ? list(results) : <p className="muted center">{lang === 'ta' ? 'எதுவும் கிடைக்கவில்லை – "புதிய உணவு" முயற்சிக்கவும்' : 'Nothing found – try "My recipe"'}</p>}
        </div>
      ) : (
        <>
          <div className="seg tabs">
            <button className={tab === 'recent' ? 'on' : ''} onClick={() => setTab('recent')}>{t('Recent')}</button>
            <button className={tab === 'browse' ? 'on' : ''} onClick={() => { setTab('browse'); setCat(null) }}>{t('Browse')}</button>
            <button className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>{t('My foods')}</button>
          </div>
          <div className="list">
            {tab === 'recent' && (recent.length ? list(recent) : <p className="muted center">{lang === 'ta' ? 'நீங்கள் சேர்க்கும் உணவுகள் இங்கே வரும்' : 'Foods you log will show up here for one-tap adding.'}</p>)}
            {tab === 'mine' && (mine.length ? list(mine) : <p className="muted center">{lang === 'ta' ? 'உங்கள் வீட்டுச் சமையலைச் சேர்க்கவும்' : 'Save your own recipes and packaged foods here.'}</p>)}
            {tab === 'browse' && !cat && (
              <div className="cats">
                {Object.entries(CATEGORIES).map(([k, [en, ta]]) => <button key={k} className="cat" onClick={() => setCat(k)}>{lang === 'ta' ? ta : en}</button>)}
              </div>
            )}
            {tab === 'browse' && cat && (<><button className="link" onClick={() => setCat(null)}>← {t('Browse')}</button>{list(byCategory(cat))}</>)}
          </div>
        </>
      )}

      {pick && <FoodSheet f={pick} onClose={() => setPick(null)} onAdd={add} />}
      {sheet === 'quick' && <QuickAdd onClose={() => setSheet(null)} onAdd={(f) => add(f, 0, 1)} />}
      {sheet === 'custom' && <CustomFood onClose={() => setSheet(null)} onSaved={(f) => { setMine([f, ...mine]); setSheet(null); setPick(f) }} />}
      {sheet === 'photo' && <PhotoSheet onClose={() => setSheet(null)} onAdd={addPhoto} />}
      {sheet === 'scan' && <Scanner onCode={onBarcode} onClose={() => setSheet(null)} />}
    </div>
  )
}

function FoodRow({ f, onClick }: { f: Food; onClick: () => void }) {
  const lang = useLang()
  const n = nutrition(f, 0, 1)
  const badge = f.source === 'nalam' ? '✓' : f.source === 'indb' ? 'INDB' : f.source === 'barcode' ? '▥' : ''
  return (
    <button className="food-row" onClick={onClick}>
      <div>
        <div className="item-name">{lang === 'ta' && f.ta ? f.ta : f.name}</div>
        <div className="muted small">{f.units[0].label}{lang === 'ta' && f.ta ? ' · ' + f.name : ''} {badge && <span className={'src ' + f.source}>{badge}</span>}</div>
      </div>
      <b>{Math.round(n.kcal)}</b>
    </button>
  )
}

function FoodSheet({ f, onClose, onAdd }: { f: Food; onClose: () => void; onAdd: (f: Food, u: number, q: number) => void }) {
  const t = useT()
  const lang = useLang()
  const [u, setU] = useState(0)
  const [qty, setQty] = useState(1)
  const n = nutrition(f, u, qty || 0)
  const steps = [0.5, 1, 1.5, 2, 3]
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{lang === 'ta' && f.ta ? f.ta : f.name}</h3>
        {f.source === 'indb' && <p className="muted small">{lang === 'ta' ? 'ஆதாரம்: இந்திய ஊட்டச்சத்து தரவுத்தளம் (100 கிராமுக்கு)' : 'Source: Indian Nutrient Databank, per 100 g – pick a bowl size.'}</p>}
        <div className="big-kcal">{Math.round(n.kcal)} <small>kcal</small></div>
        <div className="macro-chips">
          <span className="chip p">{t('Protein')} {n.p.toFixed(1)} g</span>
          <span className="chip c">{t('Carbs')} {n.c.toFixed(1)} g</span>
          <span className="chip f">{t('Fat')} {n.f.toFixed(1)} g</span>
        </div>
        <label>{t('Serving size')}
          <select value={u} onChange={(e) => setU(+e.target.value)}>
            {f.units.map((x, i) => <option key={i} value={i}>{x.label}</option>)}
          </select>
        </label>
        <label>{t('Servings')}
          <div className="qty">
            <button className="icon-btn" onClick={() => setQty(Math.max(0.25, +(qty - 0.5).toFixed(2)))}>−</button>
            <input type="number" inputMode="decimal" step="0.25" value={qty} onChange={(e) => setQty(+e.target.value)} />
            <button className="icon-btn" onClick={() => setQty(+(qty + 0.5).toFixed(2))}>+</button>
          </div>
        </label>
        <div className="pills">{steps.map((s) => <button key={s} className={'pill' + (qty === s ? ' on' : '')} onClick={() => setQty(s)}>{s}×</button>)}</div>
        <div className="row gap"><button className="btn ghost" onClick={onClose}>{t('Cancel')}</button><button className="btn primary grow" disabled={!qty} onClick={() => onAdd(f, u, qty)}>{t('Add')}</button></div>
      </div>
    </div>
  )
}

function QuickAdd({ onClose, onAdd }: { onClose: () => void; onAdd: (f: Food) => void }) {
  const t = useT()
  const [v, setV] = useState({ name: '', kcal: '', p: '', c: '', f: '' })
  const s = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value })
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{t('Just the number')}</h3>
        <label>{t('Name')}<input value={v.name} onChange={s('name')} placeholder="Hotel lunch" /></label>
        <label>{t('Calories')}<input type="number" inputMode="numeric" value={v.kcal} onChange={s('kcal')} /></label>
        <div className="row gap">
          <label className="grow">{t('Protein')}<input type="number" inputMode="decimal" value={v.p} onChange={s('p')} /></label>
          <label className="grow">{t('Carbs')}<input type="number" inputMode="decimal" value={v.c} onChange={s('c')} /></label>
          <label className="grow">{t('Fat')}<input type="number" inputMode="decimal" value={v.f} onChange={s('f')} /></label>
        </div>
        <div className="row gap"><button className="btn ghost" onClick={onClose}>{t('Cancel')}</button>
          <button className="btn primary grow" disabled={!v.kcal} onClick={() => onAdd({
            ref: 'q', name: v.name || 'Quick add', source: 'custom', units: [{ label: '1 serving', grams: 0 }],
            perUnit: { kcal: +v.kcal, p: +v.p || 0, c: +v.c || 0, f: +v.f || 0, fib: 0 },
          })}>{t('Add')}</button></div>
      </div>
    </div>
  )
}

function CustomFood({ onClose, onSaved }: { onClose: () => void; onSaved: (f: Food) => void }) {
  const t = useT()
  const lang = useLang()
  const [v, setV] = useState({ name: '', serving_label: '1 serving', serving_g: '', kcal: '', protein: '', carbs: '', fat: '', fibre: '' })
  const s = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value })
  const [err, setErr] = useState('')
  async function save() {
    const row = { name: v.name, serving_label: v.serving_label || '1 serving', serving_g: v.serving_g ? +v.serving_g : null,
      kcal: +v.kcal, protein: +v.protein || 0, carbs: +v.carbs || 0, fat: +v.fat || 0, fibre: +v.fibre || 0 }
    const { data, error } = await supabase.from('nalam_custom_foods').insert(row).select().single()
    if (error) setErr(error.message)
    else onSaved(customToFood(data as CustomRow))
  }
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{t('My recipe')}</h3>
        <p className="muted small">{lang === 'ta' ? 'பாக்கெட் லேபிள் அல்லது உங்கள் சமையல் குறிப்பிலிருந்து.' : 'From a packet label or your own recipe (e.g. "Amma\'s fish kuzhambu").'}</p>
        <label>{t('Name')}<input value={v.name} onChange={s('name')} /></label>
        <div className="row gap">
          <label className="grow">{t('Serving size')}<input value={v.serving_label} onChange={s('serving_label')} /></label>
          <label style={{ width: 90 }}>g<input type="number" inputMode="decimal" value={v.serving_g} onChange={s('serving_g')} /></label>
        </div>
        <label>{t('Calories')}<input type="number" inputMode="numeric" value={v.kcal} onChange={s('kcal')} /></label>
        <div className="row gap">
          <label className="grow">{t('Protein')}<input type="number" inputMode="decimal" value={v.protein} onChange={s('protein')} /></label>
          <label className="grow">{t('Carbs')}<input type="number" inputMode="decimal" value={v.carbs} onChange={s('carbs')} /></label>
          <label className="grow">{t('Fat')}<input type="number" inputMode="decimal" value={v.fat} onChange={s('fat')} /></label>
        </div>
        {err && <p className="note">{err}</p>}
        <div className="row gap"><button className="btn ghost" onClick={onClose}>{t('Cancel')}</button><button className="btn primary grow" disabled={!v.name || !v.kcal} onClick={save}>{t('Save')}</button></div>
      </div>
    </div>
  )
}
