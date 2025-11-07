import React, { createContext, useContext, useEffect, useState } from 'react'
import NetInfo, { NetInfoState } from '@react-native-community/netinfo'
import { posthog } from '@/lib/posthog'

interface NetworkContextType {
  isConnected: boolean
  isInternetReachable: boolean | null
  connectionType: string | null
  isOffline: boolean
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined)

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [networkState, setNetworkState] = useState<NetInfoState | null>(null)

  useEffect(() => {
    // Subscribe to network state updates
    const unsubscribe = NetInfo.addEventListener((state) => {
      const previousState = networkState
      setNetworkState(state)
      
      // Track connectivity changes in PostHog
      if (previousState && state.isConnected !== previousState.isConnected) {
        posthog.capture('network_state_changed', {
          is_connected: state.isConnected,
          connection_type: state.type,
          is_internet_reachable: state.isInternetReachable,
        })
      }
    })

    return () => unsubscribe()
  }, [networkState])

  const value = {
    isConnected: networkState?.isConnected ?? true,
    isInternetReachable: networkState?.isInternetReachable ?? null,
    connectionType: networkState?.type ?? null,
    isOffline: networkState?.isConnected === false,
  }

  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>
}

export function useNetwork() {
  const context = useContext(NetworkContext)
  if (context === undefined) {
    throw new Error('useNetwork must be used within a NetworkProvider')
  }
  return context
}
