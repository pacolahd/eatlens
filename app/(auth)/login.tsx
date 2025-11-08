import { useState } from 'react'
import { useRouter, Link } from 'expo-router'
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Input, InputField } from '@/components/ui/input'
import { Button, ButtonText, ButtonSpinner } from '@/components/ui/button'
import { FormControl, FormControlError, FormControlErrorText, FormControlLabel, FormControlLabelText } from '@/components/ui/form-control'
import { signInSchema, type SignInInput } from '@/zod_validators/auth.validators'
import { useAuthStore } from '@/stores/authStore'
import { useOnboardingStore } from '@/stores/onboardingStore'
import { handleValidationError, isValidationError } from '@/lib/errors'
import { posthog } from '@/lib/posthog'
import type { AppError } from '@/types'

export default function LoginScreen() {
  const router = useRouter()
  const signIn = useAuthStore((state) => state.signIn)
  const error: AppError | null = useAuthStore((state) => state.error)

  const [formData, setFormData] = useState<SignInInput>({
    email: '',
    password: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  const handleInputChange = (field: keyof SignInInput, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear field error on change
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

  const handleSignIn = async () => {
    try {
      // Clear previous errors
      setErrors({})

      // Validate form data
      const validatedData = signInSchema.parse(formData)

      setLoading(true)

      // Attempt sign in (uses authStore which handles errors)
      await signIn(validatedData.email, validatedData.password)

      // Track successful login
      posthog.capture('user_logged_in', {
        method: 'email',
      })

      // Navigate based on onboarding completion status
      const onboardingCompleted = useOnboardingStore.getState().completed
      if (onboardingCompleted) {
        router.replace('/(app)/(tabs)' as any)  // Main app
      } else {
        router.replace('/goals' as any)   // Start onboarding
      }
    } catch (error) {
      if (isValidationError(error)) {
        // Handle validation errors
        const appError = handleValidationError(error, 'sign_in_form')
        const fieldErrors: Record<string, string> = {}

        error.issues.forEach((issue) => {
          const field = issue.path[0]
          if (field) {
            fieldErrors[field as string] = issue.message
          }
        })

        setErrors(fieldErrors)
      } else {
        // Handle auth errors (invalid credentials, etc.)
        // These are already set in authStore.error by the signIn action
        // Just log for debugging
        console.error('Sign in error:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        className="bg-background-0"
      >
        <Box className="flex-1 px-6 py-safe">
          <VStack space="xl" className="flex-1 justify-center">
            {/* Header */}
            <VStack space="sm">
              <Heading size="3xl" className="text-typography-900">
                Welcome Back
              </Heading>
              <Text size="md" className="text-typography-700">
                Sign in to continue tracking your meals
              </Text>
            </VStack>

            {/* Global Error (from authStore) */}
            {error && (
              <Box className="bg-error-50 border border-error-200 rounded-lg p-4">
                <Text className="text-error-700">{error.userMessage}</Text>
              </Box>
            )}

            {/* Form */}
            <VStack space="lg">
              {/* Email */}
              <FormControl isInvalid={!!errors.email}>
                <FormControlLabel>
                  <FormControlLabelText>Email</FormControlLabelText>
                </FormControlLabel>
                <Input>
                  <InputField
                    placeholder="john@example.com"
                    value={formData.email}
                    onChangeText={(value) => handleInputChange('email', value)}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                  />
                </Input>
                {errors.email && (
                  <FormControlError>
                    <FormControlErrorText>{errors.email}</FormControlErrorText>
                  </FormControlError>
                )}
              </FormControl>

              {/* Password */}
              <FormControl isInvalid={!!errors.password}>
                <FormControlLabel>
                  <FormControlLabelText>Password</FormControlLabelText>
                </FormControlLabel>
                <Input>
                  <InputField
                    placeholder="Enter your password"
                    value={formData.password}
                    onChangeText={(value) => handleInputChange('password', value)}
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete="password"
                  />
                </Input>
                {errors.password && (
                  <FormControlError>
                    <FormControlErrorText>{errors.password}</FormControlErrorText>
                  </FormControlError>
                )}
              </FormControl>

              {/* Forgot Password Link */}
              <Box className="items-end">
                <Link href={"/forgot-password" as any} asChild>
                  <Text size="sm" className="text-primary-500 font-semibold">
                    Forgot Password?
                  </Text>
                </Link>
              </Box>

              {/* Sign In Button */}
              <Button
                size="lg"
                className="bg-primary-500"
                onPress={handleSignIn}
                isDisabled={loading}
              >
                {loading && <ButtonSpinner />}
                <ButtonText>{loading ? 'Signing In...' : 'Sign In'}</ButtonText>
              </Button>
            </VStack>

            {/* Footer */}
            <Box className="items-center">
              <Text size="sm" className="text-typography-700">
                Don't have an account?{' '}
                <Link href={"/signup" as any} asChild>
                  <Text className="text-primary-500 font-semibold">Sign Up</Text>
                </Link>
              </Text>
            </Box>
          </VStack>
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
