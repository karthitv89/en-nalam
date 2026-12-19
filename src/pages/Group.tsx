import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { Ctx } from '../App'
import { supabase } from '../lib/supabase'
import { useT, useLang } from '../lib/i18n'
import { today, addDays, weekStart, daysBetween } from '../lib/date'
import { METRICS, metricValue, inviteLink, type BoardRow, type Metric } from '../lib/circle'
import { Icon } from '../components/Icon'

type Group = { id: string; name: string; owner_id: string; invite_code: string }
type Challenge = { id: string; title: string; metric: Metric; target: number; starts_on: string; ends_on: string; created_by: string }
type Cheer = { id: number; from_user: string; to_user: string; emoji: string; created_at: string }
const EMOJI = ['👏', '🔥', '💪', '🌟', '❤️']

export default function Group({ ctx }: { ctx: Ctx }) {
  const { id = '' } = useParams()
  const t = useT()
  const ta = useLang() === 'ta'
  const nav = useNavigate()
  const me = ctx.profile.id
  const [g, setG] = useState<Group | null>(null)
  const [board, setBoard] = useState<BoardRow[]>([])
  const [metric, setMetric] = useState<Metric>('minutes')
  const [chs, setChs] = useState<(Challenge & { rows: BoardRow[] })[]>([])
  const [cheers, setCheers] = useState<Cheer[]>([])
  const [sheet, setSheet] = useState<'challenge' | 'menu' | null>(null)
  const [cheerFor, setCheerFor] = useState<BoardRow | null>(null)
  const [copied, setCopied] = useState(false)

  const ws = weekStart(today())
  const load = useCallback(async () => {
    const { data: gd } = await supabase.from('nalam_groups').select('*').eq('id', id).maybeSingle()
    if (!gd) { nav('/circle', { replace: true }); return }
    setG(gd as Group)
    const [b, c, ch] = await Promise.all([
      supabase.rpc('nalam_group_board', { g: id, d1: ws, d2: addDays(ws, 6) }),
      supabase.from('nalam_challenges').select('*').eq('group_id', id).gte('ends_on', addDays(today(), -7)).order('ends_on'),
      supabase.from('nalam_cheers').select('*').eq('group_id', id).order('created_at', { ascending: false }).limit(12),
    ])
    setBoard((b.data as BoardRow[]) ?? [])
    setCheers((ch.data as Cheer[]) ?? [])
    const list = (c.data as Challenge[]) ?? []
    const withRows = await Promise.all(list.map(async (x) => {
      const r = await supabase.rpc('nalam_group_board', { g: id, d1: x.starts_on, d2: x.ends_on })
      return { ...x, rows: (r.data as BoardRow[]) ?? [] }
    }))
    setChs(withRows)
  }, [id, ws, nav])
  useEffect(() => { load() }, [load])

  if (!g) return <div className="page"><p className="muted">…</p></div>

  const names = new Map(board.map((r) => [r.user_id, r.user_id === me ? (ta ? 'நீங்கள்' : 'You') : r.display_name || '—']))
  const ranked = [...board].sort((a, b) => metricValue(b, metric) - metricValue(a, metric))
  const hiddenPlan = metric === 'plan' && board.some((r) => r.plan === null)
  const link = inviteLink(g.invite_code)
  const shareText = ta
    ? `நலம் செயலியில் "${g.name}" குழுவில் என்னுடன் சேருங்கள்! ${link}`
    : `Join my "${g.name}" circle on Nalam – let's stay fit together! ${link}`

  async function share() {
    if (navigator.share) { try { await navigator.share({ title: 'Nalam', text: shareText }); return } catch { /* cancelled */ } }
    window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank')
  }
  async function copy() {
    await navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500)
  }
  async function cheer(to: string, emoji: string) {
    setCheerFor(null)
    await supabase.from('nalam_cheers').insert({ group_id: id, to_user: to, emoji })
    load()
  }
  async function leave() {
    if (g!.owner_id === me) await supabase.from('nalam_groups').delete().eq('id', id)
    else await supabase.from('nalam_group_members').delete().eq('group_id', id).eq('user_id', me)
    nav('/circle', { replace: true })
  }
  async function removeChallenge(cid: string) { await supabase.from('nalam_challenges').delete().eq('id', cid); load() }

  const unit = (m: Metric) => (ta ? METRICS[m].unitTa : METRICS[m].unit)
  const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')

  return (
    <div className="page">
      <header className="top slim">
        <button className="icon-btn" onClick={() => nav('/circle')} aria-label="back"><Icon name="left" /></button>
        <h2 className="grow center">{g.name}</h2>
        <button className="icon-btn" onClick={() => setSheet('menu')} aria-label="menu">⋯</button>
      </header>

      <section className="card invite">
        <div><b>{ta ? 'நண்பர்களை அழையுங்கள்' : 'Invite friends'}</b><div className="muted small">{ta ? 'குறியீடு' : 'Code'}: <code>{g.invite_code}</code></div></div>
        <div className="row gap">
          <button className="btn ghost" onClick={copy}>{copied ? '✓' : (ta ? 'நகல்' : 'Copy link')}</button>
          <button className="btn primary" onClick={share}>{ta ? 'பகிர்' : 'Share'}</button>
        </div>
      </section>

      <section className="card">
        <div className="meal-head"><h3>{ta ? 'இந்த வாரம்' : 'This week'}</h3><span className="muted small">{ta ? 'திங்கள் முதல்' : 'since Monday'}</span></div>
        <div className="metric-tabs">
          {(Object.keys(METRICS) as Metric[]).map((m) => (
            <button key={m} className={'pill' + (metric === m ? ' on' : '')} onClick={() => setMetric(m)}>{ta ? METRICS[m].ta : METRICS[m].en}</button>
          ))}
        </div>
        {ranked.map((r, i) => {
          const v = metricValue(r, metric)
          const hidden = metric === 'plan' && r.plan === null
          return (
            <div key={r.user_id} className={'rank' + (r.user_id === me ? ' me' : '')}>
              <span className={'pos p' + (i + 1)}>{hidden ? '·' : i + 1}</span>
              <span className="grow"><b>{names.get(r.user_id)}</b></span>
              <span className="val">{hidden ? <span className="muted small">{ta ? 'மறைக்கப்பட்டது' : 'private'}</span> : <>{fmt(v)} <small>{unit(metric)}</small></>}</span>
              {r.user_id !== me && <button className="icon-btn cheer" onClick={() => setCheerFor(r)} aria-label="cheer"><Icon name="heart" size={18} /></button>}
            </div>
          )
        })}
        {hiddenPlan && <p className="muted small">{ta ? '"திட்டப்படி" நாட்களைப் பகிர விரும்புவோர் மட்டும் காட்டப்படுவர் (நான் → பகிர்வு).' : 'On-plan days show only for people who choose to share them (Me → Sharing).'}</p>}
        {board.length === 1 && <p className="muted small">{ta ? 'நண்பர்களை அழைத்து போட்டியைத் தொடங்குங்கள்!' : 'Invite a friend to get the board going!'}</p>}
      </section>

      <section className="card">
        <div className="meal-head"><h3>{ta ? 'சவால்கள்' : 'Challenges'}</h3>
          <button className="link" style={{ padding: 0 }} onClick={() => setSheet('challenge')}>+ {ta ? 'புதியது' : 'New'}</button></div>
        {chs.length === 0 && <p className="muted small">{ta ? 'எ.கா. "இந்த வாரம் 150 நிமிடம் நடை"' : 'e.g. "Walk 150 minutes this week" or "8 glasses a day for 14 days".'}</p>}
        {chs.map((c) => {
          const left = daysBetween(today(), c.ends_on)
          const done = left < 0
          const rows = [...c.rows].sort((a, b) => metricValue(b, c.metric) - metricValue(a, c.metric))
          return (
            <div key={c.id} className="challenge">
              <div className="ch-head">
                <div><b>{c.title}</b><div className="muted small">{fmt(c.target)} {unit(c.metric)} · {done ? (ta ? 'முடிந்தது' : 'finished') : left === 0 ? (ta ? 'இன்று கடைசி நாள்' : 'last day today') : `${left + 1} ${ta ? 'நாட்கள் மீதம்' : 'days left'}`}</div></div>
                {c.created_by === me && <button className="icon-btn" onClick={() => removeChallenge(c.id)} aria-label="remove"><Icon name="x" size={16} /></button>}
              </div>
              {rows.map((r) => {
                const v = metricValue(r, c.metric)
                const hidden = c.metric === 'plan' && r.plan === null
                const pct = Math.min(100, (v / c.target) * 100)
                return (
                  <div key={r.user_id} className="ch-row">
                    <span className="ch-name">{names.get(r.user_id) ?? r.display_name}{pct >= 100 && !hidden ? ' 🏅' : ''}</span>
                    <div className="bar-track grow"><div className="bar-fill leaf" style={{ width: (hidden ? 0 : pct) + '%' }} /></div>
                    <span className="ch-val">{hidden ? '–' : fmt(v)}</span>
                  </div>
                )
              })}
            </div>
          )
        })}
      </section>

      {cheers.length > 0 && (
        <section className="card">
          <h3>{ta ? 'உற்சாகங்கள்' : 'Cheers'}</h3>
          {cheers.map((c) => (
            <div key={c.id} className="cheer-row">
              <span className="cheer-emoji">{c.emoji}</span>
              <span><b>{names.get(c.from_user) ?? '—'}</b> → <b>{names.get(c.to_user) ?? '—'}</b></span>
              <span className="muted small">{new Date(c.created_at).toLocaleDateString(ta ? 'ta-IN' : 'en-IN', { day: 'numeric', month: 'short' })}</span>
            </div>
          ))}
        </section>
      )}

      {cheerFor && (
        <div className="sheet-bg" onClick={() => setCheerFor(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{ta ? `${cheerFor.display_name}-க்கு உற்சாகம்` : `Cheer ${cheerFor.display_name}`}</h3>
            <div className="emoji-row">{EMOJI.map((e) => <button key={e} onClick={() => cheer(cheerFor.user_id, e)}>{e}</button>)}</div>
          </div>
        </div>
      )}
      {sheet === 'challenge' && <ChallengeSheet groupId={id} onClose={() => { setSheet(null); load() }} />}
      {sheet === 'menu' && (
        <div className="sheet-bg" onClick={() => setSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{g.name}</h3>
            <button className="btn ghost wide" onClick={leave} style={{ color: 'var(--chili)' }}>
              {g.owner_id === me ? (ta ? 'குழுவை நீக்கு (அனைவருக்கும்)' : 'Delete group for everyone') : (ta ? 'குழுவிலிருந்து வெளியேறு' : 'Leave group')}
            </button>
            <button className="btn ghost wide" style={{ marginTop: 8 }} onClick={() => setSheet(null)}>{t('Cancel')}</button>
          </div>
        </div>
      )}
    </div>
  )
}

function ChallengeSheet({ groupId, onClose }: { groupId: string; onClose: () => void }) {
  const t = useT()
  const ta = useLang() === 'ta'
  const presets: { metric: Metric; target: number; days: number; en: string; ta: string }[] = [
    { metric: 'minutes', target: 150, days: 7, en: 'Move 150 minutes this week', ta: 'இந்த வாரம் 150 நிமிடம் நகர்வு' },
    { metric: 'steps', target: 50000, days: 7, en: '50,000 steps in 7 days', ta: '7 நாட்களில் 50,000 அடிகள்' },
    { metric: 'water', target: 112, days: 14, en: '8 glasses a day for 14 days', ta: '14 நாட்கள் தினமும் 8 குவளை' },
    { metric: 'days', target: 7, days: 7, en: 'Log food all 7 days', ta: '7 நாளும் உணவைப் பதிவு செய்' },
    { metric: 'plan', target: 5, days: 7, en: 'Stay on plan 5 of 7 days', ta: '7-ல் 5 நாள் திட்டப்படி' },
  ]
  const [title, setTitle] = useState(ta ? presets[0].ta : presets[0].en)
  const [metric, setMetric] = useState<Metric>('minutes')
  const [target, setTarget] = useState(150)
  const [days, setDays] = useState(7)
  const [err, setErr] = useState('')

  async function save() {
    const { error } = await supabase.from('nalam_challenges').insert({
      group_id: groupId, title: title.trim(), metric, target, starts_on: today(), ends_on: addDays(today(), days - 1),
    })
    if (error) setErr(error.message)
    else onClose()
  }
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{ta ? 'புதிய சவால்' : 'New challenge'}</h3>
        <div className="choices">
          {presets.map((p) => (
            <button key={p.en} className={'choice small' + (title === (ta ? p.ta : p.en) ? ' on' : '')} style={{ width: '100%', marginBottom: 6 }}
              onClick={() => { setTitle(ta ? p.ta : p.en); setMetric(p.metric); setTarget(p.target); setDays(p.days) }}>{ta ? p.ta : p.en}</button>
          ))}
        </div>
        <label>{t('Name')}<input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} /></label>
        <div className="row gap">
          <label className="grow">{ta ? 'அளவு' : 'Measure'}
            <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
              {(Object.keys(METRICS) as Metric[]).map((m) => <option key={m} value={m}>{ta ? METRICS[m].ta : METRICS[m].en}</option>)}
            </select>
          </label>
          <label style={{ width: 100 }}>{ta ? 'இலக்கு' : 'Target'}<input type="number" inputMode="numeric" value={target} onChange={(e) => setTarget(+e.target.value)} /></label>
        </div>
        <div className="pills">{[7, 14, 30].map((d) => <button key={d} className={'pill' + (days === d ? ' on' : '')} onClick={() => setDays(d)}>{d} {ta ? 'நாள்' : 'days'}</button>)}</div>
        {err && <p className="note">{err}</p>}
        <div className="row gap"><button className="btn ghost" onClick={onClose}>{t('Cancel')}</button><button className="btn primary grow" disabled={!title.trim() || target <= 0} onClick={save}>{ta ? 'தொடங்கு' : 'Start'}</button></div>
      </div>
    </div>
  )
}
