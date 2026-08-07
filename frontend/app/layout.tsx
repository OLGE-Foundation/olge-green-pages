import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import './globals.css';
import 'leaflet/dist/leaflet.css';

// Настраиваем шрифт и создаем CSS-переменную --font-manrope
const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'OLGE Green Pages — Global Sustainability Business Directory',
  description: 'Discover and connect with sustainability-focused organizations worldwide.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Вешаем переменную шрифта и класс font-sans прямо на корень
    <html lang="en" className={`${manrope.variable} font-sans`}>
      <body className="flex flex-col min-h-screen">
        {children}
      </body>
    </html>
  );
}