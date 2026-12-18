import type { Metadata } from 'next';
import './globals.css';
import ModernAppShell from '@/components/ModernAppShell';

export const metadata: Metadata = {
  title: 'DPDP Compliance Platform | app.dpdp.ai',
  description: 'Multi-Tenant DPDP SaaS Platform with Agentic Incident Response and Customer-side Data Connector',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#f4f7f9] text-slate-900 min-h-screen antialiased">
        <ModernAppShell>{children}</ModernAppShell>
      </body>
    </html>
  );
}
