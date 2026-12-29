import type { Metadata } from 'next';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import { MotionProvider } from '@/components/MotionProvider';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });
const instrument = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-instrument' });

export const metadata: Metadata = {
  title: 'Invariant · Property-based testing lab',
  description: 'Generate hundreds of random inputs with Hypothesis and check that the rules of an application always hold.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${instrument.variable}`}>
      <body><MotionProvider>{children}</MotionProvider></body>
    </html>
  );
}
