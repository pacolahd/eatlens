import { useRouter } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Carousel } from '@/components/onboarding/Carousel'
import type { CarouselSlideData } from '@/components/onboarding/CarouselSlide'
import { posthog } from '@/lib/posthog'

const CAROUSEL_SLIDES: CarouselSlideData[] = [
  {
    id: 1,
    title: 'Track Your Meals Visually',
    subtitle: 'Snap a photo of your meal and let AI do the rest. No manual logging required.',
    emoji: '📸',
  },
  {
    id: 2,
    title: 'AI-Powered Insights',
    subtitle: 'Get instant analysis of your meals with detailed nutritional breakdowns and ingredient detection.',
    emoji: '✨',
  },
  {
    id: 3,
    title: 'Build Healthier Habits',
    subtitle: 'Understand your eating patterns and make informed decisions about your nutrition.',
    emoji: '🥗',
  },
]

export default function CarouselScreen() {
  const router = useRouter()

  const handleComplete = async () => {
    // Track carousel completion
    posthog.capture('carousel_completed')

    // Mark carousel as shown
    await AsyncStorage.setItem('carousel_shown', 'true')

    // Navigate to signup
    router.replace('/signup' as any)
  }

  const handleSkip = async () => {
    // Track carousel skip
    posthog.capture('carousel_skipped')

    // Mark carousel as shown
    await AsyncStorage.setItem('carousel_shown', 'true')

    // Navigate to login (skip assumes existing user)
    router.replace('/goals' as any)
  }

  return (
    <Carousel
      slides={CAROUSEL_SLIDES}
      onComplete={handleComplete}
      onSkip={handleSkip}
    />
  )
}
