/**
 * Route helper type for Expo Router
 *
 * Use this to safely type routes that are valid but not recognized by TypeScript
 */
export type AppRoute = string

// Helper function to cast routes safely
export function route(path: string): AppRoute {
  return path as AppRoute
}
