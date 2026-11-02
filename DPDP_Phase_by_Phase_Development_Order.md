# DPDP Compliance Management System — Phase-by-Phase Development Order

## Assumed technology stack
- Frontend: Next.js
- Backend API: NestJS
- Database: PostgreSQL
- ORM and migrations: Prisma
- Authentication: OIDC/SSO, with MFA support where configured
- Customer-side integration: DPDP Data Connector
- Background processing: Queue, scheduler, and worker
- Deployment: Docker

Develop and test each phase before moving to the next. Keep the connector least-privilege, explicitly allowlisted, revocable, and unable to run arbitrary SQL or shell commands.

## Phase 0 — Requirements and scope
**Goal:** Decide what the first release must do.

Tasks:
1. Confirm the nine roles and their permissions.
2. Define tenant boundaries so each organization can access only its own data.
3. Prioritize modules: authentication, tenant administration, data inventory, request management, connector management, audit trail, and reporting.
4. Define request types and their lifecycle.
5. Specify what the connector may discover or change in customer systems.
6. Define approval, verification, retention, incident, and escalation rules.
7. Identify legal/compliance decisions that require qualified review.

Deliverables: requirements document, role-permission matrix, user stories, acceptance criteria, data-flow/threat model, connector allowlist specification.

Exit criteria: scope, roles, request lifecycle, tenant model, and connector boundaries are agreed.

## Phase 1 — Development environment and repository
**Goal:** Create a repeatable local setup.

Tasks:
1. Create a Git repository and folder structure.
2. Install the supported Node.js version, package manager, Docker, and IDE.
3. Create Next.js frontend and NestJS backend applications.
4. Run PostgreSQL with Docker Compose.
5. Configure environment variables and `.env.example`; never commit real secrets.
6. Add linting, formatting, type checks, and basic tests.
7. Add a backend health endpoint and frontend landing page.
8. Add CI checks.

Deliverables: repository, project structure, setup instructions, Docker Compose, health check, CI pipeline.

Exit criteria: a developer can start frontend, backend, and database using documented steps.

## Phase 2 — Database design and tenant isolation
**Goal:** Build a safe data foundation.

Tasks:
1. Design Prisma models for Tenant, User, Membership, Role, Permission, and identity/session references.
2. Add organization settings and tenant status.
3. Add IDs, timestamps, status, and tenant ownership to tenant-scoped entities.
4. Create migrations and seed scripts.
5. Add indexes and uniqueness constraints.
6. Implement tenant-scoped service/repository patterns in NestJS.
7. Test cross-tenant reads and writes.
8. Define protection for audit events.

Deliverables: ERD, Prisma schema, migrations, seed data, tenant-isolation tests.

Exit criteria: migrations work and automated tests prove that one tenant cannot access another tenant's records.

## Phase 3 — Authentication, authorization, and user management
**Goal:** Secure the application before sensitive features.

Tasks:
1. Integrate the selected OIDC identity provider.
2. Configure SSO and MFA support as required.
3. Implement invitations, activation, suspension, and session revocation.
4. Implement backend role-based access control (RBAC).
5. Check tenant membership on every tenant-scoped API.
6. Implement initial roles: SaaS Platform Admin, Organization Admin, Privacy/Compliance Officer, and Request Handler.
7. Add protected frontend routes and role-aware navigation.
8. Test missing permissions, expired sessions, tenant mismatch, and privilege escalation.
9. Keep platform-admin access separate from tenant-admin access.

Deliverables: login/logout, user and membership management, authorization guards, role-aware UI, security tests.

Exit criteria: unauthenticated users and unauthorized cross-tenant requests are blocked.

## Phase 4 — Audit trail and security baseline
**Goal:** Make important actions traceable.

Tasks:
1. Define audit fields: actor/service identity, tenant, action, target, timestamp, outcome, correlation ID, and approval reference.
2. Record authentication and security events.
3. Record permission changes, approvals, request transitions, connector jobs, and exports.
4. Restrict audit modification/deletion.
5. Protect secrets with appropriate secret management.
6. Add rate limiting, request validation, safe errors, and security headers.
7. Define audit retention and access rules.

