import type { Metadata } from 'next';
import './globals.css';
import 'leaflet/dist/leaflet.css';
import Navbar from './components/Navbar';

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
      <body>
        <Navbar />
        {children}
      </body>
    </html>
  );
}