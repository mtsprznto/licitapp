import type { Metadata } from 'next';
import { Montserrat, Roboto, DM_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

// Títulos, headings, KPIs, brand — peso y jerarquía visual
const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

// Cuerpo de texto, tablas, descripciones largas — máxima legibilidad
const roboto = Roboto({
  subsets: ['latin'],
  variable: '--font-roboto',
  display: 'swap',
  weight: ['300', '400', '500', '700'],
});

// UI: botones, labels, navegación, badges — limpio y moderno (reemplaza Google Sans)
const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Licitapp — Compras Públicas Inteligentes',
  description: 'Plataforma SaaS para modernizar compras públicas chilenas con IA',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${montserrat.variable} ${roboto.variable} ${dmSans.variable}`}
    >
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