Deliverables: audit event model/service, restricted audit viewer, security checklist, audit coverage tests.

Exit criteria: important actions are traceable and ordinary users cannot alter audit history.

## Phase 5 — Organization administration and compliance inventory
**Goal:** Provide the tenant's administration and compliance workspace.

Tasks:
1. Build organization profile and settings.
2. Build user and role management screens.
3. Build the personal-data inventory.
4. Track processing purposes, data categories, systems, recipients, and retention periods.
5. Add compliance tasks, policies, assessments, evidence references, and remediation items.
6. Add search, filters, pagination, and authorized exports.
7. Audit changes.

Deliverables: organization admin portal, data inventory, compliance task/evidence management, basic dashboard.

Exit criteria: authorized users can manage their organization's records with tenant isolation and audit coverage.

## Phase 6 — Data Principal portal and request management
**Goal:** Track requests from intake through verified closure.

Tasks:
1. Build the request intake flow.
2. Implement identity-verification states and manual review.
3. Configure supported request types according to product policy and applicable law.
4. Implement status, deadlines, assignments, communication, and escalation.
5. Build Request Handler workspace and Data Principal status view.
6. Add Privacy/Compliance Officer review.
7. Add DPO/authorized approval for configured high-impact actions.
8. Require evidence and verification before closure.
9. Ensure a Data Principal can see only their own requests.
10. Test duplicate submissions, identity failures, deadlines, and unauthorized access.

Deliverables: request portal, handler queue, lifecycle/approval workflow, notifications, response history, audit events.

Exit criteria: a request can be submitted, verified, assigned, reviewed, approved if required, completed, and closed with evidence.

## Phase 7 — DPDP Data Connector: read-only pilot
**Goal:** Connect to customer systems without changing data.

Tasks:
1. Define connector protocol and capabilities.
2. Create a separate machine identity for each connector installation.
3. Implement secure enrollment, credential rotation, revocation, and heartbeat.
4. Configure approved systems and explicit allowlists.
5. Start with read-only discovery/search.
6. Add bounded jobs, timeouts, rate limits, retries, and idempotency.
7. Return job IDs, timestamps, status, and evidence.
8. Minimize personal data sent to SaaS.
9. Add connector logs and audit events.
10. Test offline operation, revoked credentials, malformed jobs, and allowlist violations.

Deliverables: connector service, enrollment/health UI, allowlist configuration, read-only jobs, security tests.

Exit criteria: the connector executes only approved read-only jobs and rejects unauthorized commands.

## Phase 8 — Approved actions, verification, and recovery
**Goal:** Add controlled changes only after the read-only connector is reliable.

Tasks:
1. Define a separate allowlist for each action and target system.
2. Add dry-run/preview and impact summaries.
3. Require approval for configured high-impact actions.
4. Validate tenant, requester, target scope, permissions, approval, and job expiry before execution.
5. Add idempotency and duplicate-job protection.
6. Verify results in the target system.
7. Record suitable before/after evidence without collecting unnecessary data.
8. Handle partial failures, retries, recovery, and escalation.
9. Prohibit unrestricted deletion, arbitrary SQL, and shell execution.
10. Test approval bypass, expired approvals, replayed jobs, partial failure, and target mismatch.

Deliverables: approval-gated jobs, dry-run UI, verification evidence, recovery procedures, integration/security tests.

Exit criteria: only allowed, authorized, approved, and verified jobs can change supported customer systems.

## Phase 9 — DPO, Auditor, and Incident Responder workspaces
**Goal:** Complete governance and oversight roles.

Tasks:
1. Add DPO review queues and approval decisions.
2. Enforce separation of duties where configured.
3. Add read-only auditor views and scoped report exports.
4. Add incident cases, severity, timelines, tasks, and evidence.
5. Restrict incident evidence to assigned cases and authorized roles.
6. Add escalation and post-incident review.
7. Test auditor read-only restrictions and incident case scope.

Deliverables: DPO workspace, auditor workspace, incident response workspace, permission tests.

