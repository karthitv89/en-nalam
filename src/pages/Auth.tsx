import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useT, useLang } from '../lib/i18n'

export default function Auth() {
  const t = useT()
  const lang = useLang()
  const [mode, setMode] = useState<'in' | 'up'>('up')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg('')
    if (mode === 'up') {
      const { data, error } = await supabase.auth.signUp({
        email, password: pw,
        options: { data: { display_name: name }, emailRedirectTo: location.origin + location.pathname },
      })
      if (error) setMsg(error.message)
      else if (!data.session) setMsg(lang === 'ta' ? 'உங்கள் மின்னஞ்சலைச் சரிபார்த்து இணைப்பைத் திறக்கவும்.' : 'Check your email and tap the link to confirm, then sign in.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pw })
      if (error) setMsg(error.message)
    }
    setBusy(false)
  }

  const setLang = (l: string) => { localStorage.setItem('nalam-lang', l); location.reload() }

  return (
    <div className="auth">
      <div className="auth-hero">
        <div className="kolam" aria-hidden />
        <h1 className="logo-big">{lang === 'ta' ? 'நலம்' : 'Nalam'}</h1>
        <p className="tag">{lang === 'ta' ? 'உங்கள் உணவு, உங்கள் நலம்' : 'Eat what you love. Know what you eat.'}</p>
      </div>
      <form className="card auth-card" onSubmit={submit}>
        <div className="seg">
          <button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>{t('Create account')}</button>
          <button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>{t('Sign in')}</button>
        </div>
        {mode === 'up' && <label>{t('Your name')}<input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>}
        <label>{t('Email')}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label>{t('Password')}<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} /></label>
        {msg && <p className="note">{msg}</p>}
        <button className="btn primary" disabled={busy}>{mode === 'up' ? t('Create account') : t('Sign in')}</button>
        <div className="lang-switch">
          <button type="button" onClick={() => setLang('en')} className={lang === 'en' ? 'on' : ''}>English</button>
          <button type="button" onClick={() => setLang('ta')} className={lang === 'ta' ? 'on' : ''}>தமிழ்</button>
        </div>
      </form>
    </div>
  )
}
