import { Box } from '@/components/ui/box'
import { Text } from '@/components/ui/text'
import { Heading } from '@/components/ui/heading'
import { Image } from '@/components/ui/image'
import { Dimensions } from 'react-native'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

export interface CarouselSlideData {
  id: number
  title: string
  subtitle: string
  image?: string // Optional: can use placeholder or actual food images
  emoji?: string // Fallback if no image
}

interface CarouselSlideProps {
  slide: CarouselSlideData
}

export function CarouselSlide({ slide }: CarouselSlideProps) {
  return (
    <Box
      className="items-center justify-center px-8"
      style={{ width: SCREEN_WIDTH }}
    >
      {/* Image or Emoji Display */}
      <Box className="items-center justify-center mb-12 h-[300px] w-[300px]">
        {slide.image ? (
          <Image
            source={{ uri: slide.image }}
            alt={slide.title}
            className="w-full h-full rounded-3xl"
            resizeMode="cover"
          />
        ) : (
          <Text className="text-[180px]">{slide.emoji || '🍽️'}</Text>
        )}
      </Box>

      {/* Title */}
      <Heading size="3xl" className="text-center mb-4 text-typography-900">
        {slide.title}
      </Heading>

      {/* Subtitle */}
      <Text size="lg" className="text-center text-typography-700 leading-relaxed">
        {slide.subtitle}
      </Text>
    </Box>
  )
}
