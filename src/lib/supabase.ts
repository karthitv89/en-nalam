import { createClient } from '@supabase/supabase-js'

// Publishable key: safe to ship in the browser. Row Level Security protects each user's data.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://yitucrklhwznzvxdwidc.supabase.co'
const key = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_-rrFJQUQAoTzA4Nf_4eh_w_bqGcz1aQ'

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'nalam-auth' },
})
