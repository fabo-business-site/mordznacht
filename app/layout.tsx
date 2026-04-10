import type { Metadata } from 'next'
import { Playfair_Display, Inter } from 'next/font/google'
import './globals.css'

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: "Mord'Z'Nacht — Krimidinner-Theater",
    template: "%s | Mord'Z'Nacht",
  },
  description:
    'Schweizerdeutsches Krimidinner-Theater in der Ostschweiz und Liechtenstein. Ein Abend voller Spannung, Genuss und Mysterium.',
  metadataBase: new URL('https://mordznacht.com'),
  openGraph: {
    type: 'website',
    locale: 'de_CH',
    url: 'https://mordznacht.com',
    siteName: "Mord'Z'Nacht",
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="de-CH" className={`${playfair.variable} ${inter.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  )
}
