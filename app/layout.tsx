import './globals.css';
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Tucumán Events Admin',
  description: 'Sistema de administración de bares y eventos en Tucumán',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={inter.className}>
      <body>
        <div className="background-beams"></div>
        <Navbar />
        <main className="container main-content">
          {children}
        </main>
      </body>
    </html>
  );
}
