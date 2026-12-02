import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'J.A.R.V.I.S. // Local Assistant', description: 'Personal desktop assistant control surface' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
