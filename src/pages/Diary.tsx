import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import type { Ctx } from '../App'
import { supabase } from '../lib/supabase'
import { useT, useLang } from '../lib/i18n'
import { today, addDays, pretty } from '../lib/date'
import { MEALS, displayName, getReminders } from '../lib/meals'

const fmtTime = (hm: string, lang: string) => new Date(`2000-01-01T${hm}:00`).toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN', { hour: 'numeric', minute: '2-digit' })
import { Icon } from '../components/Icon'
import { EXERCISES, exerciseKcal } from '../lib/calc'

type Log = { id: string; meal: string; food_name: string; food_ref: string | null; qty: number; unit_label: string; grams: number | null; kcal: number; protein: number; carbs: number; fat: number; fibre: number }
type Ex = { id: string; name: string; minutes: number; kcal: number }

export default function Diary({ ctx }: { ctx: Ctx }) {
  const t = useT()
  const lang = useLang()
  const ta = lang === 'ta'
  const p = ctx.profile
  const [date, setDate] = useState(() => sessionStorage.getItem('nalam-date') || today())
  const [logs, setLogs] = useState<Log[]>([])
  const [prev, setPrev] = useState<Log[]>([])
  const [ex, setEx] = useState<Ex[]>([])
  const [water, setWater] = useState(0)
  const [logged, setLogged] = useState<Set<string>>(new Set())
  const [exOpen, setExOpen] = useState(false)
  const [busyCopy, setBusyCopy] = useState('')

  useEffect(() => { sessionStorage.setItem('nalam-date', date) }, [date])

  const load = useCallback(async () => {
    const [a, b, c, d] = await Promise.all([
      supabase.from('nalam_food_logs').select('*').eq('log_date', date).order('created_at'),
      supabase.from('nalam_exercise_logs').select('*').eq('log_date', date).order('created_at'),
      supabase.from('nalam_water_logs').select('glasses').eq('log_date', date).maybeSingle(),
      supabase.from('nalam_food_logs').select('*').eq('log_date', addDays(date, -1)).order('created_at'),
    ])
    setLogs((a.data as Log[]) ?? [])
    setEx((b.data as Ex[]) ?? [])
    setWater(c.data?.glasses ?? 0)
    setPrev((d.data as Log[]) ?? [])
  }, [date])
  useEffect(() => { load() }, [load])

  useEffect(() => {
    supabase.from('nalam_food_logs').select('log_date').gte('log_date', addDays(today(), -60))
      .then(({ data }) => setLogged(new Set((data ?? []).map((r) => r.log_date))))
  }, [logs.length])

  let streak = 0
  for (let d = logged.has(today()) ? today() : addDays(today(), -1); logged.has(d); d = addDays(d, -1)) streak++

  const food = logs.reduce((s, l) => s + l.kcal, 0)
  const burned = ex.reduce((s, e) => s + e.kcal, 0)
  const budget = p.calorie_goal + burned
  const left = Math.round(budget - food)
  const sum = (k: 'protein' | 'carbs' | 'fat') => logs.reduce((s, l) => s + (l[k] || 0), 0)
  const scale = Math.max(budget, food, 1)

  async function del(id: string) { await supabase.from('nalam_food_logs').delete().eq('id', id); load() }
  async function delEx(id: string) { await supabase.from('nalam_exercise_logs').delete().eq('id', id); load() }
  async function setGlasses(n: number) {
    const g = Math.max(0, n)
    setWater(g)
    await supabase.from('nalam_water_logs').upsert({ user_id: p.id, log_date: date, glasses: g })
  }
  async function copyPrev(meal: string) {
    setBusyCopy(meal)
    const rows = prev.filter((l) => l.meal === meal).map((l) => ({
      log_date: date, meal, food_name: l.food_name, food_ref: l.food_ref, qty: l.qty, unit_label: l.unit_label,
      grams: l.grams, kcal: l.kcal, protein: l.protein, carbs: l.carbs, fat: l.fat, fibre: l.fibre,
    }))
    await supabase.from('nalam_food_logs').insert(rows)
    setBusyCopy(''); load()
  }

  // gentle nudge: today, past the reminder time, nothing logged for that meal yet
  const rem = getReminders()
  const now = new Date()
  const hhmm = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0')
  const nudge = (key: string) => date === today() && key in rem && hhmm >= rem[key as keyof typeof rem] && !logs.some((l) => l.meal === key)

  const tip = (() => {
    if (!logs.length) return ta ? 'தட்டு காலியாக இருக்கிறது — முதல் உணவைச் சேர்ப்போம்.' : 'Your plate is empty — add your first food of the day.'
    if (left < 0) return ta ? 'இன்று கொஞ்சம் அதிகம் — பரவாயில்லை, ஒரு நடை போதும். நாளை புதிய நாள்!' : 'A little over today — no stress. A short walk helps, and tomorrow is a fresh start.'
    if (sum('protein') < p.protein_g * 0.5 && hhmm > '17:00') return ta ? 'புரதம் குறைவு — முட்டை, பருப்பு, தயிர் அல்லது சுண்டல் சேர்க்கலாம்.' : 'Protein is low — an egg, dal, curd or sundal would balance the day.'
    if (left < 300) return ta ? 'இரவுக்கு லேசான உணவு — ரசம் சாதம் அல்லது 2 இட்லி.' : 'Room for something light — rasam rice or 2 idlis.'
    return ta ? `நன்றாகப் போகிறது! இன்னும் ${left} கலோரி மீதம்.` : `Going well! ${left} kcal still yours to enjoy.`
  })()

  const week = Array.from({ length: 7 }, (_, i) => addDays(date > addDays(today(), -3) ? today() : addDays(date, 3), i - 6))
  const hello = ta ? `வணக்கம், ${p.display_name || ''}` : `Hello, ${p.display_name || 'friend'}`

  return (
    <div className="page">
      <header className="top">
        <div>
          <div className="hello">{hello}</div>
          <div className="muted small">{pretty(date, lang)}</div>
        </div>
        <div className="streak" title={t('Streak')}><Icon name="flame" size={18} /> {streak} {ta ? 'நாள்' : streak === 1 ? 'day' : 'days'}</div>
      </header>

      <div className="week">
        <button className="icon-btn" onClick={() => setDate(addDays(week[0], -1))} aria-label="earlier"><Icon name="left" size={18} /></button>
        {week.map((d) => {
          const dt = new Date(d + 'T12:00:00')
          return (
            <button key={d} className={'wday' + (d === date ? ' on' : '') + (d > today() ? ' future' : '')} disabled={d > today()} onClick={() => setDate(d)}>
              <span>{dt.toLocaleDateString(ta ? 'ta-IN' : 'en-IN', { weekday: 'narrow' })}</span>
              <b>{dt.getDate()}</b>
              <i className={logged.has(d) ? 'dot on' : 'dot'} />
            </button>
          )
        })}
      </div>

      <section className="card ilai">
        <div className="ilai-title">{ta ? 'இன்றைய தட்டு' : "Today's Plate"}</div>
        <div className="ilai-big">
          <b className={left < 0 ? 'over' : ''}>{Math.abs(left)}</b>
          <span>{left >= 0 ? (ta ? 'கலோரி இன்னும் உங்களுக்கு' : 'kcal left to enjoy') : (ta ? 'கலோரி திட்டத்தை விட அதிகம்' : 'kcal above plan')}</span>
        </div>
        <div className="leaf-bar" aria-label="calories by meal">
          {MEALS.map((m) => {
            const k = logs.filter((l) => l.meal === m.key).reduce((s, l) => s + l.kcal, 0)
            return k > 0 ? <div key={m.key} style={{ width: (k / scale) * 100 + '%', background: m.color }} /> : null
          })}
          {burned > 0 && <div className="moved" style={{ left: (p.calorie_goal / scale) * 100 + '%', width: (burned / scale) * 100 + '%' }} />}
        </div>
        <div className="leaf-legend">
          {MEALS.map((m) => {
            const k = logs.filter((l) => l.meal === m.key).reduce((s, l) => s + l.kcal, 0)
            return <span key={m.key}><i style={{ background: m.color }} />{ta ? m.ta : m.en} {Math.round(k)}</span>
          })}
          <span className="plan">{ta ? 'திட்டம்' : 'Plan'} {p.calorie_goal}{burned ? ` + ${Math.round(burned)} ${ta ? 'நகர்வு' : 'moved'}` : ''}</span>
        </div>
        <div className="balance">
          {([['protein', 'Protein', p.protein_g, 'p'], ['carbs', 'Carbs', p.carbs_g, 'c'], ['fat', 'Fat', p.fat_g, 'f']] as const).map(([k, label, goal, cls]) => (
            <div key={k} className={'bal ' + cls}>
              <div className="bal-fill" style={{ height: Math.min(100, (sum(k) / Math.max(goal, 1)) * 100) + '%' }} />
              <b>{Math.round(sum(k))}<small>/{goal}g</small></b><span>{t(label)}</span>
            </div>
          ))}
        </div>
        <p className="tip"><Icon name="leaf" size={16} /> {tip}</p>
      </section>

      {MEALS.map((m) => {
        const items = logs.filter((l) => l.meal === m.key)
        const kc = items.reduce((s, l) => s + l.kcal, 0)
        const prevItems = prev.filter((l) => l.meal === m.key)
        return (
          <section key={m.key} className={'card moment' + (nudge(m.key) ? ' nudge' : '')} style={{ ['--mc' as string]: m.color }}>
            <div className="moment-head">
              <span className="moment-icon"><Icon name={m.icon} size={20} /></span>
              <div className="grow"><h3>{ta ? m.ta : m.en}</h3><span className="muted small">{m.key in rem ? (ta ? 'சுமார் ' : 'around ') + fmtTime(rem[m.key as keyof typeof rem], lang) : (ta ? 'டீ, சிற்றுண்டி, பழம்' : 'Tea, snacks, fruit')}</span></div>
              <span className="kc">{Math.round(kc)} kcal</span>
            </div>
            {nudge(m.key) && <p className="nudge-txt"><Icon name="bell" size={15} /> {ta ? `${m.ta} உணவு சாப்பிட்டீர்களா? சேர்த்துவிடுங்கள்.` : `Had your ${m.en.toLowerCase()} meal? Add it to your plate.`}</p>}
            {items.map((l) => (
              <div key={l.id} className="item">
                <div><div className="item-name">{displayName(l.food_name, l.food_ref, lang)}</div><div className="muted small">{+l.qty} × {l.unit_label}</div></div>
                <div className="item-right"><b>{Math.round(l.kcal)}</b><button className="icon-btn" onClick={() => del(l.id)} aria-label="delete"><Icon name="x" size={16} /></button></div>
              </div>
            ))}
            <div className="moment-actions">
              <Link className="add-link" to={`/add/${date}/${m.key}`}><Icon name="plus" size={18} /> {t('Add food')}</Link>
              {!items.length && prevItems.length > 0 && (
                <button className="same-btn" disabled={busyCopy === m.key} onClick={() => copyPrev(m.key)}>
                  <Icon name="copy" size={16} /> {ta ? 'நேற்று போலவே' : 'Same as yesterday'} <small>({Math.round(prevItems.reduce((s, l) => s + l.kcal, 0))})</small>
                </button>
              )}
            </div>
          </section>
        )
      })}

      <section className="card moment" style={{ ['--mc' as string]: '#2f7a52' }}>
        <div className="moment-head">
          <span className="moment-icon"><Icon name="run" size={20} /></span>
          <div className="grow"><h3>{ta ? 'நகர்வு' : 'Movement'}</h3><span className="muted small">{ta ? 'நடை, யோகா, உடற்பயிற்சி' : 'Walks, yoga, workouts'}</span></div>
          <span className="kc burn">+{Math.round(burned)} kcal</span>
        </div>
        {ex.map((e) => (
          <div key={e.id} className="item">
            <div><div className="item-name">{e.name}</div><div className="muted small">{+e.minutes ? `${+e.minutes} min` : ''}</div></div>
            <div className="item-right"><b>{e.kcal}</b><button className="icon-btn" onClick={() => delEx(e.id)} aria-label="delete"><Icon name="x" size={16} /></button></div>
          </div>
        ))}
        <button className="add-link" onClick={() => setExOpen(true)}><Icon name="plus" size={18} /> {ta ? 'நகர்வைச் சேர்' : 'Add movement'}</button>
      </section>

      <section className="card water">
        <div className="moment-head">
          <span className="moment-icon" style={{ color: 'var(--water)' }}><Icon name="drop" size={20} /></span>
          <div className="grow"><h3>{t('Water')}</h3><span className="muted small">{ta ? '1 குவளை = 250 மி.லி' : '1 glass = 250 ml'}</span></div>
          <span className="kc">{water}/{p.water_goal}</span>
        </div>
        <div className="glasses">
          {Array.from({ length: Math.max(p.water_goal, water) }).map((_, i) => (
            <button key={i} className={'glass' + (i < water ? ' full' : '')} onClick={() => setGlasses(i < water ? i : i + 1)} aria-label={`glass ${i + 1}`}><Icon name="drop" /></button>
          ))}
          <button className="glass add" onClick={() => setGlasses(water + 1)} aria-label="add glass"><Icon name="plus" /></button>
        </div>
      </section>

      {exOpen && <ExerciseSheet date={date} kg={ctx.profile.start_weight_kg ?? 60} onClose={() => { setExOpen(false); load() }} />}
    </div>
  )
}