Exit criteria: oversight roles can work without unnecessary operational privileges.

## Phase 10 — Reporting, notifications, and monitoring
**Goal:** Support everyday operation.

Tasks:
1. Build dashboards for request status, deadlines, connector health, risks, and remediation.
2. Add configurable email/in-app notifications.
3. Add authorized CSV/PDF exports with audit events.
4. Add background jobs for reminders, checks, and reports.
5. Add queue monitoring, retries, dead-letter handling, and safe cancellation.
6. Add metrics, structured logs, correlation IDs, and alerts.
7. Add safe retention/cleanup jobs.

Deliverables: dashboards, reports, notifications, worker/scheduler, monitoring and alerts.

Exit criteria: users can monitor work and operators can diagnose failures without exposing unnecessary personal data.

## Phase 11 — Testing, privacy review, and hardening
**Goal:** Validate end-to-end behavior before production.

Tasks:
1. Run unit, API integration, frontend, and end-to-end tests.
2. Test allowed and denied actions for all nine roles.
3. Test tenant isolation, IDOR, privilege escalation, session expiry, and suspension.
4. Test connector authentication, allowlists, replay protection, timeouts, and revocation.
5. Test backups, restoration, migrations, and incident procedures.
6. Scan dependencies, containers, secrets, and vulnerabilities.
7. Review data minimization, retention, logs, exports, and relevant notice/consent workflows.
8. Obtain security and legal/compliance review.
9. Test accessibility, responsiveness, and error states.

Deliverables: test reports, review findings, remediation log, release checklist.

Exit criteria: no unresolved critical security defects; key authorization, connector, recovery, and privacy tests pass.

## Phase 12 — Deployment and controlled pilot
**Goal:** Release safely to a small number of organizations.

Tasks:
1. Prepare production environments and secret management.
2. Configure TLS, database restrictions, backups, monitoring, and alerts.
3. Run migrations through a controlled release process.
4. Configure OIDC/SSO redirect URIs and MFA policies.
5. Deploy SaaS services and customer-side connector separately.
6. Start with one pilot tenant and read-only connector capabilities.
7. Monitor errors, job outcomes, support issues, and feedback.
8. Enable write-capable connector actions only after safety checks pass.
9. Document incident response, backup restoration, connector revocation, and rollback.

Deliverables: deployment configuration, operations runbook, pilot feedback, production-readiness checklist.

Exit criteria: pilot goals are met and operators can revoke a connector and recover from failure.

## Recommended MVP scope
For the first usable release, prioritize:
1. Tenant isolation and authentication.
2. SaaS Platform Admin and Organization Admin.
3. Privacy/Compliance Officer and Request Handler.
4. Data inventory and compliance records.
5. Data Principal request intake and tracking.
6. Audit trail.
7. Connector registration and health.
8. Read-only connector search/discovery.
9. Basic reports and notifications.

Do **not** start with automatic deletion or broad write access. Prove identity, tenant isolation, auditability, and read-only connector safety first.

## Development order at a glance

| Phase | Focus | Priority |
|---|---|---|
| 0 | Requirements and scope | First |
| 1 | Environment and repository | First |
| 2 | Database and tenant isolation | Before business modules |
| 3 | Authentication and authorization | Before sensitive data |
| 4 | Audit and security baseline | Before sensitive workflows |
| 5 | Organization admin and compliance inventory | MVP |
| 6 | Data Principal portal and requests | MVP |
| 7 | Read-only Data Connector | MVP pilot |
| 8 | Approval-gated connector actions | After read-only pilot |
| 9 | DPO, Auditor, Incident Responder | Governance completion |
| 10 | Reporting and monitoring | Basic MVP, then expand |
| 11 | Testing and hardening | Before release and continuously |
| 12 | Deployment and controlled pilot | Release phase |

## Recommended implementation rhythm
For each feature, work in this order: **database model → backend API → authorization tests → frontend screen → audit event → end-to-end test**. Do not build every frontend screen first and postpone backend security. Treat the connector as a separate security boundary and validate every job on both the SaaS side and the customer side.
