import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Walking to transit in Greater Tangerang',
  description: 'Share of residents within a 5 or 10 minute walk of train stations, bus stations and bus stops, by village.',
  openGraph: {
    title: 'Who can walk to transit in Greater Tangerang?',
    description: 'Share of residents within a 5 or 10 minute walk of train stations, bus stations and bus stops, by village.',
  },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
