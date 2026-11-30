import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Садовый двор',
    template: '%s | Садовый двор'
  },
  description:
    'Садовый инвентарь, саженцы и антиквариат. Магазин «Садовый двор» в Волоколамске.',
  applicationName: 'Садовый двор'
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
