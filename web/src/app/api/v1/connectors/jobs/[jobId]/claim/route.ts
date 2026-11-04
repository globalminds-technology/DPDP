import { NextRequest, NextResponse } from 'next/server';
import { verifyConnectorRequest } from '@/server/authorization/rbac';
import { claimConnectorJob } from '@/server/services/connector-service';

export async function POST(
  req: NextRequest,
  { params }: { params: { jobId: string } }
) {
  const { connector, errorResponse } = await verifyConnectorRequest(req);
  if (errorResponse) return errorResponse;

  try {
    const claimed = await claimConnectorJob(params.jobId, connector!.id);
    return NextResponse.json({ success: true, job: claimed });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

