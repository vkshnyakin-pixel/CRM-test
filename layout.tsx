import './styles.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'CleanCRM',
  description: 'Мини CRM для химчистки на Vercel и Google Sheets'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
