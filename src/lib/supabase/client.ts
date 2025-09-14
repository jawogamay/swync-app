import { createBrowserClient } from '@supabase/ssr'
import { Database } from '@/lib/supabase/database.types'

export function createClient() {
  // Environment variables needed:
  // NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
  // NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
  
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
