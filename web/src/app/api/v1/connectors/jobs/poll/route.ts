import { NextRequest, NextResponse } from 'next/server';
import { verifyConnectorRequest } from '@/server/authorization/rbac';
import { pollConnectorJobs } from '@/server/services/connector-service';

export async function POST(req: NextRequest) {
  const { connector, errorResponse } = await verifyConnectorRequest(req);
  if (errorResponse) return errorResponse;

  const jobs = await pollConnectorJobs(connector!.id, connector!.organizationId);

  return NextResponse.json({
    connectorId: connector!.id,
    eligibleJobsCount: jobs.length,
    jobs,
  });
}

