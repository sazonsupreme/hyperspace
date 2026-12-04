import '@hyperspace/ui/globals.css'
// The two typefaces the theme names. Shipped with the app: no font is fetched from anywhere at run time.
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'

import { Toaster } from '@hyperspace/ui/components/toast'
import { TooltipProvider } from '@hyperspace/ui/components/tooltip'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { ThemeProvider } from '@/components/theme-provider'
import { PRODUCT_NAME } from '@/product'

/**
 * The app's root layout. Payload's back office has its own, in `(payload)`.
 * Two root layouts mean a full page load between them, so this stylesheet
 * never reaches `/admin` and Payload's never reaches the app.
 */
export const metadata: Metadata = {
  title: { default: PRODUCT_NAME, template: `%s · ${PRODUCT_NAME}` },
  description: `${PRODUCT_NAME} prototype.`,
  robots: { index: false, follow: false },
}

export default function AppRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <TooltipProvider>
            {/* Short confirmations appear here. Any client code can raise one with `toast.add(...)`. */}
            <Toaster>{children}</Toaster>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
