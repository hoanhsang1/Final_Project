import { QueryClientProvider } from '@tanstack/react-query'

import { ErrorBoundary } from '@/app/error-boundary'
import { Toaster } from '@/components/ui/toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { appQueryClient, createQueryClient } from '@/lib/cache-config'

export { createQueryClient }

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={appQueryClient}>
        <TooltipProvider delayDuration={200} skipDelayDuration={400}>
          {children}
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
