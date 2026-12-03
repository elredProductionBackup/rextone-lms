import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

const title = 'Rextone - HRMS'
const description = 'Leave, attendance and holidays for the Rextone team.'

// opengraph-image.js next to this file supplies og:image / twitter:image.
export const metadata = {
  metadataBase: new URL('https://hrms.elred.io'),
  title,
  description,
  applicationName: title,
  robots: { index: false, follow: false }, // internal tool, keep it out of search results
  openGraph: { type: 'website', siteName: title, title, description, url: '/' },
  twitter: { card: 'summary_large_image', title, description },
}

export const viewport = { themeColor: '#d4181f' }

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
