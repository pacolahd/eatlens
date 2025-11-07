import React from 'react'
import { Alert, AlertText, AlertIcon } from '@/components/ui/alert'
import { Icon } from '@/components/ui/icon'
import { useNetworkStore } from '@/stores/networkStore'

export function NetworkStatusBar() {
  const isOffline = useNetworkStore((state) => state.isOffline)

  if (!isOffline) return null

  return (
    <Alert action="warning" variant="solid">
      <AlertIcon as={Icon} />
      <AlertText>You're offline. Some features may be limited.</AlertText>
    </Alert>
  )
}
