import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { AuthProvider } from '@/components/AuthContext';
import { DashboardShell } from '@/components/DashboardShell';

const inter = localFont({
  src: '../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-inter',
  display: 'swap',
});

const playfair = localFont({
  src: '../../node_modules/@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2',
  weight: '400 900',
  variable: '--font-playfair',
  display: 'swap',
});

const firaCode = localFont({
  src: '../../node_modules/@fontsource-variable/fira-code/files/fira-code-latin-wght-normal.woff2',
  weight: '300 700',
  variable: '--font-fira-code',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MSA Life — MSA University Campus Hub',
  description:
    'The unified student portal for October University for Modern Sciences & Arts — clubs, events, food court, marketplace, sports, polls, and community.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${playfair.variable} ${firaCode.variable}`}
    >
      <body className="font-sans antialiased">
        <ThemeProvider>
          <AuthProvider>
            <DashboardShell>{children}</DashboardShell>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
