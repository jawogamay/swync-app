'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Heart, X, MapPin, Briefcase, User, Menu, MessageCircle, Users, RefreshCw } from 'lucide-react'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { createSwipe } from '@/lib/actions'
import { toast } from 'sonner'
import type { User as UserType } from '@/lib/supabase/database.types'
import Link from 'next/link'

interface SwipeableUser extends UserType {
  // Add any additional computed fields here
}

const SWIPE_THRESHOLD = 100

export default function SwipePage() {
  const [users, setUsers] = useState<SwipeableUser[]>([])
  const [currentUserIndex, setCurrentUserIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [swiping, setSwiping] = useState(false)
  const [currentUser, setCurrentUser] = useState<UserType | null>(null)
  const router = useRouter()

  // Motion values for swipe animation
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-25, 25])
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0, 1, 1, 1, 0])

  useEffect(() => {
    loadUsers()
    loadCurrentUser()
  }, [])

  const loadCurrentUser = async () => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/auth/login')
        return
      }

      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()

      if (!profile) {
        router.push('/onboarding')
        return
      }

      setCurrentUser(profile)
    } catch (error) {
      console.error('Error loading current user:', error)
    }
  }

  const loadUsers = async () => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/auth/login')
        return
      }

      // Get potential matches using the RPC function
      const { data: potentialMatches, error } = await supabase
        .rpc('get_potential_matches', { user_id: user.id })

      if (error) {
        console.error('Error loading users:', error)
        toast.error('Failed to load potential matches')
        return
      }

      setUsers(potentialMatches || [])
      setCurrentUserIndex(0)
    } catch (error) {
      console.error('Error loading users:', error)
      toast.error('Something went wrong loading profiles')
    } finally {
      setLoading(false)
    }
  }

  const handleSwipe = async (direction: 'left' | 'right') => {
    const currentSwipeUser = users[currentUserIndex]
    if (!currentSwipeUser || swiping) return

    setSwiping(true)

    try {
      await createSwipe(currentSwipeUser.id, direction)
      
      if (direction === 'right') {
        toast.success('Profile liked! 💫')
        
        // Check if it's a match (simplified - in real app, this would be handled by the trigger)
        // You could add match checking logic here or rely on real-time subscriptions
      } else {
        toast.success('Profile passed')
      }

      // Move to next user
      if (currentUserIndex >= users.length - 1) {
        // No more users, reload
        await loadUsers()
      } else {
        setCurrentUserIndex(currentUserIndex + 1)
      }
    } catch (error) {
      console.error('Error creating swipe:', error)
      toast.error('Failed to record swipe')
    } finally {
      setSwiping(false)
    }
  }

  const handleDragEnd = (_: any, info: PanInfo) => {
    const { offset } = info
    if (Math.abs(offset.x) > SWIPE_THRESHOLD) {
      handleSwipe(offset.x > 0 ? 'right' : 'left')
    } else {
      // Snap back to center
      x.set(0)
      y.set(0)
    }
  }

  const handlePass = () => handleSwipe('left')
  const handleLike = () => handleSwipe('right')

  const signOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading potential matches...</p>
        </div>
      </div>
    )
  }

  const currentSwipeUser = users[currentUserIndex]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      {/* Header */}
      <header className="flex items-center justify-between p-4 bg-white/80 backdrop-blur-sm border-b">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="sm">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80">
            <div className="flex flex-col h-full">
              <div className="flex items-center space-x-3 mb-6">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={currentUser?.profile_image_url || ''} />
                  <AvatarFallback>
                    {currentUser?.full_name?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold">{currentUser?.full_name}</h3>
                  <p className="text-sm text-gray-500">{currentUser?.headline}</p>
                </div>
              </div>

              <nav className="space-y-2 flex-1">
                <Link href="/matches" className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-100 transition-colors">
                  <Heart className="h-5 w-5 text-pink-500" />
                  <span>My Matches</span>
                </Link>
                <Link href="/profile" className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-100 transition-colors">
                  <User className="h-5 w-5 text-blue-500" />
                  <span>Edit Profile</span>
                </Link>
              </nav>

              <div className="pt-4 border-t">
                <Button 
                  onClick={signOut}
                  variant="ghost" 
                  className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <Heart className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Swync
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <Link href="/matches">
            <Button variant="ghost" size="sm">
              <MessageCircle className="h-5 w-5" />
            </Button>
          </Link>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={loadUsers}
            disabled={loading}
          >
            <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center p-4">
        {currentSwipeUser ? (
          <div className="relative w-full max-w-sm mx-auto">
            {/* Current Card */}
            <motion.div
              className="relative"
              style={{ x, y, rotate, opacity }}
              drag
              dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
              dragElastic={1}
              onDragEnd={handleDragEnd}
              whileDrag={{ scale: 1.02 }}
            >
              <Card className="w-full h-[600px] shadow-2xl border-0 overflow-hidden bg-white">
                <div className="relative h-2/3">
                  {currentSwipeUser.profile_image_url ? (
                    <img
                      src={currentSwipeUser.profile_image_url}
                      alt={currentSwipeUser.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                      <User className="w-20 h-20 text-gray-400" />
                    </div>
                  )}
                  
                  {/* Overlay for swipe indicators */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <motion.div 
                      className="absolute inset-0 bg-green-500/20 flex items-center justify-center"
                      initial={{ opacity: 0 }}
                      style={{ opacity: useTransform(x, [0, 100], [0, 1]) }}
                    >
                      <div className="bg-green-500 text-white px-4 py-2 rounded-full font-bold text-lg">
                        LIKE
                      </div>
                    </motion.div>
                    
                    <motion.div 
                      className="absolute inset-0 bg-red-500/20 flex items-center justify-center"
                      initial={{ opacity: 0 }}
                      style={{ opacity: useTransform(x, [-100, 0], [1, 0]) }}
                    >
                      <div className="bg-red-500 text-white px-4 py-2 rounded-full font-bold text-lg">
                        PASS
                      </div>
                    </motion.div>
                  </div>
                </div>
                
                <CardContent className="p-6 h-1/3 overflow-y-auto">
                  <div className="space-y-3">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        {currentSwipeUser.full_name}
                      </h2>
                      {currentSwipeUser.headline && (
                        <p className="text-blue-600 font-medium">
                          {currentSwipeUser.headline}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      {currentSwipeUser.location && (
                        <div className="flex items-center space-x-1">
                          <MapPin className="h-4 w-4" />
                          <span>{currentSwipeUser.location}</span>
                        </div>
                      )}
                      {currentSwipeUser.industry && (
                        <div className="flex items-center space-x-1">
                          <Briefcase className="h-4 w-4" />
                          <span>{currentSwipeUser.industry}</span>
                        </div>
                      )}
                    </div>

                    {currentSwipeUser.bio && (
                      <p className="text-gray-700 text-sm leading-relaxed">
                        {currentSwipeUser.bio}
                      </p>
                    )}

                    {currentSwipeUser.skills && currentSwipeUser.skills.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-700">Skills</p>
                        <div className="flex flex-wrap gap-1">
                          {currentSwipeUser.skills.slice(0, 6).map((skill) => (
                            <Badge key={skill} variant="secondary" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                          {currentSwipeUser.skills.length > 6 && (
                            <Badge variant="outline" className="text-xs">
                              +{currentSwipeUser.skills.length - 6} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Next card preview */}
            {users[currentUserIndex + 1] && (
              <div className="absolute inset-0 -z-10 scale-95 opacity-50">
                <Card className="w-full h-[600px] shadow-xl border-0 overflow-hidden bg-white">
                  <div className="relative h-2/3">
                    {users[currentUserIndex + 1].profile_image_url ? (
                      <img
                        src={users[currentUserIndex + 1].profile_image_url}
                        alt={users[currentUserIndex + 1].full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                        <User className="w-16 h-16 text-gray-400" />
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center max-w-sm mx-auto">
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              No more profiles
            </h3>
            <p className="text-gray-600 mb-6">
              You've seen all available profiles for now. Check back later for more potential connections!
            </p>
            <Button onClick={loadUsers} className="bg-gradient-to-r from-blue-600 to-purple-600">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      {currentSwipeUser && (
        <div className="flex items-center justify-center space-x-8 pb-8">
          <Button
            size="lg"
            variant="outline"
            className="w-16 h-16 rounded-full border-red-200 hover:border-red-300 hover:bg-red-50"
            onClick={handlePass}
            disabled={swiping}
          >
            <X className="w-8 h-8 text-red-500" />
          </Button>
          
          <Button
            size="lg"
            className="w-20 h-20 rounded-full bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600"
            onClick={handleLike}
            disabled={swiping}
          >
            <Heart className="w-10 h-10 text-white fill-current" />
          </Button>
        </div>
      )}
    </div>
  )
}

