import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useLang } from '../lib/i18n'
import { clearInvite } from '../lib/circle'
import { Icon } from '../components/Icon'

export default function Join() {
  const { code = '' } = useParams()
  const ta = useLang() === 'ta'
  const nav = useNavigate()
  const [g, setG] = useState<{ name: string; members: number } | null | undefined>(undefined)
  const [err, setErr] = useState('')

  useEffect(() => {
    clearInvite()
    supabase.rpc('nalam_group_preview', { code }).then(({ data }) => setG(data?.[0] ?? null))
  }, [code])

  async function join() {
    const { data, error } = await supabase.rpc('nalam_join_group', { code })
    if (error) setErr(error.message)
    else nav('/circle/' + data, { replace: true })
  }

  return (
    <div className="page">
      <section className="card soon-card">
        <div className="soon-icon"><Icon name="people" size={36} /></div>
        {g === undefined ? <p className="muted">…</p> : g === null ? (
          <>
            <h3>{ta ? 'இந்த அழைப்பு செல்லாது' : 'This invite is not valid'}</h3>
            <p className="muted small">{ta ? 'புதிய இணைப்பைக் கேளுங்கள்.' : 'Ask your friend for a fresh link.'}</p>
            <button className="btn ghost" onClick={() => nav('/circle')}>OK</button>
          </>
        ) : (
          <>
            <p className="muted small">{ta ? 'நீங்கள் அழைக்கப்பட்டுள்ளீர்கள்' : "You're invited to"}</p>
            <h2>{g.name}</h2>
            <p className="muted small">{g.members} {ta ? 'உறுப்பினர்கள்' : g.members === 1 ? 'member' : 'members'} · {ta ? 'உங்கள் உணவுப் பட்டியல் பகிரப்படாது' : 'your food list is never shared'}</p>
            {err && <p className="note">{err}</p>}
            <div className="row gap" style={{ marginTop: 12 }}>
              <button className="btn ghost" onClick={() => nav('/circle')}>{ta ? 'வேண்டாம்' : 'Not now'}</button>
              <button className="btn primary grow" onClick={join}>{ta ? 'சேர்' : 'Join'}</button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
