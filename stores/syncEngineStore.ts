import { create } from 'zustand'
import { offlineQueue } from '@/lib/offline-queue'

/**
 * Global state for the sync engine
 * Shared across all components to ensure consistent queue count and processing state
 */
interface SyncEngineState {
  /** Is queue currently being processed? */
  processing: boolean
  /** Number of pending items in queue */
  queueCount: number
}

interface SyncEngineActions {
  /** Set processing state */
  setProcessing: (processing: boolean) => void
  /** Set queue count */
  setQueueCount: (count: number) => void
  /** Refresh queue count from AsyncStorage */
  refreshQueueCount: () => Promise<void>
}

type SyncEngineStore = SyncEngineState & SyncEngineActions

export const useSyncEngineStore = create<SyncEngineStore>((set) => ({
  // State
  processing: false,
  queueCount: 0,

  // Actions
  setProcessing: (processing) => set({ processing }),

  setQueueCount: (queueCount) => set({ queueCount }),

  refreshQueueCount: async () => {
    const count = await offlineQueue.getQueueCount()
    set({ queueCount: count })
  },
}))
