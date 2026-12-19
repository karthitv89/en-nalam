import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Ctx } from '../App'
import { supabase } from '../lib/supabase'
import { useT, useLang } from '../lib/i18n'
import { Icon } from '../components/Icon'

type G = { id: string; name: string; owner_id: string; nalam_group_members: { count: number }[] }

export default function Friends({ ctx }: { ctx: Ctx }) {
  void ctx
  const t = useT()
  const ta = useLang() === 'ta'
  const nav = useNavigate()
  const [groups, setGroups] = useState<G[] | null>(null)
  const [sheet, setSheet] = useState<'new' | 'join' | null>(null)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')

  const load = () => supabase.from('nalam_groups').select('id,name,owner_id,nalam_group_members(count)').order('created_at')
    .then(({ data }) => setGroups((data as G[]) ?? []))
  useEffect(() => { load() }, [])

  async function create() {
    setErr('')
    const { data, error } = await supabase.from('nalam_groups').insert({ name: name.trim() }).select('id').single()
    if (error) { setErr(error.message); return }
    nav('/circle/' + data.id)
  }
  function join() {
    const c = code.trim().split('/').pop()!.toLowerCase()
    if (c) nav('/join/' + c)
  }

  const ideas = ta ? ['குடும்பம்', 'அலுவலக நண்பர்கள்', 'பள்ளித் தோழிகள்', 'காலை நடை குழு'] : ['Family', 'Office friends', 'School friends', 'Morning walkers']

  return (
    <div className="page">
      <header className="top slim"><h2>{t('Circle')}</h2></header>
      <p className="muted small">{ta
        ? 'நண்பர்களுடன் சேர்ந்து நகருங்கள். உங்கள் உணவுப் பட்டியல் எப்போதும் தனிப்பட்டது.'
        : 'Move together with friends and family. Your food list always stays private.'}</p>

      {groups === null ? <p className="muted">…</p> : groups.length === 0 ? (
        <section className="card soon-card">
          <div className="soon-icon"><Icon name="people" size={36} /></div>
          <h3>{ta ? 'உங்கள் முதல் வட்டம்' : 'Start your first circle'}</h3>
          <p className="muted small">{ta ? 'ஒரு குழுவை உருவாக்கி WhatsApp-ல் இணைப்பைப் பகிருங்கள்.' : 'Create a group and share the invite link on WhatsApp.'}</p>
        </section>
      ) : groups.map((g) => (
        <Link key={g.id} to={'/circle/' + g.id} className="card group-card">
          <div className="group-avatar">{g.name.trim().charAt(0).toUpperCase()}</div>
          <div className="grow"><b>{g.name}</b><div className="muted small">{g.nalam_group_members?.[0]?.count ?? 1} {ta ? 'உறுப்பினர்கள்' : (g.nalam_group_members?.[0]?.count ?? 1) === 1 ? 'member' : 'members'}</div></div>
          <Icon name="right" size={18} />
        </Link>
      ))}

      <div className="row gap" style={{ marginTop: 6 }}>
        <button className="btn primary grow" onClick={() => setSheet('new')}><Icon name="plus" size={16} /> {ta ? 'குழு உருவாக்கு' : 'New group'}</button>
        <button className="btn ghost grow" onClick={() => setSheet('join')}>{ta ? 'குறியீட்டால் சேர்' : 'Join with code'}</button>
      </div>

      {sheet === 'new' && (
        <div className="sheet-bg" onClick={() => setSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{ta ? 'புதிய குழு' : 'New group'}</h3>
            <label>{t('Name')}<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoFocus /></label>
            <div className="pills wrap">{ideas.map((i) => <button key={i} className="pill" onClick={() => setName(i)}>{i}</button>)}</div>
            {err && <p className="note">{err}</p>}
            <div className="row gap"><button className="btn ghost" onClick={() => setSheet(null)}>{t('Cancel')}</button><button className="btn primary grow" disabled={!name.trim()} onClick={create}>{ta ? 'உருவாக்கு' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {sheet === 'join' && (
        <div className="sheet-bg" onClick={() => setSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{ta ? 'குழுவில் சேர்' : 'Join a group'}</h3>
            <label>{ta ? 'அழைப்புக் குறியீடு அல்லது இணைப்பு' : 'Invite code or link'}<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="a1b2c3d4" autoFocus /></label>
            <div className="row gap"><button className="btn ghost" onClick={() => setSheet(null)}>{t('Cancel')}</button><button className="btn primary grow" disabled={!code.trim()} onClick={join}>{ta ? 'அடுத்து' : 'Next'}</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
