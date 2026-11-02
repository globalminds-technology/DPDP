import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'DPDP Compliance Management System',
  description: 'Multi-Tenant DPDP SaaS Platform with Customer-side DPDP Data Connector',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
        <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>DPDP Compliance Management System — Working Model Specification 2026</span>
            <span className="text-slate-400">Strict Tenant Isolation • Least-Privilege Data Connector • Tamper-Evident Audit Trail</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
