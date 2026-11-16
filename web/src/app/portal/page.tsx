import { redirect } from 'next/navigation';
import { getSession } from '@/server/auth/session';
import { prisma } from '@/server/db';

export const dynamic = 'force-dynamic';

export default async function PortalRedirectPage() {
  let targetSlug = 'acme-tech';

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
    targetSlug = 'acme-tech';
  }

  redirect(`/portal/${targetSlug}`);
}