function ExerciseSheet({ date, kg, onClose }: { date: string; kg: number; onClose: () => void }) {
  const t = useT()
  const lang = useLang()
  const [sel, setSel] = useState(1)
  const [min, setMin] = useState(30)
  const [steps, setSteps] = useState('')
  const [w, setW] = useState(kg)
  useEffect(() => {
    supabase.from('nalam_weight_logs').select('weight_kg').order('log_date', { ascending: false }).limit(1).maybeSingle()
      .then(({ data }) => { if (data) setW(+data.weight_kg) })
  }, [])
  const met = EXERCISES[sel][3]
  // ~0.04 kcal per step for a 70 kg person, scaled by body weight
  const kcal = steps ? Math.round(+steps * 0.04 * (w / 70)) : exerciseKcal(met, w, min)
  async function save() {
    const label = steps ? (lang === 'ta' ? 'அடிகள்' : 'Steps') + ` (${steps})` : (lang === 'ta' ? EXERCISES[sel][2] : EXERCISES[sel][1])
    await supabase.from('nalam_exercise_logs').insert({ log_date: date, name: label, minutes: steps ? 0 : min, kcal, steps: steps ? +steps : null })
    onClose()
  }
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{t('Exercise')}</h3>
        <div className="ex-grid">
          {EXERCISES.map(([k, en, ta], i) => (
            <button key={k} className={'choice small' + (i === sel && !steps ? ' on' : '')} onClick={() => { setSel(i); setSteps('') }}>{lang === 'ta' ? ta : en}</button>
          ))}
        </div>
        <div className="row gap">
          <label className="grow">{t('Minutes')}<input type="number" inputMode="numeric" value={min} onChange={(e) => setMin(+e.target.value)} disabled={!!steps} /></label>
          <label className="grow">{t('Steps')}<input type="number" inputMode="numeric" placeholder="e.g. 6000" value={steps} onChange={(e) => setSteps(e.target.value)} /></label>
        </div>
        <div className="big-kcal">≈ {kcal} kcal</div>
        <div className="row gap"><button className="btn ghost" onClick={onClose}>{t('Cancel')}</button><button className="btn primary grow" onClick={save}>{t('Add')}</button></div>
      </div>
    </div>
  )
}
