import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import type { Ctx } from '../App'
import { supabase } from '../lib/supabase'
import { useT, useLang } from '../lib/i18n'
import { today, addDays, pretty } from '../lib/date'
import { Ring, Bar } from '../components/Ring'
import { Icon } from '../components/Icon'
import { EXERCISES, exerciseKcal } from '../lib/calc'

type Log = { id: string; meal: string; food_name: string; qty: number; unit_label: string; kcal: number; protein: number; carbs: number; fat: number }
type Ex = { id: string; name: string; minutes: number; kcal: number }
const MEALS: [string, string][] = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snacks', 'Snacks']]

export default function Diary({ ctx }: { ctx: Ctx }) {
  const t = useT()
  const lang = useLang()
  const p = ctx.profile
  const [date, setDate] = useState(() => sessionStorage.getItem('nalam-date') || today())
  const [logs, setLogs] = useState<Log[]>([])
  const [ex, setEx] = useState<Ex[]>([])
  const [water, setWater] = useState(0)
  const [streak, setStreak] = useState(0)
  const [exOpen, setExOpen] = useState(false)

  useEffect(() => { sessionStorage.setItem('nalam-date', date) }, [date])

  const load = useCallback(async () => {
    const [a, b, c] = await Promise.all([
      supabase.from('nalam_food_logs').select('*').eq('log_date', date).order('created_at'),
      supabase.from('nalam_exercise_logs').select('*').eq('log_date', date).order('created_at'),
      supabase.from('nalam_water_logs').select('glasses').eq('log_date', date).maybeSingle(),
    ])
    setLogs((a.data as Log[]) ?? [])
    setEx((b.data as Ex[]) ?? [])
    setWater(c.data?.glasses ?? 0)
  }, [date])
  useEffect(() => { load() }, [load])

  useEffect(() => {
    // streak = consecutive days (ending today or yesterday) with any food logged
    supabase.from('nalam_food_logs').select('log_date').gte('log_date', addDays(today(), -60)).then(({ data }) => {
      const days = new Set((data ?? []).map((r) => r.log_date))
      let d = days.has(today()) ? today() : addDays(today(), -1)
      let n = 0
      while (days.has(d)) { n++; d = addDays(d, -1) }
      setStreak(n)
    })
  }, [logs.length])

  const food = logs.reduce((s, l) => s + l.kcal, 0)
  const burned = ex.reduce((s, e) => s + e.kcal, 0)
  const remaining = p.calorie_goal - food + burned
  const sum = (k: 'protein' | 'carbs' | 'fat') => logs.reduce((s, l) => s + (l[k] || 0), 0)

  async function del(id: string) {
    await supabase.from('nalam_food_logs').delete().eq('id', id)
    load()
  }
  async function delEx(id: string) {
    await supabase.from('nalam_exercise_logs').delete().eq('id', id)
    load()
  }
  async function setGlasses(n: number) {
    const g = Math.max(0, n)
    setWater(g)
    await supabase.from('nalam_water_logs').upsert({ user_id: p.id, log_date: date, glasses: g })
  }

  const hello = lang === 'ta' ? `வணக்கம், ${p.display_name || ''}` : `Vanakkam, ${p.display_name || 'friend'}`

  return (
    <div className="page">
      <header className="top">
        <div>
          <div className="hello">{hello}</div>
          <div className="datebar">
            <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="previous day"><Icon name="left" /></button>
            <b>{pretty(date, lang)}</b>
            <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} disabled={date >= today()} aria-label="next day"><Icon name="right" /></button>
          </div>
        </div>
        <div className="streak" title={t('Streak')}><Icon name="flame" size={18} /> {streak}</div>
      </header>

      <section className="card summary">
        <Ring value={food - burned} goal={p.calorie_goal}
          label={String(Math.abs(Math.round(remaining)))} sub={remaining >= 0 ? t('kcal left') : t('kcal over')} />
        <div className="eq">
          <div><span>{t('Goal')}</span><b>{p.calorie_goal}</b></div>
          <div><span>− {t('Food')}</span><b>{Math.round(food)}</b></div>
          <div><span>+ {t('Exercise')}</span><b>{Math.round(burned)}</b></div>
        </div>
        <div className="bars">
          <Bar name={t('Protein')} value={sum('protein')} goal={p.protein_g} cls="p" />
          <Bar name={t('Carbs')} value={sum('carbs')} goal={p.carbs_g} cls="c" />
          <Bar name={t('Fat')} value={sum('fat')} goal={p.fat_g} cls="f" />
        </div>
      </section>

      {MEALS.map(([key, label]) => {
        const items = logs.filter((l) => l.meal === key)
        const kc = items.reduce((s, l) => s + l.kcal, 0)
        return (
          <section key={key} className="card meal">
            <div className="meal-head"><h3>{t(label)}</h3><span className="kc">{Math.round(kc)} kcal</span></div>
            {items.map((l) => (
              <div key={l.id} className="item">
                <div><div className="item-name">{l.food_name}</div><div className="muted small">{+l.qty} × {l.unit_label}</div></div>
                <div className="item-right"><b>{Math.round(l.kcal)}</b><button className="icon-btn" onClick={() => del(l.id)} aria-label="delete"><Icon name="x" size={16} /></button></div>
              </div>
            ))}
            <Link className="add-link" to={`/add/${date}/${key}`}><Icon name="plus" size={18} /> {t('Add food')}</Link>
          </section>
        )
      })}

      <section className="card meal">
        <div className="meal-head"><h3>{t('Exercise')}</h3><span className="kc burn">−{Math.round(burned)} kcal</span></div>
        {ex.map((e) => (
          <div key={e.id} className="item">
            <div><div className="item-name">{e.name}</div><div className="muted small">{+e.minutes} min</div></div>
            <div className="item-right"><b>{e.kcal}</b><button className="icon-btn" onClick={() => delEx(e.id)} aria-label="delete"><Icon name="x" size={16} /></button></div>
          </div>
        ))}
        <button className="add-link" onClick={() => setExOpen(true)}><Icon name="run" size={18} /> {t('Exercise')}</button>
      </section>

      <section className="card water">
        <div className="meal-head"><h3>{t('Water')}</h3><span className="kc">{water}/{p.water_goal} {t('Glasses')}</span></div>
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
