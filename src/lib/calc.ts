export type Profile = {
  id: string
  display_name: string
  sex: 'female' | 'male' | null
  birth_year: number | null
  height_cm: number | null
  start_weight_kg: number | null
  goal_weight_kg: number | null
  activity: string
  weekly_goal_kg: number
  calorie_goal: number
  protein_g: number
  carbs_g: number
  fat_g: number
  water_goal: number
  lang: 'en' | 'ta'
  onboarded: boolean
  share_level: 'activity' | 'plan'
}

export const ACTIVITY: Record<string, number> = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725,
}

// Mifflin–St Jeor BMR
export function bmr(sex: string, weight: number, height: number, age: number) {
  return 10 * weight + 6.25 * height - 5 * age + (sex === 'male' ? 5 : -161)
}

export function plan(sex: string, weight: number, height: number, age: number, activity: string, weeklyKg: number) {
  const tdee = bmr(sex, weight, height, age) * (ACTIVITY[activity] ?? 1.375)
  // 1 kg body fat ≈ 7700 kcal
  let kcal = Math.round((tdee + (weeklyKg * 7700) / 7) / 10) * 10
  const floor = sex === 'male' ? 1500 : 1200 // never go below safe minimum
  kcal = Math.max(kcal, floor)
  // Protein ~1.6 g/kg (capped), fat 27%, rest carbs
  const protein = Math.min(Math.round(weight * 1.6), Math.round((kcal * 0.35) / 4))
  const fat = Math.round((kcal * 0.27) / 9)
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  return { tdee: Math.round(tdee), kcal, protein, fat, carbs }
}

// Exercise: MET table, kcal = MET * kg * hours
export const EXERCISES: [string, string, string, number][] = [
  ['walk', 'Walking (normal pace)', 'நடைப்பயிற்சி', 3.5],
  ['brisk', 'Brisk walking', 'வேக நடை', 4.3],
  ['run', 'Running / jogging', 'ஓட்டம்', 8],
  ['cycle', 'Cycling', 'சைக்கிள்', 6.8],
  ['yoga', 'Yoga', 'யோகா', 2.5],
  ['surya', 'Surya namaskar', 'சூரிய நமஸ்காரம்', 5],
  ['gym', 'Weight training', 'உடற்பயிற்சி (எடை)', 5],
  ['hiit', 'HIIT / aerobics', 'ஏரோபிக்ஸ்', 7.3],
  ['zumba', 'Zumba / dance', 'நடனம் / ஜும்பா', 6.5],
  ['swim', 'Swimming', 'நீச்சல்', 6],
  ['skip', 'Skipping rope', 'ஸ்கிப்பிங்', 11],
  ['badminton', 'Badminton', 'பேட்மிண்டன்', 5.5],
  ['house', 'Housework / cleaning', 'வீட்டு வேலை', 3.3],
  ['stairs', 'Climbing stairs', 'படி ஏறுதல்', 8],
]
export const exerciseKcal = (met: number, kg: number, minutes: number) => Math.round(met * kg * (minutes / 60))
