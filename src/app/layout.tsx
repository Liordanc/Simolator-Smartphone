import type { Metadata, Viewport } from 'next';
import { Heebo, Plus_Jakarta_Sans } from 'next/font/google';
import '@/styles/tokens.css';

const heebo = Heebo({
  subsets: ['hebrew', 'latin'],
  variable: '--font-heebo',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-pjakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'M3 Modular Mobile Studio',
  description: 'סטודיו לבניית וסימולציה של מסכי מובייל — Material Design 3, RTL',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html dir="rtl" lang="he" className={`${heebo.variable} ${plusJakarta.variable}`}>
      <body>{children}</body>
    </html>
  );
}
