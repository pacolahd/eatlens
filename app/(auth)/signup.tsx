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
import { Checkbox, CheckboxIndicator, CheckboxIcon, CheckboxLabel } from '@/components/ui/checkbox'
import { Check } from 'lucide-react-native'
import { signUpSchema, type SignUpInput } from '@/zod_validators/auth.validators'
import { useAuthStore } from '@/stores/authStore'
import { handleAuthError, handleValidationError, isValidationError } from '@/lib/errors'
import { posthog } from '@/lib/posthog'
import type { AppError } from '@/types'

export default function SignUpScreen() {
  const router = useRouter()
  const signUp = useAuthStore((state) => state.signUp)
  const error: AppError | null = useAuthStore((state) => state.error)

  const [formData, setFormData] = useState<SignUpInput>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [localError, setLocalError] = useState<AppError | null>(null)
  const [loading, setLoading] = useState(false)

  const handleInputChange = (field: keyof SignUpInput, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    // Clear field error on change
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
    setLocalError(null)
  }

  const handleSignUp = async () => {
    try {
      // Clear previous errors
      setErrors({})
      setLocalError(null)

      // Validate terms acceptance
      if (!acceptedTerms) {
        setLocalError({
          code: 'TERMS_NOT_ACCEPTED',
          message: 'You must accept the Terms of Service and Privacy Policy',
          userMessage: 'Please accept the Terms of Service and Privacy Policy',
          severity: 'warning',
          retryable: false,
          timestamp: new Date(),
        })
        return
      }

      // Validate form data
      const validatedData = signUpSchema.parse(formData)

      setLoading(true)

      // Attempt sign up (uses authStore which handles errors and user state)
      await signUp(
        validatedData.email,
        validatedData.password,
        validatedData.fullName
      )

      // Track successful signup
      posthog.capture('user_registered', {
        method: 'email',
      })

      // Navigate to onboarding (goals screen)
      // Note: Navigation happens here immediately after successful signup
      router.replace('/goals' as any)
    } catch (error) {
      if (isValidationError(error)) {
        // Handle validation errors
        const appError = handleValidationError(error, 'sign_up_form')
        const fieldErrors: Record<string, string> = {}

        error.issues.forEach((issue) => {
          const field = issue.path[0]
          if (field) {
            fieldErrors[field as string] = issue.message
          }
        })

        setErrors(fieldErrors)
        setLocalError(appError)
      } else {
        // Handle unexpected errors
        setLocalError({
          code: 'UNKNOWN_ERROR',
          message: String(error),
          userMessage: 'Something went wrong. Please try again',
          severity: 'error',
          retryable: true,
          timestamp: new Date(),
        })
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
                Create Account
              </Heading>
              <Text size="md" className="text-typography-700">
                Sign up to start tracking your meals with AI
              </Text>
            </VStack>

            {/* Global Error (from authStore or local validation) */}
            {(error || localError) && (
              <Box className="bg-error-50 border border-error-200 rounded-lg p-4">
                <Text className="text-error-700">{(error || localError)?.userMessage}</Text>
              </Box>
            )}

            {/* Form */}
            <VStack space="lg">
              {/* Full Name */}
              <FormControl isInvalid={!!errors.fullName}>
                <FormControlLabel>
                  <FormControlLabelText>Full Name</FormControlLabelText>
                </FormControlLabel>
                <Input>
                  <InputField
                    placeholder="John Doe"
                    value={formData.fullName}
                    onChangeText={(value) => handleInputChange('fullName', value)}
                    autoCapitalize="words"
                    autoComplete="name"
                  />
                </Input>
                {errors.fullName && (
                  <FormControlError>
                    <FormControlErrorText>{errors.fullName}</FormControlErrorText>
                  </FormControlError>
                )}
              </FormControl>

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
                    placeholder="Min. 8 characters"
                    value={formData.password}
                    onChangeText={(value) => handleInputChange('password', value)}
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete="password-new"
                  />
                </Input>
                {errors.password && (
                  <FormControlError>
                    <FormControlErrorText>{errors.password}</FormControlErrorText>
                  </FormControlError>
                )}
              </FormControl>

              {/* Confirm Password */}
              <FormControl isInvalid={!!errors.confirmPassword}>
                <FormControlLabel>
                  <FormControlLabelText>Confirm Password</FormControlLabelText>
                </FormControlLabel>
                <Input>
                  <InputField
                    placeholder="Re-enter password"
                    value={formData.confirmPassword}
                    onChangeText={(value) => handleInputChange('confirmPassword', value)}
                    secureTextEntry
                    autoCapitalize="none"
                    autoComplete="password-new"
                  />
                </Input>
                {errors.confirmPassword && (
                  <FormControlError>
                    <FormControlErrorText>{errors.confirmPassword}</FormControlErrorText>
                  </FormControlError>
                )}
              </FormControl>

              {/* Terms Checkbox */}
              <Checkbox
                value="terms"
                isChecked={acceptedTerms}
                onChange={setAcceptedTerms}
                aria-label="Accept terms"
              >
                <CheckboxIndicator>
                  <CheckboxIcon as={Check} />
                </CheckboxIndicator>
                <CheckboxLabel>
                  <Text size="sm" className="text-typography-700">
                    I agree to the{' '}
                    <Text className="text-primary-500 font-semibold">Terms of Service</Text>
                    {' '}and{' '}
                    <Text className="text-primary-500 font-semibold">Privacy Policy</Text>
                  </Text>
                </CheckboxLabel>
              </Checkbox>

              {/* Sign Up Button */}
              <Button
                size="lg"
                className="bg-primary-500"
                onPress={handleSignUp}
                isDisabled={loading}
              >
                {loading && <ButtonSpinner />}
                <ButtonText>{loading ? 'Creating Account...' : 'Sign Up'}</ButtonText>
              </Button>
            </VStack>

            {/* Footer */}
            <Box className="items-center">
              <Text size="sm" className="text-typography-700">
                Already have an account?{' '}
                <Link href={"/login" as any} asChild>
                  <Text className="text-primary-500 font-semibold">Log In</Text>
                </Link>
              </Text>
            </Box>
          </VStack>
        </Box>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
