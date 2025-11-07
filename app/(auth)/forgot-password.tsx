import { useState } from 'react'
import { useRouter } from 'expo-router'
import { KeyboardAvoidingView, Platform } from 'react-native'
import { Box } from '@/components/ui/box'
import { VStack } from '@/components/ui/vstack'
import { Heading } from '@/components/ui/heading'
import { Text } from '@/components/ui/text'
import { Input, InputField } from '@/components/ui/input'
import { Button, ButtonText, ButtonSpinner } from '@/components/ui/button'
import { FormControl, FormControlError, FormControlErrorText, FormControlLabel, FormControlLabelText } from '@/components/ui/form-control'
import { ArrowLeft } from 'lucide-react-native'
import { Pressable } from '@/components/ui/pressable'
import { resetPasswordSchema, type ResetPasswordInput } from '@/zod_validators/auth.validators'
import { resetPassword } from '@/lib/auth'
import { handleAuthError, handleValidationError, isValidationError } from '@/lib/errors'
import { posthog } from '@/lib/posthog'
import type { AppError } from '@/types'

export default function ForgotPasswordScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [globalError, setGlobalError] = useState<AppError | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleResetPassword = async () => {
    try {
      // Clear previous errors
      setErrors({})
      setGlobalError(null)
      setSuccess(false)

      // Validate form data
      const validatedData = resetPasswordSchema.parse({ email })

      setLoading(true)

      // Attempt password reset
      const { error } = await resetPassword(validatedData.email)

      if (error) {
        const appError = handleAuthError(error)
        setGlobalError(appError)
        return
      }

      // Success - show success message
      setSuccess(true)

      // Track password reset request
      posthog.capture('password_reset_requested', {
        email_domain: validatedData.email.split('@')[1],
      })
    } catch (error) {
      if (isValidationError(error)) {
        // Handle validation errors
        const appError = handleValidationError(error, 'reset_password_form')
        const fieldErrors: Record<string, string> = {}

        error.issues.forEach((issue) => {
          const field = issue.path[0]
          if (field) {
            fieldErrors[field as string] = issue.message
          }
        })

        setErrors(fieldErrors)
        setGlobalError(appError)
      } else {
        // Handle unexpected errors
        setGlobalError({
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
      className="bg-background-0"
    >
      <Box className="flex-1 px-6 py-safe">
        {/* Back Button */}
        <Pressable onPress={() => router.back()} className="mb-6">
          <Box className="flex-row items-center gap-2">
            <ArrowLeft size={20} color="#6b7280" />
            <Text className="text-typography-700">Back</Text>
          </Box>
        </Pressable>

        <VStack space="xl" className="flex-1 justify-center">
          {/* Header */}
          <VStack space="sm">
            <Heading size="3xl" className="text-typography-900">
              Reset Password
            </Heading>
            <Text size="md" className="text-typography-700">
              Enter your email and we'll send you a link to reset your password
            </Text>
          </VStack>

          {/* Success Message */}
          {success && (
            <Box className="bg-success-50 border border-success-200 rounded-lg p-4">
              <Text className="text-success-700 font-semibold mb-1">
                Check your email!
              </Text>
              <Text className="text-success-700">
                We've sent a password reset link to {email}
              </Text>
            </Box>
          )}

          {/* Global Error */}
          {globalError && (
            <Box className="bg-error-50 border border-error-200 rounded-lg p-4">
              <Text className="text-error-700">{globalError.userMessage}</Text>
            </Box>
          )}

          {/* Form */}
          {!success && (
            <VStack space="lg">
              {/* Email */}
              <FormControl isInvalid={!!errors.email}>
                <FormControlLabel>
                  <FormControlLabelText>Email</FormControlLabelText>
                </FormControlLabel>
                <Input>
                  <InputField
                    placeholder="john@example.com"
                    value={email}
                    onChangeText={(value) => {
                      setEmail(value)
                      if (errors.email) {
                        setErrors((prev) => {
                          const newErrors = { ...prev }
                          delete newErrors.email
                          return newErrors
                        })
                      }
                      setGlobalError(null)
                    }}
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

              {/* Reset Button */}
              <Button
                size="lg"
                className="bg-primary-500"
                onPress={handleResetPassword}
                isDisabled={loading}
              >
                {loading && <ButtonSpinner />}
                <ButtonText>{loading ? 'Sending...' : 'Send Reset Link'}</ButtonText>
              </Button>
            </VStack>
          )}

          {/* Success Action */}
          {success && (
            <Button
              size="lg"
              variant="outline"
              onPress={() => router.replace('/login' as any)}
            >
              <ButtonText>Back to Login</ButtonText>
            </Button>
          )}
        </VStack>
      </Box>
    </KeyboardAvoidingView>
  )
}
