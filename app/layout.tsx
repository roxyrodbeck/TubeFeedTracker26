import type React from "react"
import { Inter } from "next/font/google"
import Script from "next/script"
import Link from "next/link"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { AuthHeader } from "@/components/auth-header"
import { RegisterSW } from "./register-sw"

export { metadata, viewport } from "./metadata"

const inter = Inter({ subsets: ["latin"] })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/png" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="mask-icon" href="/favicon.png" color="#3b82f6" />
        <meta name="msapplication-TileColor" content="#3b82f6" />
        <meta name="msapplication-TileImage" content="/favicon.png" />
        <meta name="application-name" content="Tube Feed Tracker" />
        <meta name="apple-mobile-web-app-title" content="TF Tracker" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <AuthHeader />
          <nav aria-label="Main navigation" className="relative z-10 mx-auto flex max-w-4xl flex-wrap justify-center gap-4 px-4 py-1 text-sm font-medium text-blue-700 dark:text-blue-300">
            <Link className="inline-flex min-h-9 items-center px-1 hover:underline" href="/">Calculator</Link>
            <Link className="inline-flex min-h-9 items-center px-1 hover:underline" href="/resources">Resources</Link>
            <Link className="inline-flex min-h-9 items-center px-1 hover:underline" href="/about">About</Link>
          </nav>
          {children}
          <RegisterSW />
        </ThemeProvider>

        {/* Google Analytics */}
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-T4MT4MFPKN" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-T4MT4MFPKN');
          `}
        </Script>

      </body>
    </html>
  )
}