import { useState } from 'react'
import type { Ctx } from '../App'
import { supabase } from '../lib/supabase'
import { plan } from '../lib/calc'
import { useT, useLang } from '../lib/i18n'
import { Icon } from '../components/Icon'
import Reminders from '../components/Reminders'

export default function Me({ ctx }: { ctx: Ctx }) {
  const t = useT()
  const lang = useLang()
  const p = ctx.profile
  const [g, setG] = useState({ calorie_goal: p.calorie_goal, protein_g: p.protein_g, carbs_g: p.carbs_g, fat_g: p.fat_g, water_goal: p.water_goal })
  const [saved, setSaved] = useState(false)
  const s = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => { setSaved(false); setG({ ...g, [k]: +e.target.value }) }

  async function save() {
    await supabase.from('nalam_profiles').update(g).eq('id', p.id)
    await ctx.reload(); setSaved(true)
  }
  async function recalc() {
    const age = new Date().getFullYear() - (p.birth_year ?? 1990)
    const { data } = await supabase.from('nalam_weight_logs').select('weight_kg').order('log_date', { ascending: false }).limit(1).maybeSingle()
    const r = plan(p.sex ?? 'female', +(data?.weight_kg ?? p.start_weight_kg ?? 60), +(p.height_cm ?? 160), age, p.activity, +p.weekly_goal_kg)
    setG({ ...g, calorie_goal: r.kcal, protein_g: r.protein, carbs_g: r.carbs, fat_g: r.fat }); setSaved(false)
  }
  async function setLang(l: 'en' | 'ta') {
    localStorage.setItem('nalam-lang', l)
    await supabase.from('nalam_profiles').update({ lang: l }).eq('id', p.id)
    await ctx.reload()
  }
  async function setShare(v: 'activity' | 'plan') {
    await supabase.from('nalam_profiles').update({ share_level: v }).eq('id', p.id)
    await ctx.reload()
  }
  async function redo() {
    await supabase.from('nalam_profiles').update({ onboarded: false }).eq('id', p.id)
    await ctx.reload()
  }

  return (
    <div className="page">
      <header className="top slim"><h2>{p.display_name || t('Me')}</h2></header>

      <section className="card">
        <h3>{t('Daily goals')}</h3>
        <label>{t('Calories')} (kcal)<input type="number" value={g.calorie_goal} onChange={s('calorie_goal')} /></label>
        <div className="row gap">
          <label className="grow">{t('Protein')} g<input type="number" value={g.protein_g} onChange={s('protein_g')} /></label>
          <label className="grow">{t('Carbs')} g<input type="number" value={g.carbs_g} onChange={s('carbs_g')} /></label>
          <label className="grow">{t('Fat')} g<input type="number" value={g.fat_g} onChange={s('fat_g')} /></label>
        </div>
        <label>{t('Water')} ({t('Glasses')})<input type="number" value={g.water_goal} onChange={s('water_goal')} /></label>
        <div className="row gap">
          <button className="btn ghost" onClick={recalc}>{lang === 'ta' ? 'மீண்டும் கணக்கிடு' : 'Recalculate'}</button>
          <button className="btn primary grow" onClick={save}>{saved ? '✓' : t('Save')}</button>
        </div>
        <button className="link" onClick={redo}>{lang === 'ta' ? 'உடல் விவரங்களை மாற்று' : 'Update body details & pace'}</button>
      </section>

      <Reminders />

      <section className="card">
        <h3>{lang === 'ta' ? 'வட்டத்தில் பகிர்வு' : 'Sharing with your circles'}</h3>
        <p className="muted small">{lang === 'ta' ? 'நீங்கள் சாப்பிட்ட உணவுகள் ஒருபோதும் பகிரப்படாது.' : 'The foods you eat are never shared.'}</p>
        <div className="choices">
          <button className={'choice' + (p.share_level !== 'plan' ? ' on' : '')} onClick={() => setShare('activity')}>
            {lang === 'ta' ? 'நகர்வு, அடிகள், தண்ணீர், பதிவு நாட்கள் மட்டும்' : 'Activity only – movement, steps, water, days logged'}</button>
          <button className={'choice' + (p.share_level === 'plan' ? ' on' : '')} onClick={() => setShare('plan')}>
            {lang === 'ta' ? 'மேலும் "திட்டப்படி" நாட்களின் எண்ணிக்கை (கலோரிகள் இல்லை)' : 'Also how many days I stayed on plan (no calorie numbers)'}</button>
        </div>
      </section>

      <section className="card">
        <h3>{t('Language')}</h3>
        <div className="seg">
          <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>English</button>
          <button className={lang === 'ta' ? 'on' : ''} onClick={() => setLang('ta')}>தமிழ்</button>
        </div>
      </section>

      <section className="card">
        <h3>{t('Install app')}</h3>
        <p className="muted small">{lang === 'ta'
          ? 'Android (Chrome): மெனு ⋮ → "முகப்புத் திரையில் சேர்". iPhone (Safari): பகிர் □↑ → "Add to Home Screen".'
          : 'Android (Chrome): menu ⋮ → "Add to Home screen" / "Install app". iPhone (Safari): Share □↑ → "Add to Home Screen".'}</p>
      </section>

      <section className="card about">
        <h3>{t('About Nalam')}</h3>
        <p className="dedication"><Icon name="heart" size={16} /> {lang === 'ta' ? 'அன்புடன், என் மனைவிக்காக உருவாக்கப்பட்டது — அவளின் ஒவ்வொரு முயற்சிக்கும்.' : 'Made with love for my wife — for every step of her effort.'}</p>
        <p className="muted small">{lang === 'ta'
          ? 'கலோரி மதிப்புகள் தோராயமானவை. ஆதாரங்கள்: ICMR-NIN இந்திய உணவு அட்டவணை, இந்திய ஊட்டச்சத்து தரவுத்தளம் (INDB), USDA, Open Food Facts.'
          : 'Calorie values are estimates – home cooking varies with oil and coconut. Sources: ICMR-NIN Indian Food Composition Tables, Indian Nutrient Databank (INDB, Anuvaad), USDA FoodData Central, Open Food Facts. Not medical advice.'}</p>
      </section>

      <button className="btn ghost wide" onClick={() => supabase.auth.signOut()}>{t('Sign out')}</button>
    </div>
  )
}
