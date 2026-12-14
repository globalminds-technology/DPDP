import { redirect } from 'next/navigation';
import { getSession } from '@/server/auth/session';
import { prisma } from '@/server/db';

export const dynamic = 'force-dynamic';

export default async function PortalRedirectPage() {
  let targetSlug: string | null = null;

  try {
    const session = await getSession();

    if (session?.organizationSlug) {
      targetSlug = session.organizationSlug;
    } else if (session?.organizationId) {
      const org = await prisma.organization.findUnique({
        where: { id: session.organizationId },
        select: { slug: true },
      });
      if (org?.slug) {
        targetSlug = org.slug;
      }
    } else {
      const defaultOrg = await prisma.organization.findFirst({
        where: { status: 'ACTIVE' },
        select: { slug: true },
        orderBy: { createdAt: 'asc' },
      });
      if (defaultOrg?.slug) {
        targetSlug = defaultOrg.slug;
      }
    }
  } catch {
    targetSlug = null;
  }

  if (targetSlug) {
    redirect(`/portal/${targetSlug}`);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">No Organizations Registered Yet</h1>
        <p className="text-sm text-slate-600">
          Your database is currently empty. Register an organization first to open its Public Data Principal Portal.
        </p>
        <a
          href="/register"
          className="inline-block px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors"
        >
          Register Your Organization →
        </a>
      </div>
    </div>
  );
}
