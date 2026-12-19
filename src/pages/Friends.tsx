import type { Ctx } from '../App'
import { useT, useLang } from '../lib/i18n'
import { Icon } from '../components/Icon'

export default function Friends({ ctx }: { ctx: Ctx }) {
  void ctx
  const t = useT()
  const ta = useLang() === 'ta'
  const items = ta
    ? ['நண்பர்கள், குடும்பம், பள்ளிக் குழுக்களை அழைப்பு இணைப்பு மூலம் சேர்க்கலாம்', 'வாராந்திர சவால்கள்: அடிகள், நீர், உடற்பயிற்சி நிமிடங்கள்', 'குழு லீடர்போர்டு & உற்சாகம் தரும் பதக்கங்கள்', 'நீங்கள் விரும்புவதை மட்டும் பகிருங்கள் – உங்கள் உணவு நாட்குறிப்பு தனிப்பட்டது']
    : ['Invite friends, family or a school group with one link', 'Weekly challenges: steps, water, exercise minutes', 'Group leaderboards and cheer-on badges', 'Share only what you choose – your food diary stays private']
  return (
    <div className="page">
      <header className="top slim"><h2>{t('Friends')}</h2></header>
      <section className="card soon-card">
        <div className="soon-icon"><Icon name="people" size={36} /></div>
        <h3>{t('Coming soon')}</h3>
        <ul className="ticks">{items.map((s) => <li key={s}><Icon name="star" size={16} /> {s}</li>)}</ul>
      </section>
    </div>
  )
}
