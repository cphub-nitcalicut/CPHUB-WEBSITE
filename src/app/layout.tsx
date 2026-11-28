import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CP-HUB | Google Auth with Supabase',
  description: 'Next.js App Router authentication with Google OAuth and Supabase',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-indigo-500/30">
        {children}
      </body>
    </html>
  )
}
