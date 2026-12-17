import { Geist, Geist_Mono } from "next/font/google";
import SessionHistoryGuard from "./components/SessionHistoryGuard";
import PwaInstallPrompt from "./components/PwaInstallPrompt";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Northstar — make space for what matters",
  description: "A quiet task list, saved securely in Neon Postgres.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SessionHistoryGuard>{children}</SessionHistoryGuard>
        <PwaInstallPrompt />
      </body>
    </html>
  );
}
