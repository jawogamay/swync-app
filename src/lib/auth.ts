import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function getUser() {
  const supabase = createClient()
  
  try {
    const { data: { user } } = await supabase.auth.getUser()
    return user
  } catch (error) {
    console.error('Error getting user:', error)
    return null
  }
}

export async function getUserProfile(userId?: string) {
  const supabase = createClient()
  
  try {
    const currentUser = userId || (await getUser())?.id
    
    if (!currentUser) {
      return null
    }
    
    const { data: profile, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', currentUser)
      .single()
    
    if (error) {
      console.error('Error getting user profile:', error)
      return null
    }
    
    return profile
  } catch (error) {
    console.error('Error getting user profile:', error)
    return null
  }
}

export async function requireAuth() {
  const user = await getUser()
  
  if (!user) {
    redirect('/auth/login')
  }
  
  return user
}

export async function requireProfile() {
  const user = await requireAuth()
  const profile = await getUserProfile(user.id)
  
  if (!profile) {
    redirect('/onboarding')
  }
  
  return profile
}

