
import type { Metadata } from 'next';
import { AppProviders } from '@/providers/app-providers';
import './globals.css';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-body' });

// Metadata is now handled dynamically in SettingsProvider
// export const metadata: Metadata = {
//   title: 'FinTrack Pro',
//   description: 'Advanced Loan Management System',
// };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-body antialiased`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
