import { useState } from 'react'
import { useLang } from '../lib/i18n'
import { getReminders, setReminders, mealOf, type Reminders as R } from '../lib/meals'
import { today } from '../lib/date'
import { Icon } from './Icon'

const APP_URL = location.origin + location.pathname

// One daily repeating calendar event per meal, with an alert at that time
function ics(r: R, ta: boolean) {
  const d = today().replace(/-/g, '')
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const ev = (Object.keys(r) as (keyof R)[]).map((k) => {
    const [h, m] = r[k].split(':')
    const end = `${String((+h + (+m >= 45 ? 1 : 0)) % 24).padStart(2, '0')}${String((+m + 15) % 60).padStart(2, '0')}00`
    const name = ta ? mealOf(k).ta : mealOf(k).en
    return [
      'BEGIN:VEVENT', `UID:nalam-${k}-${d}@nalam`, `DTSTAMP:${stamp}`,
      `DTSTART:${d}T${h}${m}00`, `DTEND:${d}T${end}`, 'RRULE:FREQ=DAILY',
      `SUMMARY:🌿 Nalam – ${name}`, `DESCRIPTION:${ta ? 'உணவைப் பதிவு செய்யுங்கள்' : 'Log your food'}: ${APP_URL}`, `URL:${APP_URL}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:Nalam – ${name}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT',
    ].join('\r\n')
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nalam//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n')
}

function googleLink(k: keyof R, time: string, ta: boolean) {
  const d = today().replace(/-/g, '')
  const [h, m] = time.split(':')
  const startT = `${d}T${h}${m}00`
  const endT = `${d}T${h}${String(Math.min(59, +m + 15)).padStart(2, '0')}00`
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: `🌿 Nalam – ${ta ? mealOf(k).ta : mealOf(k).en}`,
    dates: `${startT}/${endT}`, recur: 'RRULE:FREQ=DAILY', details: `${ta ? 'உணவைப் பதிவு செய்யுங்கள்' : 'Log your food'}: ${APP_URL}`,
  })
  return 'https://calendar.google.com/calendar/render?' + q.toString()
}

export default function Reminders() {
  const ta = useLang() === 'ta'
  const [r, setR] = useState(getReminders())
  const set = (k: keyof R, v: string) => { const n = { ...r, [k]: v }; setR(n); setReminders(n) }

  function download() {
    const blob = new Blob([ics(r, ta)], { type: 'text/calendar' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = 'nalam-reminders.ics'; a.click()
  }

  return (
    <section className="card">
      <h3><Icon name="bell" size={18} /> {ta ? 'நினைவூட்டல்கள்' : 'Reminders'}</h3>
      <p className="muted small">{ta
        ? 'உணவு நேரங்களைத் தேர்ந்தெடுங்கள். அந்த நேரம் கடந்தும் பதிவு இல்லையென்றால் நலம் மெதுவாக நினைவூட்டும். போன் காலண்டரிலும் சேர்க்கலாம்.'
        : "Pick your meal times. Nalam gently nudges you when a meal is still empty after its time, and your phone's calendar can ring at these times too."}</p>
      <div className="rem-grid">
        {(Object.keys(r) as (keyof R)[]).map((k) => (
          <label key={k}>{ta ? mealOf(k).ta : mealOf(k).en}<input type="time" value={r[k]} onChange={(e) => set(k, e.target.value)} /></label>
        ))}
      </div>
      <p className="muted small"><b>{ta ? 'போனில் தினசரி அலாரம்:' : 'Daily alerts on your phone:'}</b></p>
      <button className="btn ghost wide" onClick={download}>{ta ? 'iPhone / ஆப்பிள் காலண்டர்' : 'iPhone / Apple Calendar'}</button>
      <div className="g-links">
        {(Object.keys(r) as (keyof R)[]).map((k) => (
          <a key={k} className="btn ghost" href={googleLink(k, r[k], ta)} target="_blank" rel="noreferrer">Google · {ta ? mealOf(k).ta : mealOf(k).en}</a>
        ))}
      </div>
      <p className="muted small">{ta ? 'Android: ஒவ்வொரு Google பொத்தானையும் தட்டி "சேமி" அழுத்துங்கள்.' : 'Android: tap each Google button and press Save.'}</p>
    </section>
  )
}
