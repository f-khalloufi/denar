import './globals.css';

export const metadata = { title: 'Denar – Boutique', description: 'Portefeuilles et puffs, livraison dans toute la Tunisie' };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
