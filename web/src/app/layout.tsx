import type { Metadata } from 'next'
import { Playfair_Display, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/toaster'

const display = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

const body = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Mstari — The Blueprint for Your Future',
    template: '%s | Mstari',
  },
  description: 'Kenya\'s comprehensive CBC/CBE-aligned educational platform for PP1 through University. Powered by Pathways Edu-Tech Group.',
  keywords: ['Kenya education', 'CBC', 'CBE', 'KICD', 'learning', 'Mstari', 'school'],
  authors: [{ name: 'Pathways Edu-Tech Group' }],
  openGraph: {
    title: 'Mstari — The Blueprint for Your Future',
    description: 'Kenya\'s complete educational platform. PP1 to University.',
    siteName: 'Mstari',
    locale: 'en_KE',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="font-body bg-white text-gray-900 antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  )
}
