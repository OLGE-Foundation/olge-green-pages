import type { Metadata } from 'next';
import './globals.css';
import 'leaflet/dist/leaflet.css';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

export const metadata: Metadata = {
  title: 'OLGE Green Pages — Global Sustainability Business Directory',
  description: 'Discover and connect with sustainability-focused organizations worldwide — solar energy, recycling, green construction, and more. Search by category, country, or UN Sustainable Development Goal.',
  openGraph: {
    title: 'OLGE Green Pages',
    description: 'Global directory of sustainability-focused organizations, mapped worldwide.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body className="flex flex-col min-h-screen">
        <Navbar />
        <div className="flex-1 flex flex-col">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}