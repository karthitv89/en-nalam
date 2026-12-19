import { useEffect, useState, useCallback } from 'react'
import { HashRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import type { Profile } from './lib/calc'
import { LangCtx, useT } from './lib/i18n'
import Auth from './pages/Auth'
import Onboarding from './pages/Onboarding'
import Diary from './pages/Diary'
import AddFood from './pages/AddFood'
import Progress from './pages/Progress'
import Friends from './pages/Friends'
import Me from './pages/Me'
import Group from './pages/Group'
import Join from './pages/Join'
import { captureInvite, pendingInvite } from './lib/circle'

captureInvite()
import { Icon } from './components/Icon'

export type Ctx = { profile: Profile; reload: () => Promise<void>; session: Session }

function Nav() {
  const t = useT()
  const items: [string, string, string][] = [
    ['/', 'leaf', 'Today'], ['/progress', 'chart', 'Journey'], ['/circle', 'people', 'Circle'], ['/me', 'heart', 'Me'],
  ]
  return (
    <nav className="tabbar">
      {items.map(([to, ic, label]) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => 'tab' + (isActive ? ' on' : '')}>
          <Icon name={ic} />
          <span>{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)
  const [loadErr, setLoadErr] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const reload = useCallback(async () => {
    if (!session) return
    const { data, error } = await supabase.from('nalam_profiles').select('*').eq('id', session.user.id).maybeSingle()
    if (error) { setLoadErr(error.message); return }
    if (!data) {
      const name = (session.user.user_metadata?.display_name as string) || ''
      const { data: created, error: e2 } = await supabase.from('nalam_profiles').insert({ id: session.user.id, display_name: name }).select().single()
      if (e2) { setLoadErr(e2.message); return }
      setProfile(created as Profile)
    } else setProfile(data as Profile)
    setLoadErr('')
  }, [session])

  useEffect(() => {
    if (session) reload()
    else if (session === null) setProfile(null)
  }, [session, reload])

  const lang = profile?.lang ?? ((localStorage.getItem('nalam-lang') as 'en' | 'ta') || 'en')
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  if (session && loadErr) {
    return (
      <div className="splash"><div className="center">
        <div className="logo-big">Nalam</div>
        <p className="note">Could not load your profile: {loadErr}</p>
        <button className="btn primary" onClick={() => reload()}>Retry</button>{' '}
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div></div>
    )
  }
  if (session === undefined || (session && profile === undefined)) {
    return <div className="splash"><div className="logo-big">Nalam</div></div>
  }
  if (!session || !profile) return <LangCtx.Provider value={lang}><Auth /></LangCtx.Provider>

  const ctx: Ctx = { profile, reload, session }
  if (!profile.onboarded) return <LangCtx.Provider value={lang}><Onboarding ctx={ctx} /></LangCtx.Provider>

  return (
    <LangCtx.Provider value={lang}>
      <HashRouter>
        <div className="shell">
          <Routes>
            <Route path="/" element={<Diary ctx={ctx} />} />
            <Route path="/add/:date/:meal" element={<AddFood ctx={ctx} />} />
            <Route path="/progress" element={<Progress ctx={ctx} />} />
            <Route path="/circle" element={<Friends ctx={ctx} />} />
            <Route path="/circle/:id" element={<Group ctx={ctx} />} />
            <Route path="/join/:code" element={<Join />} />
            <Route path="/me" element={<Me ctx={ctx} />} />
            <Route path="*" element={<Navigate to={pendingInvite() ? '/join/' + pendingInvite() : '/'} />} />
          </Routes>
        </div>
        <Nav />
      </HashRouter>
    </LangCtx.Provider>
  )
}
