# Nalam · நலம்

A calorie and fitness tracker made for Indian home food, from idli and sambar to biryani, pasta, noodles and nuts. English and Tamil.

*Made with love for my wife, for every step of her effort.*

## Features (phase 1)
- Daily goal worked out from body details (Mifflin–St Jeor), with protein, carb and fat goals
- Food diary with breakfast, lunch, dinner, snacks, exercise and water
- About 230 hand-checked foods with home portions (1 idli, 1 cup sambar, 10 almonds), plus 1,014 recipes from the Indian Nutrient Databank
- Barcode scanning for packaged foods (Open Food Facts)
- Quick add, your own foods and recipes, one-tap recent foods
- Weight tracking and 7/30-day calorie charts, plus a logging streak
- Installs on Android and iPhone as an app (PWA), works offline for browsing

## Coming next
- Photo calorie estimates (Google Gemini)
- Friends and groups: invite links, challenges, leaderboards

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
