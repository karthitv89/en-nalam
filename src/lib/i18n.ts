import { createContext, useContext } from 'react'

const ta: Record<string, string> = {
  'Breakfast': 'காலை உணவு', 'Lunch': 'மதிய உணவு', 'Dinner': 'இரவு உணவு', 'Snacks': 'சிற்றுண்டி',
  'Today': 'இன்று', 'Journey': 'பயணம்', 'Circle': 'வட்டம்', 'Me': 'நான்',
  'Add food': 'உணவு சேர்', 'Reminders': 'நினைவூட்டல்கள்', 'Exercise': 'உடற்பயிற்சி', 'Water': 'தண்ணீர்', 'Goal': 'இலக்கு', 'Food': 'உணவு',
  'Remaining': 'மீதம்', 'Over': 'அதிகம்', 'kcal left': 'கலோரி மீதம்', 'kcal over': 'கலோரி அதிகம்',
  'Protein': 'புரதம்', 'Carbs': 'மாவுச்சத்து', 'Fat': 'கொழுப்பு', 'Fibre': 'நார்ச்சத்து',
  'Search foods': 'உணவைத் தேடுங்கள்', 'Search': 'தேடு', 'Packet scan': 'பாக்கெட் ஸ்கேன்', 'Just the number': 'எண் மட்டும்', 'My recipe': 'என் சமையல்',
  'My foods': 'என் உணவுகள்', 'Recent': 'சமீபத்தியவை', 'Browse': 'வகைகள்', 'Add': 'சேர்', 'Save': 'சேமி', 'Cancel': 'ரத்து',
  'Delete': 'நீக்கு', 'Servings': 'அளவு', 'Serving size': 'பரிமாறும் அளவு', 'Weight': 'எடை', 'Log weight': 'எடையைப் பதிவு செய்',
  'Sign in': 'உள்நுழை', 'Create account': 'கணக்கு உருவாக்கு', 'Email': 'மின்னஞ்சல்', 'Password': 'கடவுச்சொல்',
  'Your name': 'உங்கள் பெயர்', 'Next': 'அடுத்து', 'Back': 'பின்', 'Start': 'தொடங்கு', 'Sign out': 'வெளியேறு',
  'Language': 'மொழி', 'Daily goals': 'தினசரி இலக்குகள்', 'About Nalam': 'நலம் பற்றி', 'Streak': 'தொடர் நாட்கள்',
  'days': 'நாட்கள்', 'Calories': 'கலோரிகள்', 'Last 7 days': 'கடந்த 7 நாட்கள்', 'Last 30 days': 'கடந்த 30 நாட்கள்',
  'Average': 'சராசரி', 'Female': 'பெண்', 'Male': 'ஆண்', 'Height (cm)': 'உயரம் (செ.மீ)', 'Weight (kg)': 'எடை (கி.கி)',
  'Goal weight (kg)': 'இலக்கு எடை (கி.கி)', 'Birth year': 'பிறந்த ஆண்டு', 'How active are you?': 'நீங்கள் எவ்வளவு சுறுசுறுப்பு?',
  'Minutes': 'நிமிடங்கள்', 'Name': 'பெயர்', 'Create food': 'புதிய உணவு', 'Coming soon': 'விரைவில் வருகிறது',
  'Photo': 'புகைப்படம்', 'Glasses': 'குவளைகள்', 'Steps': 'அடிகள்', 'Install app': 'செயலியை நிறுவு',
}

export type Lang = 'en' | 'ta'
export const LangCtx = createContext<Lang>('en')
export function useT() {
  const lang = useContext(LangCtx)
  return (s: string) => (lang === 'ta' ? ta[s] ?? s : s)
}
export const useLang = () => useContext(LangCtx)
