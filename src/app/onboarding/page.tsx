'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Heart, Upload, X, Plus, MapPin, Briefcase, User, AlertCircle } from 'lucide-react'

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

export default function OnboardingPage() {
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  
  // Form data
  const [profileImage, setProfileImage] = useState<File | null>(null)
  const [profileImageUrl, setProfileImageUrl] = useState<string>('')
  const [headline, setHeadline] = useState('')
  const [bio, setBio] = useState('')
  const [industry, setIndustry] = useState('')
  const [location, setLocation] = useState('')
  const [skills, setSkills] = useState<string[]>([])
  const [customSkill, setCustomSkill] = useState('')
  
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  const handleSubmit = async () => {
    setLoading(true)
    setError('')

    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/auth/login')
        return
      }

      let profileImagePath = null

      // Upload profile image if provided
      if (profileImage) {
        const fileExt = profileImage.name.split('.').pop()
        const fileName = `${user.id}-${Math.random()}.${fileExt}`
        const { data, error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, profileImage)

        if (uploadError) {
          console.error('Image upload error:', uploadError)
        } else {
          const { data: { publicUrl } } = supabase.storage
            .from('avatars')
            .getPublicUrl(data.path)
          profileImagePath = publicUrl
        }
      }

      // Create or update user profile
      const { error: profileError } = await supabase
        .from('users')
        .upsert({
          id: user.id,
          full_name: user.user_metadata.full_name || user.email?.split('@')[0] || 'User',
          headline,
          bio,
          industry,
          location,
          skills,
          profile_image_url: profileImagePath,
          updated_at: new Date().toISOString(),
        })

      if (profileError) {
        setError(profileError.message)
        return
      }

      // Redirect to swipe page
      router.push('/swipe')
    } catch (error) {
      setError('An unexpected error occurred')
      console.error('Onboarding error:', error)
    } finally {
      setLoading(false)
    }
  }

  const nextStep = () => {
    if (step < 3) setStep(step + 1)
  }

  const prevStep = () => {
    if (step > 1) setStep(step - 1)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="flex items-center justify-between p-6">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <Heart className="h-5 w-5 text-white" />
          </div>
          <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Swync
          </span>
        </div>
        <div className="text-sm text-gray-500">
          Step {step} of 3
        </div>
      </div>

      {/* Progress bar */}
      <div className="px-6 mb-8">
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-gradient-to-r from-blue-600 to-purple-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      <div className="container mx-auto px-6 pb-6">
        <div className="max-w-2xl mx-auto">
          {error && (
            <div className="mb-6 flex items-center space-x-2 text-red-600 bg-red-50 p-4 rounded-lg">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {step === 1 && (
            <Card className="shadow-xl border-0">
              <CardHeader className="text-center">
                <CardTitle className="text-3xl font-bold">Welcome to Swync! 👋</CardTitle>
                <CardDescription className="text-lg">
                  Let's set up your professional profile to help you connect with the right people
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Profile Image */}
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative">
                    <Avatar className="w-24 h-24">
                      <AvatarImage src={profileImageUrl} alt="Profile" />
                      <AvatarFallback className="text-xl">
                        <User className="w-8 h-8" />
                      </AvatarFallback>
                    </Avatar>
                    <Button
                      type="button"
                      size="sm"
                      className="absolute -bottom-2 -right-2 rounded-full w-8 h-8 p-0"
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

                {/* Headline */}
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
                  <p className="text-xs text-gray-500">
                    Describe your current role and company in one line
                  </p>
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <Label htmlFor="location">Location *</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="location"
                      placeholder="e.g., San Francisco, CA"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button 
                    onClick={nextStep}
                    disabled={!headline.trim() || !location.trim()}
                    className="min-w-[100px]"
                  >
                    Next
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 2 && (
            <Card className="shadow-xl border-0">
              <CardHeader className="text-center">
                <CardTitle className="text-3xl font-bold">Tell us about yourself</CardTitle>
                <CardDescription className="text-lg">
                  Help others understand your background and interests
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Industry */}
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry *</Label>
                  <div className="relative">
                    <Briefcase className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <select
                      id="industry"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select your industry</option>
                      {industries.map((ind) => (
                        <option key={ind} value={ind}>{ind}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Bio */}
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

                <div className="flex justify-between">
                  <Button variant="outline" onClick={prevStep}>
                    Back
                  </Button>
                  <Button 
                    onClick={nextStep}
                    disabled={!industry}
                    className="min-w-[100px]"
                  >
                    Next
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {step === 3 && (
            <Card className="shadow-xl border-0">
              <CardHeader className="text-center">
                <CardTitle className="text-3xl font-bold">What are your skills?</CardTitle>
                <CardDescription className="text-lg">
                  Add skills that represent your expertise and interests
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Selected Skills */}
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

                {/* Add Custom Skill */}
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

                {/* Skill Suggestions */}
                {skills.length < 10 && (
                  <div className="space-y-2">
                    <Label>Popular Skills</Label>
                    <div className="flex flex-wrap gap-2">
                      {skillSuggestions
                        .filter(skill => !skills.includes(skill))
                        .slice(0, 12)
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

                <div className="flex justify-between">
                  <Button variant="outline" onClick={prevStep}>
                    Back
                  </Button>
                  <Button 
                    onClick={handleSubmit}
                    disabled={loading || skills.length === 0}
                    className="min-w-[120px]"
                  >
                    {loading ? 'Creating Profile...' : 'Complete Setup'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

