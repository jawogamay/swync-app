'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { ArrowLeft, Upload, X, Plus, Save, User, AlertCircle, CheckCircle } from 'lucide-react'
import { toast } from 'sonner'
import { updateProfile } from '@/lib/actions'
import type { User as UserType } from '@/lib/supabase/database.types'

const industries = [
  'Technology', 'Healthcare', 'Finance', 'Education', 'Marketing',
  'Design', 'Sales', 'Consulting', 'Engineering', 'Product Management',
  'Data Science', 'Legal', 'Real Estate', 'Media', 'Non-profit', 'Other'
]

const skillSuggestions = [
  'JavaScript', 'Python', 'React', 'Node.js', 'TypeScript', 'AWS',
  'Project Management', 'UI/UX Design', 'Data Analysis', 'Marketing',
  'Sales', 'Leadership', 'Communication', 'Problem Solving',
  'Strategic Planning', 'Team Management', 'SQL', 'Machine Learning',
  'Digital Marketing', 'Content Creation', 'Business Development'
]

export default function ProfilePage() {
  const [user, setUser] = useState<UserType | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const router = useRouter()

  // Form state
  const [profileImage, setProfileImage] = useState<File | null>(null)
  const [profileImageUrl, setProfileImageUrl] = useState<string>('')
  const [fullName, setFullName] = useState('')
  const [headline, setHeadline] = useState('')
  const [bio, setBio] = useState('')
  const [industry, setIndustry] = useState('')
  const [location, setLocation] = useState('')
  const [skills, setSkills] = useState<string[]>([])
  const [customSkill, setCustomSkill] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      const supabase = createClient()
      const { data: { user: authUser } } = await supabase.auth.getUser()

      if (!authUser) {
        router.push('/auth/login')
        return
      }

      const { data: profile, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single()

      if (error || !profile) {
        router.push('/onboarding')
        return
      }

      setUser(profile)
      setFullName(profile.full_name)
      setHeadline(profile.headline || '')
      setBio(profile.bio || '')
      setIndustry(profile.industry || '')
      setLocation(profile.location || '')
      setSkills(profile.skills || [])
      setProfileImageUrl(profile.profile_image_url || '')
    } catch (error) {
      console.error('Error loading profile:', error)
      toast.error('Failed to load profile')
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setProfileImage(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setProfileImageUrl(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const addSkill = (skill: string) => {
    if (!skills.includes(skill) && skills.length < 10) {
      setSkills([...skills, skill])
    }
  }

  const removeSkill = (skill: string) => {
    setSkills(skills.filter(s => s !== skill))
  }

  const addCustomSkill = () => {
    if (customSkill.trim() && !skills.includes(customSkill.trim())) {
      addSkill(customSkill.trim())
      setCustomSkill('')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess(false)

    try {
      const supabase = createClient()
      let newProfileImageUrl = profileImageUrl

      // Upload new profile image if provided
      if (profileImage && user) {
        const fileExt = profileImage.name.split('.').pop()
        const fileName = `${user.id}-${Math.random()}.${fileExt}`
        
        const { data, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, profileImage)

        if (uploadError) {
          console.error('Image upload error:', uploadError)
          toast.error('Failed to upload image')
        } else {
          const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(data.path)
          newProfileImageUrl = publicUrl
        }
      }

      // Create form data for server action
      const formData = new FormData()
      formData.append('full_name', fullName)
      formData.append('headline', headline)
      formData.append('bio', bio)
      formData.append('industry', industry)
      formData.append('location', location)
      formData.append('skills', skills.join(','))
      
      await updateProfile(formData)

      // Update profile image separately if needed
      if (newProfileImageUrl !== profileImageUrl && user) {
        await supabase
          .from('users')
          .update({ profile_image_url: newProfileImageUrl })
          .eq('id', user.id)
      }

      setSuccess(true)
      toast.success('Profile updated successfully!')
      
      // Reload profile data
      await loadProfile()
    } catch (error) {
      console.error('Error updating profile:', error)
      setError('Failed to update profile')
      toast.error('Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your profile...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/swipe">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Edit Profile</h1>
                <p className="text-sm text-gray-500">
                  Keep your professional information up to date
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {error && (
            <div className="mb-6 flex items-center space-x-2 text-red-600 bg-red-50 p-4 rounded-lg">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-6 flex items-center space-x-2 text-green-600 bg-green-50 p-4 rounded-lg">
              <CheckCircle className="h-4 w-4" />
              <span className="text-sm">Profile updated successfully!</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="space-y-8">
              {/* Profile Picture */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Profile Picture</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center space-y-4">
                    <div className="relative">
                      <Avatar className="w-32 h-32">
                        <AvatarImage src={profileImageUrl} alt="Profile" />
                        <AvatarFallback className="text-3xl">
                          <User className="w-12 h-12" />
                        </AvatarFallback>
                      </Avatar>
                      <Button
                        type="button"
                        size="sm"
                        className="absolute -bottom-2 -right-2 rounded-full w-10 h-10 p-0"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload className="w-4 h-4" />
                      </Button>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <p className="text-sm text-gray-500 text-center">
                      Upload a professional photo to make a great first impression
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Basic Information */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="headline">Professional Headline *</Label>
                    <Input
                      id="headline"
                      placeholder="e.g., Senior Software Engineer @ Google"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location *</Label>
                    <Input
                      id="location"
                      placeholder="e.g., San Francisco, CA"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="industry">Industry *</Label>
                    <select
                      id="industry"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select your industry</option>
                      {industries.map((ind) => (
                        <option key={ind} value={ind}>{ind}</option>
                      ))}
                    </select>
                  </div>
                </CardContent>
              </Card>

              {/* Bio */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>About You</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      placeholder="Share a bit about your experience, interests, and what you're looking for in your network..."
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={4}
                      maxLength={500}
                    />
                    <p className="text-xs text-gray-500 text-right">
                      {bio.length}/500 characters
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Skills */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle>Skills</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {skills.length > 0 && (
                    <div className="space-y-2">
                      <Label>Your Skills ({skills.length}/10)</Label>
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill) => (
                          <Badge key={skill} variant="secondary" className="pr-1">
                            {skill}
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                              onClick={() => removeSkill(skill)}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="customSkill">Add a skill</Label>
                    <div className="flex gap-2">
                      <Input
                        id="customSkill"
                        placeholder="Type a skill..."
                        value={customSkill}
                        onChange={(e) => setCustomSkill(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            addCustomSkill()
                          }
                        }}
                      />
                      <Button
                        type="button"
                        onClick={addCustomSkill}
                        disabled={!customSkill.trim() || skills.length >= 10}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {skills.length < 10 && (
                    <div className="space-y-2">
                      <Label>Popular Skills</Label>
                      <div className="flex flex-wrap gap-2">
                        {skillSuggestions
                          .filter(skill => !skills.includes(skill))
                          .slice(0, 8)
                          .map((skill) => (
                            <Button
                              key={skill}
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => addSkill(skill)}
                              className="h-8 text-xs"
                            >
                              + {skill}
                            </Button>
                          ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Save Button */}
              <div className="flex justify-center">
                <Button
                  type="submit"
                  disabled={saving || !fullName.trim() || !headline.trim() || !location.trim() || !industry}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 min-w-[150px]"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

