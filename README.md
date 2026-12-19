# Nalam

A calorie and fitness tracker made for Indian home food, from idli and sambar to biryani, pasta, noodles and nuts. Works in English (Tamil available too).

*Made with love for my wife, for every step of her effort.*

## Features (phase 1)
- Daily goal worked out from body details (Mifflin–St Jeor), with protein, carb and fat goals
- "Today's Plate": one calorie bar coloured by meal (Morning, Afternoon, Night, In-between), protein/carb/fat balance and a kind daily tip
- 7-day strip, "Same as yesterday" to copy a meal, movement and water
- Reminders: meal times with an in-app nudge, plus daily alerts via Google or Apple Calendar
- Food names shown in Tamil when the app language is Tamil
- About 270 hand-checked foods (including 40+ fruits and 60+ vegetables) with home portions (1 idli, 1 cup sambar, 10 almonds), plus 1,014 recipes from the Indian Nutrient Databank
- Barcode scanning for packaged foods (Open Food Facts)
- Quick add, your own foods and recipes, one-tap recent foods
- Weight tracking and 7/30-day calorie charts, plus a logging streak
- Installs on Android and iPhone as an app (PWA), works offline for browsing

- Photo calories: snap the plate and Google Gemini names each dish with a portion and calorie estimate. You can adjust it or swap in the Nalam list value. Capped at 25 photos per person per day.

- Circle: groups with WhatsApp invite links, a weekly board (movement, steps, water, days logged, on-plan days), group challenges with progress bars, and cheers. Food items are never shared, and each person chooses whether "on plan" days are visible.

## Setting up photo calories
1. Create a free API key at Google AI Studio (aistudio.google.com → Get API key).
2. In Supabase, open Edge Functions → Secrets (Project Settings → Edge Functions) and add `GEMINI_API_KEY` with that key.
3. Optional: add `GEMINI_MODEL` to choose a model. The default is `gemini-flash-latest`, with `gemini-2.5-flash` as a fallback.

The function code is in `supabase/functions/nalam-photo/`.

## Tech
React + Vite + TypeScript PWA, Supabase (auth + Postgres with row-level security), hosted on GitHub Pages.

```bash
npm install
npm run dev
```

## Food data sources
- ICMR-NIN *Indian Food Composition Tables 2017* (values used for the hand-checked list)
- *Indian Nutrient Databank (INDB)*, Anuvaad / Lindsay Jaacks et al. (`src/data/indb.json`, built with `scripts/indb2json.py`)
- USDA FoodData Central
- Open Food Facts (barcode lookups, ODbL)

Values are estimates. Home cooking varies. This app is not medical advice.
