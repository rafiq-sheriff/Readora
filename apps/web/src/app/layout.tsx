import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Readora — Your documents, understood by AI',
  description:
    'Upload your PDF documents, ask questions in natural language, and get grounded answers with verifiable page citations.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
