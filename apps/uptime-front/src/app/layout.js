import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from '@clerk/nextjs';
import { Appbar } from "@/components/Appbar";
import { ThemeProvider } from "@/components/theme-provider";
import WalletContextProvider from "../components/WalletContextProvider.jsx";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "DePIN Uptime - Decentralized Website Monitoring",
  description: "Monitor your infrastructure with our decentralized DePIN network",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900`}>
          <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
            <WalletContextProvider>
              <div className="relative z-50">
                <Appbar />
              </div>
              <main className="relative">
                {children}
              </main>
            </WalletContextProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
