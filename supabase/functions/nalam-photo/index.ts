// Nalam photo calories: sends a meal photo to Google Gemini and returns the dishes it sees
// with portion and calorie estimates. The Gemini key is a Supabase secret (GEMINI_API_KEY).
import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const DAILY_LIMIT = 25
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const PROMPT = `You are a nutritionist who knows Indian home cooking very well, especially Tamil Nadu / South Indian food,
plus North Indian, Indo-Chinese, pasta, noodles, restaurant food, fruits and nuts.
Look at the meal photo. List every separate food or drink you can see.
For each item give:
- name: the common Indian English name (e.g. "Idli", "Sambar", "Chicken biryani", "Coconut chutney", "Pepper chicken").
- tamil: the Tamil name if it is a common dish, else "".
- portion: a household description of the visible amount (e.g. "3 idli", "1 cup", "1 plate", "10 almonds").
- grams: estimated weight in grams of the visible amount.
- kcal, protein_g, carbs_g, fat_g: estimates for the visible amount, assuming typical Tamil home cooking oil unless it looks fried or restaurant-rich.
- confidence: 0 to 1.
Use plate, banana leaf, steel tumbler and katori sizes to judge portions. Do not invent hidden items.
If the photo is not food, return an empty items list and a short note.`

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' }, tamil: { type: 'STRING' }, portion: { type: 'STRING' },
          grams: { type: 'NUMBER' }, kcal: { type: 'NUMBER' }, protein_g: { type: 'NUMBER' },
          carbs_g: { type: 'NUMBER' }, fat_g: { type: 'NUMBER' }, confidence: { type: 'NUMBER' },
        },
        required: ['name', 'portion', 'grams', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'confidence'],
      },
    },
    note: { type: 'STRING' },
  },
  required: ['items'],
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  const key = Deno.env.get('GEMINI_API_KEY')
  if (!key) return json({ error: 'not_configured', message: 'Photo calories are not set up yet (missing GEMINI_API_KEY).' }, 503)

  const auth = req.headers.get('Authorization') ?? ''
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  })
  const { data: u } = await sb.auth.getUser()
  if (!u?.user) return json({ error: 'unauthorized' }, 401)

  const today = new Date().toISOString().slice(0, 10)
  const { count } = await sb.from('nalam_photo_usage').select('id', { count: 'exact', head: true })
    .eq('user_id', u.user.id).eq('used_on', today)
  if ((count ?? 0) >= DAILY_LIMIT) return json({ error: 'limit', message: `Daily limit of ${DAILY_LIMIT} photos reached. Try again tomorrow.` }, 429)

  let body: { image?: string; mime?: string; hint?: string }
  try { body = await req.json() } catch { return json({ error: 'bad_json' }, 400) }
  const image = body.image ?? ''
  if (!image || image.length > 2_500_000) return json({ error: 'bad_image', message: 'Image missing or too large.' }, 400)
  const mime = ['image/jpeg', 'image/png', 'image/webp'].includes(body.mime ?? '') ? body.mime! : 'image/jpeg'
  const hint = (body.hint ?? '').slice(0, 200)

  const payload = {
    contents: [{
      role: 'user',
      parts: [
        { text: PROMPT + (hint ? `\nThe user adds: "${hint}"` : '') },
        { inline_data: { mime_type: mime, data: image } },
      ],
    }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.2 },
  }

  const models = [Deno.env.get('GEMINI_MODEL'), 'gemini-flash-latest', 'gemini-2.5-flash'].filter(Boolean) as string[]
  let lastErr = ''
  for (const model of models) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(payload),
    })
    if (r.status === 404 || r.status === 400 && (await r.clone().text()).includes('not found')) { lastErr = `model ${model} not available`; continue }
    if (r.status === 429) return json({ error: 'busy', message: 'The free photo service is busy. Please try again in a minute.' }, 429)
    if (!r.ok) { lastErr = `gemini ${r.status}: ${(await r.text()).slice(0, 300)}`; continue }
    const out = await r.json()
    const text = out?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? ''
    let parsed: { items?: unknown[]; note?: string }
    try { parsed = JSON.parse(text) } catch { lastErr = 'unreadable answer'; continue }
    await sb.from('nalam_photo_usage').insert({ used_on: today })
    return json({ items: parsed.items ?? [], note: parsed.note ?? '', model, left: DAILY_LIMIT - (count ?? 0) - 1 })
  }
  console.error(lastErr)
  return json({ error: 'failed', message: 'Could not read the photo right now.', detail: lastErr }, 502)
})
