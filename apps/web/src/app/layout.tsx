import type { Metadata } from "next"
import { Plus_Jakarta_Sans, Instrument_Serif, Cormorant_Garamond } from "next/font/google"
import localFont from "next/font/local"

const plusJakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700", "800"], variable: "--font-sans" })
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-instrument" })
const flaviotte = localFont({ src: "../../public/fonts/Flaviotte.woff2", variable: "--font-flaviotte" })
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "600"], style: ["normal", "italic"], variable: "--font-script" })
const gambarino = localFont({ src: "../../public/fonts/Gambarino-Regular.woff2", variable: "--font-display" })
const supremeLL = localFont({
  src: [
    { path: "../../public/fonts/SupremeLL-Bold.otf",       weight: "700", style: "normal" },
    { path: "../../public/fonts/SupremeLL-BoldItalic.otf", weight: "700", style: "italic" },
  ],
  variable: "--font-supreme",
})
import { ClerkProvider } from "@clerk/nextjs"
import { ConvexClientProvider } from "@/components/ConvexClientProvider"
import { ThemeProvider } from "@/components/layout/ThemeProvider"
import { GradientProvider } from "@/components/GradientProvider"
import "./globals.css"

export const metadata: Metadata = {
  title: "PocketIt — Smart Receipt Management",
  description: "Capture, organize, and export receipts effortlessly. Track spending and stay organized year-round.",
  icons: {
    icon: "/pocketit-icon-free.svg",
    shortcut: "/pocketit-icon-free.svg",
    apple: "/pocketit-icon-free.svg",
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider afterSignOutUrl="/" signInUrl="/sign-in" signUpUrl="/sign-up">
      <ConvexClientProvider>
        <html lang="en" className={`${plusJakarta.variable} ${instrumentSerif.variable} ${flaviotte.variable} ${cormorant.variable} ${gambarino.variable} ${supremeLL.variable}`} suppressHydrationWarning>
          <body className="animate-fade-in">
            <style>{`
              .animate-fade-in {
                animation: page-fade-in 0.35s ease forwards;
              }
              @keyframes page-fade-in {
                from { opacity: 0; }
                to   { opacity: 1; }
              }
              @media (prefers-reduced-motion: reduce) {
                .animate-fade-in { animation: none; }
              }
            `}</style>
            <ThemeProvider>
              <GradientProvider>
                {children}
              </GradientProvider>
            </ThemeProvider>
          </body>
        </html>
      </ConvexClientProvider>
    </ClerkProvider>
  )
}
