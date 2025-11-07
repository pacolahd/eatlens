import React, { useEffect } from 'react'
import { useToast, Toast, ToastTitle, ToastDescription } from '@/components/ui/toast'
import type { AppError } from '@/types'

interface ErrorDisplayProps {
  error: AppError | null
  onDismiss?: () => void
}

export function ErrorDisplay({ error, onDismiss }: ErrorDisplayProps) {
  const toast = useToast()
  
  useEffect(() => {
    if (!error) return
    
    const action = error.severity === 'fatal' || error.severity === 'error' 
      ? 'error' 
      : error.severity === 'warning' 
      ? 'warning' 
      : 'info'
    
    const toastId = toast.show({
      placement: 'top',
      duration: error.severity === 'fatal' ? null : 5000,
      render: ({ id }) => (
        <Toast action={action} variant="solid">
          <ToastTitle>{error.userMessage}</ToastTitle>
          {error.retryable && (
            <ToastDescription>Pull to refresh to try again</ToastDescription>
          )}
        </Toast>
      ),
    })

    // Auto-dismiss callback
    if (onDismiss && error.severity !== 'fatal') {
      setTimeout(() => {
        onDismiss()
      }, 5000)
    }
  }, [error, toast, onDismiss])
  
  return null
}
