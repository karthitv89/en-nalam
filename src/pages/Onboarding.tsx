import { useState } from 'react'
import type { Ctx } from '../App'
import { supabase } from '../lib/supabase'
import { plan } from '../lib/calc'
import { useT, useLang } from '../lib/i18n'
import { today } from '../lib/date'

export default function Onboarding({ ctx }: { ctx: Ctx }) {
  const t = useT()
  const lang = useLang()
  const p = ctx.profile
  const [step, setStep] = useState(0)
  const [f, setF] = useState({
    display_name: p.display_name || '',
    sex: p.sex ?? 'female',
    birth_year: p.birth_year ?? 1992,
    height_cm: p.height_cm ?? 160,
    weight: p.start_weight_kg ?? 65,
    goal: p.goal_weight_kg ?? 58,
    activity: p.activity || 'light',
    weekly: p.weekly_goal_kg ?? -0.25,
  })
  const set = (k: string, v: unknown) => setF((o) => ({ ...o, [k]: v }))
  const age = new Date().getFullYear() - Number(f.birth_year)
  const result = plan(f.sex, +f.weight, +f.height_cm, age, f.activity, +f.weekly)
  const ta = lang === 'ta'

  async function finish() {
    await supabase.from('nalam_profiles').update({
      display_name: f.display_name, sex: f.sex, birth_year: +f.birth_year, height_cm: +f.height_cm,
      start_weight_kg: +f.weight, goal_weight_kg: +f.goal, activity: f.activity, weekly_goal_kg: +f.weekly,
      calorie_goal: result.kcal, protein_g: result.protein, carbs_g: result.carbs, fat_g: result.fat,
      lang, onboarded: true,
    }).eq('id', p.id)
    await supabase.from('nalam_weight_logs').upsert({ user_id: p.id, log_date: today(), weight_kg: +f.weight })
    await ctx.reload()
  }

  const acts: [string, string, string][] = [
    ['sedentary', 'Mostly sitting', 'பெரும்பாலும் உட்கார்ந்து'],
    ['light', 'Light – housework, short walks', 'லேசானது – வீட்டு வேலை, சிறு நடை'],
    ['moderate', 'Moderate – exercise 3–5 days', 'மிதமானது – வாரம் 3–5 நாள் பயிற்சி'],
    ['active', 'Very active – daily workouts', 'அதிகம் – தினமும் பயிற்சி'],
  ]
  const paces: [number, string, string][] = [
    [-0.5, 'Lose 0.5 kg / week', 'வாரம் 0.5 கி.கி குறை'],
    [-0.25, 'Lose 0.25 kg / week (gentle)', 'வாரம் 0.25 கி.கி குறை (மென்மையாக)'],
    [0, 'Stay at my weight', 'இதே எடையில் இரு'],
    [0.25, 'Gain 0.25 kg / week', 'வாரம் 0.25 கி.கி கூட்டு'],
  ]

  return (
    <div className="onboard">
      <div className="dots">{[0, 1, 2, 3].map((i) => <span key={i} className={i <= step ? 'on' : ''} />)}</div>
      {step === 0 && (
        <section>
          <h2>{ta ? 'வணக்கம்! 🌿' : 'Vanakkam! 🌿'}</h2>
          <p className="muted">{ta ? 'உங்களுக்கான இலக்கை அமைப்போம்.' : "Let's set a goal that fits you."}</p>
          <label>{t('Your name')}<input value={f.display_name} onChange={(e) => set('display_name', e.target.value)} /></label>
          <div className="seg">
            <button className={f.sex === 'female' ? 'on' : ''} onClick={() => set('sex', 'female')}>{t('Female')}</button>
            <button className={f.sex === 'male' ? 'on' : ''} onClick={() => set('sex', 'male')}>{t('Male')}</button>
          </div>
          <label>{t('Birth year')}<input type="number" inputMode="numeric" value={f.birth_year} onChange={(e) => set('birth_year', e.target.value)} /></label>
        </section>
      )}
      {step === 1 && (
        <section>
          <h2>{ta ? 'உங்கள் உடல்' : 'About your body'}</h2>
          <label>{t('Height (cm)')}<input type="number" inputMode="decimal" value={f.height_cm} onChange={(e) => set('height_cm', e.target.value)} /></label>
          <label>{t('Weight (kg)')}<input type="number" inputMode="decimal" value={f.weight} onChange={(e) => set('weight', e.target.value)} /></label>
          <label>{t('Goal weight (kg)')}<input type="number" inputMode="decimal" value={f.goal} onChange={(e) => set('goal', e.target.value)} /></label>
        </section>
      )}
      {step === 2 && (
        <section>
          <h2>{t('How active are you?')}</h2>
          <div className="choices">
            {acts.map(([k, en, tl]) => <button key={k} className={'choice' + (f.activity === k ? ' on' : '')} onClick={() => set('activity', k)}>{ta ? tl : en}</button>)}
          </div>
          <h3>{ta ? 'வேகம்' : 'Pace'}</h3>
          <div className="choices">
            {paces.map(([k, en, tl]) => <button key={k} className={'choice' + (+f.weekly === k ? ' on' : '')} onClick={() => set('weekly', k)}>{ta ? tl : en}</button>)}
          </div>
        </section>
      )}
      {step === 3 && (
        <section className="center">
          <h2>{ta ? 'உங்கள் தினசரி இலக்கு' : 'Your daily goal'}</h2>
          <div className="goal-num">{result.kcal}<small> kcal</small></div>
          <div className="macro-chips">
            <span className="chip p">{t('Protein')} {result.protein} g</span>
            <span className="chip c">{t('Carbs')} {result.carbs} g</span>
            <span className="chip f">{t('Fat')} {result.fat} g</span>
          </div>
          <p className="muted small">
            {ta
              ? `உங்கள் உடல் தினமும் சுமார் ${result.tdee} கலோரி எரிக்கிறது. இதை எப்போது வேண்டுமானாலும் மாற்றலாம்.`
              : `Your body burns about ${result.tdee} kcal a day. You can change this anytime in Me → Daily goals.`}
          </p>
        </section>
      )}
      <div className="row gap">
        {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>{t('Back')}</button>}
        {step < 3 ? <button className="btn primary grow" onClick={() => setStep(step + 1)}>{t('Next')}</button>
          : <button className="btn primary grow" onClick={finish}>{t('Start')}</button>}
      </div>
    </div>
  )
}
