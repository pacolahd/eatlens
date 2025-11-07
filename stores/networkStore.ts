import { create } from 'zustand'
import NetInfo, { NetInfoState } from '@react-native-community/netinfo'
import { posthog } from '@/lib/posthog'

interface NetworkState {
  isConnected: boolean
  isInternetReachable: boolean | null
  connectionType: string | null
  isOffline: boolean
  initialized: boolean
}

interface NetworkActions {
  setNetworkState: (state: NetInfoState) => void
  initializeNetwork: () => void
}

type NetworkStore = NetworkState & NetworkActions

export const useNetworkStore = create<NetworkStore>((set, get) => ({
  // State
  isConnected: true,
  isInternetReachable: null,
  connectionType: null,
  isOffline: false,
  initialized: false,

  // Actions
  setNetworkState: (netInfoState: NetInfoState) => {
    const previousState = get()

    const newState = {
      isConnected: netInfoState.isConnected ?? true,
      isInternetReachable: netInfoState.isInternetReachable ?? null,
      connectionType: netInfoState.type ?? null,
      isOffline: netInfoState.isConnected === false,
    }

    set(newState)

    // Track connectivity changes in PostHog
    if (previousState.initialized && newState.isConnected !== previousState.isConnected) {
      posthog.capture('network_state_changed', {
        is_connected: newState.isConnected,
        connection_type: newState.connectionType,
        is_internet_reachable: newState.isInternetReachable,
      })
    }
  },

  initializeNetwork: () => {
    // Subscribe to network state updates
    NetInfo.addEventListener((state) => {
      get().setNetworkState(state)
      if (!get().initialized) {
        set({ initialized: true })
      }
    })
  },
}))

// Initialize network monitoring on app start
useNetworkStore.getState().initializeNetwork()
