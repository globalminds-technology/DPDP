import { NextRequest, NextResponse } from 'next/server';
import { verifyConnectorRequest } from '@/server/authorization/rbac';
import { submitConnectorResult } from '@/server/services/connector-service';

export async function POST(
  req: NextRequest,
  { params }: { params: { jobId: string } }
) {
  const { connector, errorResponse } = await verifyConnectorRequest(req);
  if (errorResponse) return errorResponse;

  const { status, resultMetadata, details } = await req.json();

  if (!status || !['COMPLETED', 'FAILED'].includes(status)) {
    return NextResponse.json(
      { error: "status must be 'COMPLETED' or 'FAILED'" },
      { status: 400 }
    );
  }

  try {
    const job = await submitConnectorResult(
      params.jobId,
      connector!.id,
      status,
      resultMetadata || {},
      details
    );
    return NextResponse.json({ success: true, job });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}

