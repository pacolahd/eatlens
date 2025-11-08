import { createContext, useContext } from 'react'

interface ReviewContextType {
  openReview: () => void
}

export const ReviewContext = createContext<ReviewContextType | null>(null)

export function useReviewContext() {
  const context = useContext(ReviewContext)
  if (!context) {
    throw new Error('useReviewContext must be used within ReviewContext.Provider')
  }
  return context
}
