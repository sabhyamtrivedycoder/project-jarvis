import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'J.A.R.V.I.S. | Desktop Intelligence',
  description: 'A local-first desktop assistant with a live holographic control interface.',
  applicationName: 'J.A.R.V.I.S.',
  icons: { icon: '/project-jarvis/icon.svg', apple: '/project-jarvis/icon.svg' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
