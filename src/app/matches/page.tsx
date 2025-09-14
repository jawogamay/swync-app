'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Heart, ArrowLeft, MessageCircle, MapPin, Briefcase, Users, Sparkles, User } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { getUserMatches } from '@/lib/actions'

interface Match {
  match_id: string
  matched_user_id: string
  matched_user_name: string
  matched_user_image: string | null
  matched_user_headline: string | null
  created_at: string
  last_message_content: string | null
  last_message_time: string | null
}

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    loadMatches()
  }, [])

  const loadMatches = async () => {
    try {
      const matchData = await getUserMatches()
      setMatches(matchData)
    } catch (error) {
      console.error('Error loading matches:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatMatchTime = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { addSuffix: true })
  }

  const getLastActivity = (match: Match) => {
    if (match.last_message_time) {
      return formatDistanceToNow(new Date(match.last_message_time), { addSuffix: true })
    }
    return formatMatchTime(match.created_at)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="container mx-auto px-4 py-8">
          {/* Header Skeleton */}
          <div className="flex items-center justify-between mb-8">
            <div className="h-8 bg-gray-200 rounded w-32 animate-pulse"></div>
            <div className="h-10 bg-gray-200 rounded w-24 animate-pulse"></div>
          </div>

          {/* Matches Grid Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg p-6 shadow-lg animate-pulse">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-gray-200 rounded-full"></div>
                  <div className="space-y-2 flex-1">
                    <div className="h-5 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
                <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-10 bg-gray-200 rounded w-full"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/swipe">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Your Matches</h1>
                <p className="text-sm text-gray-500">
                  {matches.length} {matches.length === 1 ? 'connection' : 'connections'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Heart className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Swync
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {matches.length === 0 ? (
          <div className="text-center max-w-md mx-auto mt-16">
            <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              No matches yet
            </h3>
            <p className="text-gray-600 mb-6">
              Start swiping to find professionals you'd like to connect with. 
              When you both swipe right, you'll appear here!
            </p>
            <Link href="/swipe">
              <Button className="bg-gradient-to-r from-blue-600 to-purple-600">
                <Sparkles className="w-4 h-4 mr-2" />
                Start Swiping
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* New Matches Section */}
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Sparkles className="w-5 h-5 mr-2 text-yellow-500" />
                Recent Matches
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {matches
                  .filter(match => !match.last_message_content) // No messages sent yet
                  .slice(0, 6)
                  .map((match) => (
                    <Card key={match.match_id} className="group hover:shadow-xl transition-all duration-300 border-0 bg-white">
                      <CardContent className="p-6">
                        <div className="text-center">
                          <div className="relative mb-4">
                            <Avatar className="w-20 h-20 mx-auto ring-4 ring-pink-100 group-hover:ring-pink-200 transition-all">
                              <AvatarImage 
                                src={match.matched_user_image || ''} 
                                alt={match.matched_user_name} 
                              />
                              <AvatarFallback className="text-xl bg-gradient-to-br from-blue-100 to-purple-100">
                                {match.matched_user_name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                              <Heart className="w-3 h-3 text-white fill-current" />
                            </div>
                          </div>

                          <h3 className="font-semibold text-lg text-gray-900 mb-1">
                            {match.matched_user_name}
                          </h3>
                          
                          {match.matched_user_headline && (
                            <p className="text-blue-600 text-sm mb-3 line-clamp-2">
                              {match.matched_user_headline}
                            </p>
                          )}

                          <p className="text-xs text-gray-500 mb-4">
                            Matched {formatMatchTime(match.created_at)}
                          </p>

                          <Link href={`/chat/${match.match_id}`}>
                            <Button className="w-full bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white group-hover:scale-105 transition-transform">
                              <MessageCircle className="w-4 h-4 mr-2" />
                              Say Hello
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </div>

            {/* All Conversations Section */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <MessageCircle className="w-5 h-5 mr-2 text-blue-500" />
                All Conversations
              </h2>
              
              <div className="space-y-4">
                {matches
                  .sort((a, b) => {
                    // Sort by last message time, then by match time
                    const aTime = a.last_message_time || a.created_at
                    const bTime = b.last_message_time || b.created_at
                    return new Date(bTime).getTime() - new Date(aTime).getTime()
                  })
                  .map((match) => (
                    <Card key={match.match_id} className="hover:shadow-lg transition-all duration-200 border-0 bg-white">
                      <CardContent className="p-0">
                        <Link href={`/chat/${match.match_id}`} className="block p-6 hover:bg-gray-50 transition-colors">
                          <div className="flex items-center space-x-4">
                            <div className="relative">
                              <Avatar className="w-16 h-16">
                                <AvatarImage 
                                  src={match.matched_user_image || ''} 
                                  alt={match.matched_user_name} 
                                />
                                <AvatarFallback className="text-lg bg-gradient-to-br from-blue-100 to-purple-100">
                                  {match.matched_user_name.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              {!match.last_message_content && (
                                <div className="absolute -top-1 -right-1 w-4 h-4 bg-pink-500 rounded-full"></div>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1">
                                <h3 className="font-semibold text-lg text-gray-900 truncate">
                                  {match.matched_user_name}
                                </h3>
                                <span className="text-xs text-gray-500 ml-2">
                                  {getLastActivity(match)}
                                </span>
                              </div>

                              {match.matched_user_headline && (
                                <p className="text-blue-600 text-sm mb-2 line-clamp-1">
                                  {match.matched_user_headline}
                                </p>
                              )}

                              <div className="flex items-center justify-between">
                                <p className="text-gray-600 text-sm line-clamp-1">
                                  {match.last_message_content 
                                    ? match.last_message_content
                                    : "You matched! Say hello 👋"
                                  }
                                </p>
                                
                                {!match.last_message_content && (
                                  <Badge variant="secondary" className="ml-2 bg-pink-100 text-pink-700">
                                    New Match
                                  </Badge>
                                )}
                              </div>
                            </div>

                            <div className="flex-shrink-0">
                              <MessageCircle className="w-5 h-5 text-gray-400 group-hover:text-blue-500 transition-colors" />
                            </div>
                          </div>
                        </Link>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            </div>

            {/* CTA to keep swiping */}
            <div className="text-center mt-12 p-8 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl">
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Looking for more connections?
              </h3>
              <p className="text-gray-600 mb-4">
                Keep swiping to find more professionals in your network
              </p>
              <Link href="/swipe">
                <Button className="bg-gradient-to-r from-blue-600 to-purple-600">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Continue Swiping
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

