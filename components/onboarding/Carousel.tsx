import { useState } from 'react'
import { Dimensions, StyleSheet } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolate,
  type SharedValue,
} from 'react-native-reanimated'
import { Box } from '@/components/ui/box'
import { Button, ButtonText } from '@/components/ui/button'
import { Pressable } from '@/components/ui/pressable'
import { Text } from '@/components/ui/text'
import { CarouselSlide, type CarouselSlideData } from './CarouselSlide'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

interface CarouselProps {
  slides: CarouselSlideData[]
  onComplete: () => void
  onSkip: () => void
}

export function Carousel({ slides, onComplete, onSkip }: CarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const scrollX = useSharedValue(0)

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.value = event.contentOffset.x
    },
  })

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x
    const index = Math.round(offsetX / SCREEN_WIDTH)
    setCurrentIndex(index)
  }

  const isLastSlide = currentIndex === slides.length - 1

  return (
    <Box className="flex-1 bg-background-0">
      {/* Skip Button */}
      {!isLastSlide && (
        <Box className="absolute top-12 right-6 z-10">
          <Pressable onPress={onSkip}>
            <Text className="text-primary-500 font-semibold text-lg">Skip</Text>
          </Pressable>
        </Box>
      )}

      {/* Carousel Slides */}
      <Animated.ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
        bounces={false}
        style={styles.scrollView}
      >
        {slides.map((slide) => (
          <CarouselSlide key={slide.id} slide={slide} />
        ))}
      </Animated.ScrollView>

      {/* Bottom Section: Dots + Button */}
      <Box className="px-8 pb-12 gap-6">
        {/* Progress Dots */}
        <Box className="flex-row justify-center items-center gap-2">
          {slides.map((_, index) => (
            <Dot key={index} index={index} scrollX={scrollX} />
          ))}
        </Box>

        {/* Get Started Button (only on last slide) */}
        {isLastSlide && (
          <Button
            size="lg"
            className="bg-primary-500"
            onPress={onComplete}
          >
            <ButtonText className="font-semibold">Get Started</ButtonText>
          </Button>
        )}
      </Box>
    </Box>
  )
}

// Progress Dot Component with animation
interface DotProps {
  index: number
  scrollX: SharedValue<number>
}

function Dot({ index, scrollX }: DotProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * SCREEN_WIDTH,
      index * SCREEN_WIDTH,
      (index + 1) * SCREEN_WIDTH,
    ]

    const width = interpolate(
      scrollX.value,
      inputRange,
      [8, 24, 8],
      Extrapolate.CLAMP
    )

    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.3, 1, 0.3],
      Extrapolate.CLAMP
    )

    return {
      width: withSpring(width),
      opacity: withSpring(opacity),
    }
  })

  return (
    <Animated.View
      style={[
        styles.dot,
        animatedStyle,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981', // primary-500
  },
})
