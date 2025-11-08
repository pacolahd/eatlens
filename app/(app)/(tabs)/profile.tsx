import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { HStack } from '@/components/ui/hstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Button, ButtonText, ButtonIcon } from '@/components/ui/button'
import { User, Sun, Moon } from 'lucide-react-native'
import { useAuthStore } from '@/stores/authStore'
import { useUIStore } from '@/stores/uiStore'
import { useRouter } from 'expo-router'

export default function ProfileScreen() {
  const user = useAuthStore((state) => state.user)
  const signOut = useAuthStore((state) => state.signOut)
  const colorMode = useUIStore((state) => state.colorMode)
  const toggleColorMode = useUIStore((state) => state.toggleColorMode)
  const router = useRouter()

  const handleSignOut = async () => {
    await signOut()
    router.replace('/login' as any)
  }

  return (
    <Box className="flex-1 bg-background-0 px-6 py-safe">
      <VStack space="xl" className="flex-1">
        <VStack space="lg" className="items-center flex-1 justify-center">
          <User size={64} color="#10b981" />
          <Heading size="2xl" className="text-typography-900">
            Profile & Settings
          </Heading>
          <Text className="text-typography-700 text-center">
            Manage your account, preferences, and subscription
          </Text>

          {user && (
            <Box className="bg-background-50 rounded-xl p-4 border border-background-300 w-full mt-4">
              <Text size="sm" className="text-typography-600">Signed in as</Text>
              <Text className="font-semibold text-typography-900 mt-1">
                {user.email}
              </Text>
            </Box>
          )}

          {/* Theme Toggle */}
          <Box className="bg-background-50 rounded-xl p-4 border border-background-300 w-full mt-4">
            <HStack className="items-center justify-between">
              <VStack space="xs">
                <Text className="font-semibold text-typography-900">Appearance</Text>
                <Text size="sm" className="text-typography-600">
                  {colorMode === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </Text>
              </VStack>
              <Button
                size="sm"
                variant="outline"
                onPress={toggleColorMode}
                className="border-background-300"
              >
                <ButtonIcon as={colorMode === 'dark' ? Sun : Moon} />
              </Button>
            </HStack>
          </Box>

          <Text size="sm" className="text-typography-600 text-center mt-4">
            Coming soon! More settings, goals, subscription, and more.
          </Text>
        </VStack>

        {/* Sign Out Button */}
        <Button
          size="lg"
          variant="outline"
          className="border-error-500"
          onPress={handleSignOut}
        >
          <ButtonText className="text-error-500">Sign Out</ButtonText>
        </Button>
      </VStack>
    </Box>
  )
}
