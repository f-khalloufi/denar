import './globals.css';
import { LangProvider } from '@/components/Lang';

export const metadata = {
  title: 'Denar – Puffs & Portefeuilles', description: 'Portefeuilles et puffs, livraison dans toute la Tunisie',
  openGraph: { title: 'Denar – Puffs & Portefeuilles', description: 'Portefeuilles et puffs, livraison dans toute la Tunisie', images: ['/logo.png'] },
};
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body><LangProvider>{children}</LangProvider></body>
    </html>
  );
}
