'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import type { UserInsert, SwipeInsert } from '@/lib/supabase/database.types'

export async function signOut() {
  const supabase = createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function updateProfile(formData: FormData) {
  const supabase = createClient()
  const user = await getUser()
  
  if (!user) {
    throw new Error('User not authenticated')
  }

  const profileData: Partial<UserInsert> = {
    full_name: formData.get('full_name') as string,
    headline: formData.get('headline') as string,
    bio: formData.get('bio') as string,
    industry: formData.get('industry') as string,
    location: formData.get('location') as string,
    skills: formData.get('skills')?.toString().split(',').map(s => s.trim()) || [],
  }

  const { error } = await supabase
    .from('users')
    .upsert({
      id: user.id,
      ...profileData,
    })

  if (error) {
    console.error('Error updating profile:', error)
    throw new Error('Failed to update profile')
  }

  revalidatePath('/profile')
}

export async function createSwipe(swipedUserId: string, direction: 'left' | 'right') {
  const supabase = createClient()
  const user = await getUser()
  
  if (!user) {
    throw new Error('User not authenticated')
  }

  const swipeData: SwipeInsert = {
    swiper_id: user.id,
    swiped_id: swipedUserId,
    direction,
  }

  const { error } = await supabase
    .from('swipes')
    .insert(swipeData)

  if (error) {
    console.error('Error creating swipe:', error)
    throw new Error('Failed to create swipe')
  }

  revalidatePath('/swipe')
}

export async function sendMessage(matchId: string, content: string) {
  const supabase = createClient()
  const user = await getUser()
  
  if (!user) {
    throw new Error('User not authenticated')
  }

  const { error } = await supabase
    .from('messages')
    .insert({
      match_id: matchId,
      sender_id: user.id,
      content,
    })

  if (error) {
    console.error('Error sending message:', error)
    throw new Error('Failed to send message')
  }

  revalidatePath(`/chat/${matchId}`)
}

export async function getPotentialMatches() {
  const supabase = createClient()
  const user = await getUser()
  
  if (!user) {
    throw new Error('User not authenticated')
  }

  const { data, error } = await supabase
    .rpc('get_potential_matches', { user_id: user.id })

  if (error) {
    console.error('Error getting potential matches:', error)
    return []
  }

  return data || []
}

export async function getUserMatches() {
  const supabase = createClient()
  const user = await getUser()
  
  if (!user) {
    throw new Error('User not authenticated')
  }

  const { data, error } = await supabase
    .rpc('get_user_matches', { user_id: user.id })

  if (error) {
    console.error('Error getting user matches:', error)
    return []
  }

  return data || []
}

