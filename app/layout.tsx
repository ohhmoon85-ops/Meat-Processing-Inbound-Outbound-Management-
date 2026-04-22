import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '육가공 입출고 관리 시스템',
  description: 'Meat Processing Inbound/Outbound Management System',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
