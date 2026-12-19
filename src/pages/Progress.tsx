import { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, ReferenceLine, CartesianGrid } from 'recharts'
import type { Ctx } from '../App'
import { supabase } from '../lib/supabase'
import { useT, useLang } from '../lib/i18n'
import { today, addDays } from '../lib/date'

export default function Progress({ ctx }: { ctx: Ctx }) {
  const t = useT()
  const lang = useLang()
  const p = ctx.profile
  const [weights, setWeights] = useState<{ d: string; w: number }[]>([])
  const [cal, setCal] = useState<{ d: string; k: number }[]>([])
  const [w, setW] = useState('')
  const [range, setRange] = useState(7)

  async function load() {
    const from = addDays(today(), -(range - 1))
    const [a, b] = await Promise.all([
      supabase.from('nalam_weight_logs').select('log_date,weight_kg').order('log_date'),
      supabase.from('nalam_food_logs').select('log_date,kcal').gte('log_date', from),
    ])
    setWeights((a.data ?? []).map((r) => ({ d: r.log_date.slice(5), w: +r.weight_kg })))
    const m = new Map<string, number>()
    for (const r of b.data ?? []) m.set(r.log_date, (m.get(r.log_date) ?? 0) + +r.kcal)
    setCal(Array.from({ length: range }, (_, i) => { const d = addDays(from, i); return { d: d.slice(5), k: Math.round(m.get(d) ?? 0) } }))
  }
  useEffect(() => { load() }, [range])

  async function logWeight() {
    if (!w) return
    await supabase.from('nalam_weight_logs').upsert({ user_id: p.id, log_date: today(), weight_kg: +w })
    setW(''); load()
  }

  const cur = weights.at(-1)?.w ?? p.start_weight_kg ?? 0
  const start = p.start_weight_kg ?? cur
  const goal = p.goal_weight_kg ?? cur
  const done = start !== goal ? Math.max(0, Math.min(1, (start - cur) / (start - goal))) : 1
  const logged = cal.filter((c) => c.k > 0)
  const avg = logged.length ? Math.round(logged.reduce((s, c) => s + c.k, 0) / logged.length) : 0

  return (
    <div className="page">
      <header className="top slim"><h2>{t('Progress')}</h2></header>

      <section className="card">
        <div className="weight-head">
          <div><span className="muted small">{t('Weight')}</span><div className="big">{cur} <small>kg</small></div></div>
          <div className="right"><span className="muted small">{t('Goal')}</span><div className="big">{goal} <small>kg</small></div></div>
        </div>
        <div className="bar-track"><div className="bar-fill leaf" style={{ width: done * 100 + '%' }} /></div>
        <p className="muted small">{lang === 'ta' ? `${(start - cur).toFixed(1)} கி.கி மாற்றம் · இலக்கிற்கு ${Math.abs(cur - goal).toFixed(1)} கி.கி` : `${(start - cur).toFixed(1)} kg ${start >= cur ? 'lost' : 'gained'} · ${Math.abs(cur - goal).toFixed(1)} kg to go`}</p>
        {weights.length > 1 && (
          <div className="chart">
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={weights} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid stroke="var(--line)" vertical={false} />
                <XAxis dataKey="d" tick={{ fontSize: 11 }} />
                <YAxis domain={['dataMin - 1', 'dataMax + 1']} tick={{ fontSize: 11 }} />
                <Tooltip />
                <ReferenceLine y={goal} stroke="var(--turmeric)" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="w" stroke="var(--leaf)" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="row gap">
          <input className="grow" type="number" inputMode="decimal" step="0.1" placeholder={t('Weight (kg)')} value={w} onChange={(e) => setW(e.target.value)} />
          <button className="btn primary" onClick={logWeight}>{t('Log weight')}</button>
        </div>
      </section>

      <section className="card">
        <div className="meal-head">
          <h3>{t('Calories')}</h3>
          <div className="seg mini">
            <button className={range === 7 ? 'on' : ''} onClick={() => setRange(7)}>7</button>
            <button className={range === 30 ? 'on' : ''} onClick={() => setRange(30)}>30</button>
          </div>
        </div>
        <p className="muted small">{t('Average')}: <b>{avg}</b> kcal · {t('Goal')}: {p.calorie_goal}</p>
        <div className="chart">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={cal} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="d" tick={{ fontSize: 10 }} interval={range === 7 ? 0 : 4} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <ReferenceLine y={p.calorie_goal} stroke="var(--turmeric)" strokeDasharray="4 4" />
              <Bar dataKey="k" fill="var(--leaf)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}
