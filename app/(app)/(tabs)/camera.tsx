import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Camera } from 'lucide-react-native'

export default function CameraScreen() {
  return (
    <Box className="flex-1 bg-background-0 items-center justify-center px-6">
      <VStack space="lg" className="items-center">
        <Camera size={64} color="#10b981" />
        <Heading size="2xl" className="text-typography-900">
          Camera Screen
        </Heading>
        <Text className="text-typography-700 text-center">
          Take a photo of your meal to get AI-powered analysis
        </Text>
        <Text size="sm" className="text-typography-600 text-center mt-4">
          Coming soon! This will be the main camera/capture screen.
        </Text>
      </VStack>
    </Box>
  )
}
