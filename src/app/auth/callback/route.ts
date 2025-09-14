import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/swipe'

  if (code) {
    const supabase = createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      // Check if user has completed their profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .single()

      if (!profile) {
        return NextResponse.redirect(new URL('/onboarding', request.url))
      } else {
        return NextResponse.redirect(new URL(next, request.url))
      }
    }
  }

  // Return to login if something went wrong
  return NextResponse.redirect(new URL('/auth/login', request.url))
}

