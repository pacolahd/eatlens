import React from 'react'
import { VStack } from '@/components/ui/vstack'
import { Spinner } from '@/components/ui/spinner'
import { Text } from '@/components/ui/text'

interface LoadingOverlayProps {
  message?: string
}

export function LoadingOverlay({ message = 'Loading...' }: LoadingOverlayProps) {
  return (
    <VStack className="flex-1 items-center justify-center bg-background-0">
      <Spinner size="large" />
      <Text className="mt-4 text-typography-500">{message}</Text>
    </VStack>
  )
}
