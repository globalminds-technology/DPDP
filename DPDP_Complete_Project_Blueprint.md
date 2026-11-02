# DPDP Compliance Management System
## Complete Project Blueprint and Development Specification

**Document purpose:** Single source of truth for the project concept, architecture, roles, modules, workflows, database design, API plan, security controls, development phases, testing, and deployment.

**Architecture decision:** The central SaaS platform uses **Next.js for both frontend and backend**. The customer-side DPDP Data Connector is a separate process deployed inside each customer's network.

**Proposed stack**
- Next.js App Router + React + TypeScript
- Next.js Route Handlers and Server Actions for server-side APIs and mutations
- PostgreSQL for central platform metadata and workflow records
- Prisma ORM and Prisma Migrate
- OIDC-compatible identity provider / authentication solution with SSO and MFA where required
- Zod or equivalent schema validation
- Separate Node.js/TypeScript or Python connector
- Queue/scheduler/worker for reliable background jobs when required
- Docker, CI/CD, structured logging, metrics, and managed secrets

> **Important compliance boundary:** This document is a software design specification, not legal advice or a claim of DPDP compliance. Confirm legal duties, deadlines, request rights, notices, consent requirements, breach procedures, retention, and evidence rules against applicable law, rules, notifications, contracts, and qualified privacy/legal advice. Avoid hard-coding legal assumptions; make policy-sensitive settings configurable.

---

# 1. Executive Summary

The DPDP Compliance Management System is a multi-tenant SaaS platform that helps organizations organize and evidence their personal-data privacy operations. It provides a central administration portal, organization workspaces, request workflows, data inventory, retention review, privacy notice and consent records where applicable, incident management, audit trails, and reporting.

A separate **DPDP Data Connector** runs inside a customer's network. It connects to explicitly approved customer data sources—such as employee databases, customer databases, HR systems, CRM systems, and other business applications—and performs only allowlisted operations authorized by the platform and the customer.

The connector is not a hidden mechanism for unrestricted access. It must be visible to customer administrators, securely configured, revocable, least-privileged, auditable, and restricted to approved sources and operations. The SaaS platform should normally receive only the minimum information needed to coordinate work and record evidence.

## 1.1 Primary objectives

1. Provide one portal for privacy and compliance operations.
2. Support multiple organizations with strict tenant isolation.
3. Manage users, roles, permissions, and organization settings.
4. Maintain a data inventory and processing-purpose mapping.
5. Coordinate Data Principal requests through defined workflows.
6. Track retention reviews and safely orchestrate approved deletion where applicable.
7. Manage privacy notice versions and consent-related records where applicable.
8. Track incidents and breach-response activities.
9. Maintain an auditable history of important actions.
10. Produce tenant-scoped operational reports and evidence.
11. Connect customer systems through a separate, controlled connector.
12. Support secure deployment, monitoring, backup, and recovery.

## 1.2 Non-goals for the first release

- Unrestricted scanning of every customer system.
- Arbitrary SQL or shell-command execution through the connector.
- Automatic production deletion without human approval and verification.
- A promise that software alone makes an organization legally compliant.
- Many independent microservices before the MVP proves the need.
- AI decisions that approve requests, delete data, or determine legal obligations without accountable human review.

---

# 2. Architecture Overview

## 2.1 High-level architecture diagram

```mermaid
flowchart LR
    ACT["Users and Roles<br/>Platform Admin / Organization Admin / Privacy Officer / Data Principal / Auditor"]
    subgraph SAAS["Central SaaS Platform — Next.js Full Stack"]
        UI["Next.js App Router UI<br/>React + TypeScript"]
        AUTH["Authentication Integration<br/>OIDC / SSO / MFA / Sessions"]
        API["Route Handlers / Server Actions"]
        AUTHZ["Server-side Authorization<br/>RBAC + Tenant Isolation"]
        MOD["Domain Modules<br/>Organizations / Inventory / Requests / Retention / Notices / Incidents / Reports"]
        CONN["Connector Orchestration Service"]
        AUD["Audit and Evidence Service"]
        ORM["Prisma ORM"]
    end
    DB[("PostgreSQL")]
    FILES[("Optional Encrypted Object Storage<br/>Evidence / Exports")]
    subgraph CUSTOMER["Customer Network"]
        AGENT["DPDP Data Connector<br/>Separate Process"]
        ADAPTERS["Allowlisted Source Adapters"]
        SOURCES[("Employee DB / Customer DB / HR / CRM / Other Approved Apps")]
    end
    ACT --> UI --> API
    API --> AUTH
    API --> AUTHZ --> MOD
    MOD --> ORM <--> DB
    MOD --> CONN
    MOD --> AUD --> DB
    AUD --> FILES
    CONN <-->|"Authenticated HTTPS jobs and results"| AGENT
    AGENT --> ADAPTERS <--> SOURCES
```

## 2.2 Main architectural components

### A. Next.js SaaS application
Responsibilities:
- Web pages and interactive UI.
- Platform administration and organization workspaces.
- Authentication integration and session-aware rendering.
- API endpoints using Route Handlers.
- Server-side mutations using Server Actions where suitable.
- Input validation and business rules.
- Tenant-aware authorization.
- Database access through server-only Prisma modules.
- Workflow orchestration and notifications.
- Audit-event creation and report generation.

### B. PostgreSQL
Stores central operational metadata, including:
- Organizations and memberships.
- Source registrations and data inventory.
- Request and workflow records.
- Retention policies and review outcomes.
- Notice and consent-related event metadata.
- Connector instances and job statuses.
- Incident records.
- Audit events and report metadata.

Do not copy entire customer source databases into the SaaS database by default. Minimize personal data stored centrally.

### C. DPDP Data Connector
Runs inside the customer's network as a separate service. Responsibilities:
- Authenticate to the SaaS platform using a revocable machine identity.
- Poll for authorized jobs or receive jobs through an approved secure mechanism.
- Validate job signature/identity, source, operation, scope, and limits.
- Connect only to allowlisted customer sources.
- Use least-privilege credentials.
- Perform approved operations.
- Return minimum necessary results and status.
- Record local operational logs while avoiding sensitive payloads.
- Support health checks, revocation, safe retries, and version management.

The connector must not execute arbitrary SQL, shell commands, or user-supplied code. Customer administrators must be able to configure and disable it.

### D. Identity provider
Prefer a reviewed OIDC-compatible identity provider for enterprise SSO and MFA. Do not create a custom identity system unless there is a justified requirement and security expertise.

### E. Background jobs
Use a reliable scheduler, queue, or worker for:
- Scheduled retention reviews.
- Connector polling where applicable.
- Long-running connector jobs.
- Notifications and retry handling.
- Large report generation.
- Reconciliation and monitoring tasks.

Do not depend on a short-lived Next.js request handler to finish long-running or destructive operations.

### F. Optional object storage
Use encrypted object storage for generated evidence files or exports only when needed. Store references, hashes, access policies, and retention metadata in PostgreSQL. Apply short-lived access links and tenant authorization.

---

# 3. Users, Roles, and Permissions

The system contains human users and machine identities. Roles should be configurable, and permissions must be enforced by the backend—not only by hiding UI controls.

## 3.1 Roles

| Role | Purpose | Typical permissions |
|---|---|---|
| SaaS Platform Admin | Operates the SaaS platform | Manage platform settings, tenant lifecycle, service health, support access controls |
| Organization Admin | Manages one customer organization | Manage organization profile, members, source registrations, connector enrollment |
| Privacy / Compliance Officer | Operates privacy workflows | Manage inventory, requests, retention reviews, notices, incidents, reports according to policy |
| Request Handler | Processes assigned requests | View and update assigned requests, create tasks, submit results |
| Data Principal | Submits and tracks their own requests | Submit requests, provide required information, view permitted status and communications |
| Auditor / Read-only Reviewer | Reviews records and evidence | Read authorized records and audit reports; no routine mutation |
| Connector Service Identity | Represents a connector process | Poll assigned jobs, submit job status/results, access only connector endpoints |
| Incident Responder | Handles restricted incidents | Access assigned incident records and response tasks |

A person may have more than one role if organizational policy allows it. Platform support access to customer records should be exceptional, time-limited, approved, and audited.

## 3.2 Authorization principles

- Every tenant-owned record must be scoped to an organization.
- The authenticated identity and membership determine tenant access.
- Never trust a `tenantId` or `organizationId` supplied by the browser without server-side validation.
- Every Route Handler and Server Action must authenticate and authorize mutations.
- Repository/data-access functions should require an authorized tenant context.
- Use least privilege and deny access by default.
- Audit privileged actions and exports.
- Use additional PostgreSQL Row-Level Security if appropriate, as defense in depth rather than a substitute for application authorization.

---

# 4. Functional Modules

## 4.1 Authentication and Access Management
- Login/logout and session management.
- SSO/MFA integration according to deployment requirements.
- Organization membership.
- Role and permission assignment.
- Account disablement and session revocation.
- Platform support-access controls.
- Security event logging.

## 4.2 Organization Management
- Create and configure organization/tenant.
- Manage organization profile and operational settings.
- Invite, disable, and remove members.
- Assign roles and review membership.
- Configure notification preferences.
- View organization activity and connector status.

## 4.3 Data Inventory and Purpose Management
- Register data sources and business systems.
- Record source owner and technical contact.
- Record data categories, processing purposes, business owner, and review dates.
- Record inventory status and confidence/completeness.
- Map inventory items to requests, retention policies, and notices where relevant.
- Keep the SaaS inventory to minimum necessary metadata.

## 4.4 Privacy Notice and Consent Management
- Create and version privacy notices.
- Track language, status, publication date, and owner.
- Preserve published versions.
- Record notice presentation and consent-related events where applicable.
- Record withdrawal or preference changes where applicable.
- Link relevant records to processing purpose and notice version.
- Do not assume consent is the legal basis for every processing activity.

## 4.5 Data Principal Request Management
- Submit requests and generate reference numbers.
- Track request category, received date, status, assigned owner, and due date where applicable.
- Track identity-verification status without exposing sensitive evidence unnecessarily.
- Assign tasks and reviewers.
- Require approval for configured actions.
- Map requests to relevant inventory items and source systems.
- Trigger approved connector jobs.
- Record communications, decisions, results, and closure verification.
- Support escalation and overdue views.

## 4.6 Retention Management
- Define retention policies and review intervals.
- Assign policy owners.
- Identify items due for review.
- Record exceptions and legal holds.
- Preview potential actions through dry-run mode.
- Require approval before destructive actions.
- Trigger narrowly scoped connector operations.
- Record verification and unresolved exceptions.
- Document limits involving backups, replicas, archives, and downstream systems.

## 4.7 Connector Management
- Enroll and revoke connector instances.
- Display connector version, health, last-seen time, and capabilities.
- Register approved source adapters.
- Maintain source and operation allowlists.
- Create, assign, monitor, retry, cancel, and review jobs.
- Prevent duplicate execution and unauthorized job changes.
- Store status and evidence metadata.
- Keep source credentials in the customer environment wherever possible.

## 4.8 Incident and Breach Management
- Register suspected or confirmed incidents.
- Assign severity and incident owner.
- Record discovery time, affected systems/categories, and status.
- Maintain a timeline of actions and decisions.
- Store evidence references with access controls.
- Track escalation and notification assessment/actions.
- Record containment, remediation, review, and closure.
- Treat a connector error as a possible signal, not automatically a confirmed breach.

## 4.9 Audit and Evidence
- Record important security and business actions.
- Include actor/service identity, tenant, action, target, time, outcome, and correlation ID.
- Record approval decisions and workflow transitions.
- Audit report exports and privileged support access.
- Restrict modification and deletion of audit history.
- Avoid logging passwords, access tokens, secrets, or unnecessary personal data.
- Provide searchable, permission-scoped audit views.

## 4.10 Reporting and Analytics
- Request volumes, statuses, and overdue items.
- Inventory coverage and review dates.
- Retention review status.
- Connector health and job outcomes.
- Incident metrics.
- Audit event search and evidence export.
- Tenant-scoped reports and controlled downloads.
- Clearly distinguish operational metrics from legal conclusions.

---

# 5. End-to-End Workflows

## 5.1 Organization onboarding

```mermaid
flowchart TD
    A["Platform Admin creates organization"] --> B["Organization record and tenant settings"]
    B --> C["Organization Admin invited"]
    C --> D["Admin signs in and verifies access"]
    D --> E["Configure members, roles, and settings"]
    E --> F["Register approved data sources"]
    F --> G["Enroll customer-side connector"]
    G --> H["Run connector health check"]
    H --> I{"Health check passed?"}
    I -- No --> J["Show error and troubleshoot"]
    J --> H
    I -- Yes --> K["Run read-only test job"]
    K --> L{"Test approved and successful?"}
    L -- No --> M["Review source permissions and configuration"]
    M --> K
    L -- Yes --> N["Organization ready for controlled workflows"]
```

## 5.2 Connector job lifecycle

```mermaid
flowchart TD
    A["Authorized user/workflow requests operation"] --> B["Backend validates role, tenant, source, and purpose"]
    B --> C{"Approval required?"}
    C -- Yes --> D["Approval queue"]
    D --> E{"Approved?"}
    E -- No --> X["Reject and audit"]
    E -- Yes --> F["Create scoped job"]
    C -- No --> F
    F --> G["Connector polls over authenticated HTTPS"]
    G --> H["Connector validates identity, scope, allowlist, limits"]
    H --> I{"Valid job?"}
    I -- No --> J["Reject job and report safe error"]
    I -- Yes --> K["Execute permitted operation"]
    K --> L["Submit minimal result and status"]
    L --> M["Verify outcome where required"]
    M --> N["Record audit evidence and update workflow"]
```

## 5.3 Data Principal request workflow

```mermaid
flowchart TD
    A["Requester submits request"] --> B["Create reference and timestamp"]
    B --> C["Identity verification process"]
    C --> D{"Verification outcome"}
    D -- Needs more information --> E["Request more information / hold"]
    E --> C
    D -- Not verified --> F["Review or close under approved policy"]
    D -- Verified --> G["Privacy Officer reviews scope"]
    G --> H["Map request to inventory and systems"]
    H --> I["Create tasks and approvals"]
    I --> J{"Approval required and granted?"}
    J -- No --> K["Wait, reject, or escalate"]
    J -- Yes / Not required --> L["Create scoped connector job if needed"]
    L --> M["Execute and collect result"]
    M --> N["Verify result and exceptions"]
    N --> O["Communicate outcome"]
    O --> P["Close request and retain audit evidence"]
```

## 5.4 Retention and deletion workflow

```mermaid
flowchart TD
    A["Scheduled retention review"] --> B["Find records/items due for review"]
    B --> C["Check policy, legal hold, exceptions, and scope"]
    C --> D["Dry-run / preview affected scope"]
    D --> E["Privacy or authorized owner reviews"]
    E --> F{"Approved?"}
    F -- No --> G["Record rejection/exception"]
    F -- Yes --> H["Create narrowly scoped deletion job"]
    H --> I["Connector validates operation and target"]
    I --> J["Execute approved operation"]
    J --> K["Verify result"]
    K --> L{"Verified within stated scope?"}
    L -- Yes --> M["Record evidence and close review"]
    L -- No --> N["Keep open, report partial failure, investigate"]
```

Deletion should be disabled by default during early development. The system must not claim that all copies are deleted unless backups, replicas, archives, and downstream systems have actually been addressed.

## 5.5 Incident workflow

```mermaid
flowchart TD
    A["Incident reported or alert received"] --> B["Create incident record"]
    B --> C["Triage severity and assign owner"]
    C --> D["Investigate and preserve evidence"]
    D --> E["Containment and response actions"]
    E --> F["Assess required escalation/notifications"]
    F --> G["Remediate and verify"]
    G --> H["Review timeline and lessons learned"]
    H --> I["Authorized closure"]
```

---

# 6. Recommended User Interface / Pages

## 6.1 Public and identity pages
- Login.
- Logout/session-expired.
- Access denied.
- Request submission.
- Request status lookup or authenticated request history.

## 6.2 Platform Admin portal
- Platform overview.
- Organizations/tenants.
- Tenant status and plan/configuration if applicable.
- Platform users and administrative roles.
- Connector service health overview (metadata only).
- Platform audit/security events.
- System configuration and feature flags.

## 6.3 Organization Admin portal
- Organization dashboard.
- Members and roles.
- Organization settings.
- Data sources.
- Connector enrollment and health.
- Inventory and purposes.
- Audit activity for the organization.

## 6.4 Privacy/Compliance workspace
- Compliance overview.
- Data inventory.
- Data Principal requests.
- Request queue and approvals.
- Retention policies and reviews.
- Privacy notices and consent-related records.
- Incidents and evidence.
- Reports and exports.

## 6.5 Data Principal pages
- Submit a request.
- View own requests and statuses.
- Provide requested additional information.
- View permitted communications and final response.

## 6.6 Auditor pages
- Read-only audit search.
- Workflow history.
- Approval evidence.
- Reports and exports permitted by policy.

UI visibility is not security. Each page's data query and each mutation must independently enforce authorization on the server.

---

# 7. Next.js Application Structure

Suggested monorepo layout:

```text
dpdp-compliance-platform/
├── web/
│   ├── src/
│   │   ├── app/
│   │   │   ├── (public)/
│   │   │   ├── (platform)/
│   │   │   ├── (organization)/
│   │   │   ├── (principal)/
│   │   │   └── api/v1/
│   │   ├── components/
│   │   ├── server/
│   │   │   ├── auth/
│   │   │   ├── authorization/
│   │   │   ├── services/
│   │   │   ├── repositories/
│   │   │   ├── audit/
│   │   │   ├── connector/
│   │   │   ├── notifications/
│   │   │   └── reports/
│   │   ├── lib/
│   │   └── types/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── tests/
│   ├── public/
│   ├── .env.example
│   └── package.json
├── connector/
│   ├── src/
│   ├── adapters/
│   ├── tests/
│   ├── config/
│   └── README.md
├── docs/
│   ├── architecture.md
│   ├── project-specification.md
│   ├── api-contracts.md
│   ├── database-design.md
│   ├── security-model.md
│   ├── connector-installation.md
│   └── operations-runbook.md
├── deployment/
│   ├── docker/
│   ├── staging/
│   └── production/
├── .gitignore
└── README.md
```

## 7.1 Next.js implementation rules
- Use App Router and TypeScript.
- Keep Prisma, database access, secrets, and privileged services in server-only modules.
- Use Route Handlers for stable HTTP APIs, especially connector endpoints and integrations.
- Use Server Actions for appropriate UI-bound mutations, with full authorization and validation.
- Validate all untrusted input using a schema.
- Do not expose secrets through `NEXT_PUBLIC_` variables.
- Treat every Route Handler and Server Action as an exposed endpoint.
- Avoid making database access directly from Client Components.
- Use a consistent error format and correlation IDs.
- Keep domain logic in service modules, not inside large page components.

---

# 8. Database Design — Logical Model

The following are suggested logical entities. Final fields, relationships, indexes, and constraints should be designed before migrations are committed. Use UUID or another consistent opaque identifier strategy.

## 8.1 Identity and tenancy

### `Organization`
- `id`
- `name`
- `status`
- `createdAt`
- `updatedAt`
- organization configuration fields

### `UserIdentity`
- `id`
- `identityProviderSubject`
- `email` or approved identifier
- `displayName`
- `status`
- `createdAt`
- `lastLoginAt`

Store only the identity information needed by the product. The identity provider should handle credentials where possible.

### `OrganizationMembership`
- `id`
- `organizationId`
- `userIdentityId`
- `status`
- `createdAt`

### `Role`, `Permission`, `RolePermission`, `MembershipRole`
Represent the roles and permissions granted to each user in each tenant. Avoid relying only on a global role when a user may have different roles across organizations.

## 8.2 Inventory and connector

### `DataSource`
- `id`
- `organizationId`
- `name`
- `sourceType`
- `owner`
- `status`
- `createdAt`
- `updatedAt`

Do not store raw source credentials in this table.

### `ConnectorInstance`
- `id`
- `organizationId`
- `name`
- `version`
- `status`
- `lastSeenAt`
- `revokedAt`

Store a secure credential reference or hashed token representation as appropriate; do not store reusable secrets in plaintext.

### `ConnectorJob`
- `id`
- `organizationId`
- `connectorInstanceId`
- `dataSourceId`
- `jobType`
- `status`
- `scopeDescriptor`
- `requestedBy`
- `approvalId` if applicable
- `idempotencyKey`
- `createdAt`
- `startedAt`
- `completedAt`
- safe result metadata

### `ConnectorJobEvent`
- `id`
- `jobId`
- `eventType`
- `occurredAt`
- `correlationId`
- safe details

### `DataInventoryItem`
- `id`
- `organizationId`
- `dataSourceId`
- `name`
- `dataCategory`
- `purposeId`
- `owner`
- `reviewDate`
- `status`

### `ProcessingPurpose`
- `id`
- `organizationId`
- `name`
- `description`
- `owner`
- `status`

## 8.3 Request workflow

### `DataPrincipalRequest`
- `id`
- `organizationId`
- `referenceNumber`
- `requestType`
- `status`
- `receivedAt`
- `assignedTo`
- `dueAt` if applicable
- `verificationStatus`
- `closedAt`

Keep sensitive requester data to the minimum necessary and restrict access.

### `RequestTask`
- `id`
- `requestId`
- `title`
- `status`
- `assignedTo`
- `dueAt`
- `completedAt`

### `RequestApproval`
- `id`
- `organizationId`
- `targetType`
- `targetId`
- `requestedBy`
- `decision`
- `decidedBy`
- `decisionAt`
- `reason`

Ensure approval records cannot be forged or silently changed by the requester.

### `RequestCommunication`
- `id`
- `requestId`
- `channel`
- `direction`
- `status`
- `sentAt`
- safe metadata

### `RequestStatusEvent`
- `id`
- `requestId`
- `fromStatus`
- `toStatus`
- `actorId`
- `occurredAt`
- `reason`

## 8.4 Retention and deletion

### `RetentionPolicy`
- `id`
- `organizationId`
- `name`
- `scope`
- `reviewInterval`
- `status`
- `ownerId`

### `RetentionReview`
- `id`
- `policyId`
- `status`
- `startedAt`
- `completedAt`
- `reviewedBy`
- summary metadata

### `RetentionException`
- `id`
- `organizationId`
- `policyId`
- `reason`
- `status`
- `approvedBy`
- expiry/review date as needed

### `DeletionVerification`
- `id`
- `organizationId`
- `connectorJobId`
- `verificationStatus`
- `verificationMethod`
- `verifiedAt`
- `limitations`
- `verifiedBy`

## 8.5 Notice and consent-related records

### `PrivacyNotice`
- `id`
- `organizationId`
- `name`
- `language`
- `status`

### `NoticePublication`
- `id`
- `noticeId`
- `version`
- `publishedAt`
- `contentReference` or controlled content
- `contentHash`

### `ConsentRecord` / `ConsentEvent`
- `id`
- `organizationId`
- subject reference or pseudonymous identifier
- `purposeId`
- `noticePublicationId`
- `eventType`
- `occurredAt`
- source metadata

Use only when relevant to the organization's processing and legal basis. Protect subject identifiers and avoid unnecessary copies of personal data.

## 8.6 Incident, audit, and reporting

### `Incident`
- `id`
- `organizationId`
- `referenceNumber`
- `severity`
- `status`
- `discoveredAt`
- `ownerId`
- `closedAt`

### `IncidentEvent`
- `id`
- `incidentId`
- `actorId`
- `eventType`
- `occurredAt`
- safe details

### `IncidentEvidence`
- `id`
- `incidentId`
- `storageReference`
- `contentHash`
- `createdAt`
- access classification

### `AuditEvent`
- `id`
- `organizationId` where applicable
- `actorType`
- `actorId`
- `action`
- `targetType`
- `targetId`
- `occurredAt`
- `outcome`
- `correlationId`
- safe metadata

### Optional `ReportJob`, `ReportExport`, `EvidenceRecord`
Track asynchronous report generation, download/export access, and evidence references.

## 8.7 Database rules
- Use foreign keys and appropriate unique constraints.
- Add indexes for tenant ID, status, dates, reference numbers, and common filters.
- Use migrations rather than manual production schema changes.
- Keep audit records protected from ordinary mutation.
- Define retention rules for the platform's own records.
- Do not use one database table as a replacement for access-control logic.
- Consider PostgreSQL Row-Level Security as defense in depth after the authorization model is tested.
- Decide whether a record should be hard-deleted, soft-deleted, anonymized, or retained based on approved requirements.

---

# 9. API Design

Use a versioned API prefix such as `/api/v1`. Define request/response schemas and document status codes. The list below is a starting contract, not a complete OpenAPI specification.

## 9.1 Identity and organizations
- `GET /api/v1/me` — current authenticated identity and permitted organization memberships.
- `GET /api/v1/organizations` — list organizations visible to caller.
- `POST /api/v1/organizations` — create organization, platform-admin permission.
- `GET /api/v1/organizations/:organizationId` — read authorized organization.
- `PATCH /api/v1/organizations/:organizationId` — update allowed settings.
- `GET /api/v1/organizations/:organizationId/members`
- `POST /api/v1/organizations/:organizationId/members`
- `PATCH /api/v1/organizations/:organizationId/members/:membershipId`

## 9.2 Inventory and sources
- `GET /api/v1/data-sources`
- `POST /api/v1/data-sources`
- `GET /api/v1/data-sources/:id`
- `PATCH /api/v1/data-sources/:id`
- `GET /api/v1/inventory`
- `POST /api/v1/inventory`
- `PATCH /api/v1/inventory/:id`
- `GET /api/v1/processing-purposes`
- `POST /api/v1/processing-purposes`

All list queries must apply server-side tenant scope, pagination, and permitted filters.

## 9.3 Connector endpoints
- `POST /api/v1/connectors/enroll` — secure, controlled enrollment.
- `POST /api/v1/connectors/heartbeat` — connector health.
- `POST /api/v1/connectors/jobs/poll` — connector polls eligible jobs.
- `POST /api/v1/connectors/jobs/:jobId/claim` — atomically claim job if required.
- `POST /api/v1/connectors/jobs/:jobId/result` — submit status and minimal results.
- `POST /api/v1/connectors/jobs/:jobId/events` — safe operational events.
- `POST /api/v1/connectors/revoke` — authorized revocation workflow.

Use machine authentication, request validation, replay protection where appropriate, rate limits, job scoping, idempotency, and safe error responses. Never accept arbitrary SQL or commands from the platform UI.

## 9.4 Requests
- `GET /api/v1/requests`
- `POST /api/v1/requests`
- `GET /api/v1/requests/:id`
- `PATCH /api/v1/requests/:id`
- `POST /api/v1/requests/:id/tasks`
- `POST /api/v1/requests/:id/approvals`
- `POST /api/v1/requests/:id/communications`
- `POST /api/v1/requests/:id/close`

Enforce allowed status transitions and ensure callers see only authorized records.

## 9.5 Retention
- `GET /api/v1/retention-policies`
- `POST /api/v1/retention-policies`
- `POST /api/v1/retention-policies/:id/reviews`
- `POST /api/v1/retention-reviews/:id/dry-run`
- `POST /api/v1/retention-reviews/:id/approvals`
- `POST /api/v1/retention-reviews/:id/execute`
- `GET /api/v1/deletion-verifications/:id`

The execute endpoint must enforce all approvals, source allowlists, scope limits, legal holds/exceptions, and audit requirements. It must not be available to ordinary users.

## 9.6 Notices and consent-related records
- `GET /api/v1/notices`
- `POST /api/v1/notices`
- `POST /api/v1/notices/:id/publications`
- `GET /api/v1/consent-events` — only for authorized roles and applicable use cases.
- `POST /api/v1/consent-events` — validated event capture.

## 9.7 Incidents and reporting
- `GET /api/v1/incidents`
- `POST /api/v1/incidents`
- `GET /api/v1/incidents/:id`
- `POST /api/v1/incidents/:id/events`
- `POST /api/v1/incidents/:id/actions`
- `POST /api/v1/incidents/:id/close`
- `GET /api/v1/reports/overview`
- `POST /api/v1/reports/exports`
- `GET /api/v1/audit-events`

## 9.8 API conventions
- Use consistent JSON error shapes and appropriate HTTP status codes.
- Validate all query parameters and request bodies.
- Apply pagination and maximum page sizes.
- Use idempotency keys for retryable job creation and sensitive operations.
- Include correlation IDs in logs and job records.
- Never expose stack traces, secrets, or internal connection details in API errors.
- Document rate limits, permissions, and workflow preconditions.

---

# 10. Security and Privacy Requirements

## 10.1 Authentication and authorization
- Use a reviewed identity solution.
- Require MFA for privileged roles where appropriate.
- Use secure cookies, appropriate session expiry, and revocation.
- Enforce authorization on the server for every protected operation.
- Prevent insecure direct object references and cross-tenant leakage.
- Apply least privilege to humans, services, and database users.

## 10.2 Connector security
- Keep the connector inside the customer network.
- Prefer outbound authenticated HTTPS to avoid opening inbound customer-network ports.
- Use revocable machine credentials and rotate them.
- Restrict source hosts, ports, database schemas, tables, and operations.
- Use read-only source credentials for the MVP.
- Apply strict job size, duration, result-size, and retry limits.
- Never execute arbitrary SQL, shell commands, scripts, or code supplied by users.
- Verify that a job belongs to the authenticated connector and organization.
- Record local and central status without logging sensitive payloads.
- Support emergency revocation and connector update policy.

## 10.3 Data minimization
- Collect only fields required for the workflow.
- Prefer references, counts, statuses, and evidence metadata over raw records.
- Redact or pseudonymize identifiers where feasible.
- Restrict exports and apply expiration.
- Define platform-side retention for requests, logs, reports, and evidence.
- Avoid sending customer source data to analytics or AI services without explicit approval and a reviewed data-flow design.

## 10.4 Audit integrity
- Audit login/security events, role changes, approvals, connector jobs, destructive actions, exports, and privileged access.
- Protect audit records from normal user edits.
- Restrict who can query and export audit history.
- Use timestamps consistently and record outcomes.
- Avoid storing secrets or excessive personal data in audit metadata.

## 10.5 Application security
- Validate input on the server.
- Use rate limiting and abuse controls.
- Apply CSRF/session protections appropriate to the authentication design.
- Configure secure headers and transport encryption.
- Scan dependencies and secrets.
- Review file uploads, exports, and generated download links.
- Keep production secrets out of source control and browser bundles.
- Test authorization at both API and data-access levels.

---

# 11. Non-functional Requirements

| Area | Requirement |
|---|---|
| Security | Tenant isolation, least privilege, secure secret handling, audited sensitive actions |
| Availability | Defined service objectives and monitoring appropriate to deployment |
| Performance | Pagination, indexed queries, bounded exports, job queues for long work |
| Scalability | Modular domain design; scale app, database, and workers when measured need arises |
| Reliability | Retry limits, idempotency, timeouts, partial-failure handling |
| Recoverability | Tested backups, restore procedure, defined RPO/RTO |
| Observability | Structured logs, correlation IDs, metrics, health checks, alerts |
| Maintainability | TypeScript types, service boundaries, migrations, code review, automated tests |
| Accessibility | Keyboard support, labels, contrast, accessible status/error messages |
| Usability | Clear roles, statuses, approvals, errors, and workflow history |
| Privacy | Data minimization, purpose limitation, controlled access, documented retention |
| Auditability | Traceable actor, action, target, timestamp, outcome, and approval evidence |

Set measurable targets during requirements work rather than assuming universal values.

---

# 12. Development Plan — Phase by Phase

## Phase 0 — Requirements and setup
**Build:** Requirements, role matrix, workflow definitions, risk register, repository, environment files, architecture docs.  
**Test/exit:** Local setup documented, scope agreed, no secrets committed.

## Phase 1 — Next.js foundation
**Build:** App Router, TypeScript, layouts, page shells, validation, logging conventions, test tooling.  
**Test/exit:** Build and type-check pass; server-only boundaries established.

## Phase 2 — Authentication and tenancy
**Build:** Login integration, organization membership, RBAC, access-denied handling, admin user management.  
**Test/exit:** Automated cross-tenant and role-authorization tests pass.

## Phase 3 — Database and audit
**Build:** PostgreSQL, Prisma schema/migrations, audit event service, health checks, backup plan.  
**Test/exit:** Migrations are repeatable and backup restoration has been tested.

## Phase 4 — Inventory and connector MVP
**Build:** Source registration, inventory, connector enrollment, health checks, read-only jobs, result reporting.  
**Test/exit:** Test connector completes authorized read-only jobs and rejects unauthorized operations.

## Phase 5 — Request workflow
**Build:** Intake, reference number, verification status, assignment, approvals, communication, closure.  
**Test/exit:** Request lifecycle works with permissions, status validation, and audit events.

## Phase 6 — Retention and controlled deletion
**Build:** Policies, review queue, dry-run, legal-hold/exception checks, approvals, connector execution, verification.  
**Test/exit:** Destructive operations remain disabled until tests, approvals, and recovery controls pass.

## Phase 7 — Notices and consent-related records
**Build:** Versioned notices, publication history, relevant event capture, purpose links.  
**Test/exit:** Versions and events are traceable and tenant-scoped.

## Phase 8 — Incident management
**Build:** Incident intake, severity, owner, timeline, actions, evidence references, escalation, closure.  
**Test/exit:** Restricted access and incident history tests pass.

## Phase 9 — Reports and dashboard
**Build:** Operational metrics, filters, audit search, exports, export auditing.  
**Test/exit:** Numbers reconcile to source data and exports enforce tenant permissions.

## Phase 10 — Production hardening and pilot
**Build:** CI/CD, dependency and secret scanning, security testing, monitoring, backups, runbooks, pilot.  
**Test/exit:** Critical issues resolved or formally accepted, restore tested, ownership and release sign-off documented.

---

# 13. Testing Strategy

## 13.1 Unit tests
Test:
- Validation schemas.
- Permission and status-transition logic.
- Request and retention business rules.
- Connector job scope validation.
- Audit-event creation.
- Report calculations.

## 13.2 Integration tests
Test:
- Prisma with a test PostgreSQL database.
- Migrations and constraints.
- Route Handlers and Server Actions.
- Authentication integration using test identities.
- Connector API authentication and job lifecycle.
- Notifications and object-storage permissions where used.

## 13.3 Security tests
Test:
- Tenant A cannot access Tenant B data.
- Role escalation is blocked.
- Direct object references are authorized.
- Forged organization IDs are rejected.
- Revoked connector credentials are rejected.
- Connector cannot access unapproved sources or operations.
- Missing approval prevents destructive work.
- Sensitive exports are permission-checked and audited.
- Secrets and personal data do not leak through errors or logs.

## 13.4 End-to-end tests
Minimum scenarios:
1. Platform Admin creates an organization.
2. Organization Admin signs in and adds a member.
3. Organization registers a test source and enrolls connector.
4. Connector completes a read-only job.
5. Privacy Officer creates and assigns a request.
6. Request proceeds through required review and verification.
7. Retention dry-run finds candidates without deleting them.
8. Approval-gated test deletion runs only in a disposable test source.
9. Incident is created and closed through required review.
10. Authorized report is generated and export is audited.

## 13.5 Release gates
- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] End-to-end critical flows pass.
- [ ] Tenant-isolation tests pass.
- [ ] Lint and type checks pass.
- [ ] Production build succeeds.
- [ ] Dependency and secret scans reviewed.
- [ ] Backup restoration tested.
- [ ] Known risks documented.
- [ ] Security/privacy review completed for pilot scope.

---

# 14. Deployment and Operations

## 14.1 Environments
Maintain separate development, staging, and production environments. Use separate credentials and databases. Do not use production personal data in development unless explicitly approved and protected.

## 14.2 Deployment components
- Next.js application hosting.
- PostgreSQL database.
- Identity provider.
- Secrets manager.
- Monitoring and error reporting.
- Optional encrypted object storage.
- Scheduler/queue/worker where needed.
- Customer-side connector deployment and update process.

## 14.3 Configuration
- Use environment variables for configuration, with secrets stored in the host's secret manager.
- Keep `.env` out of Git.
- Provide `.env.example` containing placeholder values only.
- Validate required variables at startup.
- Never expose server secrets with `NEXT_PUBLIC_` prefixes.
- Use database connection pooling where required by hosting.

## 14.4 Operations runbooks
Create runbooks for:
- Deploy and rollback.
- Database migration.
- Backup and restore.
- Identity provider outage.
- Connector offline/revocation.
- Queue backlog and repeated failures.
- Suspected security incident.
- Failed or partial deletion.
- Evidence/export access issue.
- Credential rotation.

## 14.5 Production readiness
- Define service objectives, RPO, and RTO.
- Monitor application errors, database health, connector heartbeat, job failures, and queue backlog.
- Alert an accountable operator for critical failures.
- Test restore and rollback.
- Pilot with one or a small number of test organizations before broader release.

---

# 15. Suggested Project Schedule

Illustrative only; adjust based on developer experience, source-system complexity, deployment, and review requirements.

| Week | Focus | Result |
|---|---|---|
| 1 | Requirements and architecture | Scope, roles, workflow diagrams, repo |
| 2 | Next.js foundation | App shell, configuration, tests |
| 3 | Authentication and tenant isolation | Login, memberships, RBAC |
| 4 | Database and audit | Prisma models, migrations, audit service |
| 5–6 | Inventory and connector | Read-only connector MVP |
| 7–8 | Request management | Intake, assignment, workflow, audit |
| 9–10 | Retention controls | Dry-run, approval, test verification |
| 11 | Notices/consent records | Versioning and event history |
| 12 | Incidents | Incident timeline and evidence |
| 13 | Reporting | Dashboard and controlled exports |
| 14+ | Hardening and pilot | Security tests, runbooks, release review |

Do not skip authorization, connector safety, or recovery controls to meet a target date.

---

# 16. MVP Acceptance Criteria

The MVP is ready for a controlled pilot only when all of the following are true:

- [ ] A user can authenticate using the selected identity solution.
- [ ] Organization membership and roles are enforced on the server.
- [ ] Cross-tenant access tests pass.
- [ ] PostgreSQL migrations run from a clean database.
- [ ] Sensitive operations create audit events.
- [ ] Organization Admin can register a test data source.
- [ ] Connector can enroll, report health, and perform a read-only test job.
- [ ] Connector rejects revoked identities, unknown sources, and unapproved operations.
- [ ] A request can be submitted, assigned, reviewed, and tracked.
- [ ] Request completion requires configured verification.
- [ ] Retention review can run in dry-run mode.
- [ ] Production deletion remains disabled until its dedicated safety gate passes.
- [ ] Incident records are restricted by role and tenant.
- [ ] Reports and exports enforce tenant permissions.
- [ ] Logs do not expose secrets.
- [ ] Backups can be restored in a test environment.
- [ ] Deployment and incident runbooks exist.

---

# 17. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Cross-tenant data leak | Critical privacy/security issue | Central authorization helpers, tenant-aware repositories, automated isolation tests, optional RLS |
| Connector overreach | Customer system compromise | Source/operation allowlists, least privilege, read-only MVP, revocation |
| Unsafe deletion | Irreversible data loss | Dry-run, legal-hold checks, dual approval, scope limits, test source, verification |
| Secrets leakage | Unauthorized access | Secret manager, `.gitignore`, secret scans, rotation, server-only code |
| Long-running task failure | Incomplete workflows | Queue/worker, idempotency, retries, timeouts, reconciliation |
| Misleading compliance dashboard | Incorrect operational decisions | Defined metric calculations, data-quality indicators, clear limitations |
| Audit tampering | Weak evidence | Restricted database permissions, append-oriented events, export controls |
| Overly complex architecture | Delayed MVP | Start with modular Next.js and one PostgreSQL database |
| Incomplete source coverage | Missed records or actions | Inventory coverage status, connector capability map, explicit limitations |
| Legal rules change | Outdated workflow | Configurable policies, versioned configuration, qualified review |

---

# 18. Decisions to Confirm Before Implementation

Record decisions in the project documentation before building the related phase:

1. Which identity provider will be used?
2. Which hosting provider and PostgreSQL deployment will be used?
3. Which source system will the first connector support?
4. Will the connector be Node.js/TypeScript or Python?
5. Which request categories are in the MVP?
6. Which actions require dual approval?
7. Which personal data must never leave the customer network?
8. What evidence can be stored centrally, and for how long?
9. Which notification channels are approved?
10. What backup, recovery, and service availability targets are required?
11. Is object storage needed for evidence and exports?
12. Which operations are explicitly out of scope for the first release?

Do not invent answers to these decisions; document the selected choices and their owners.

---

# 19. Final Architecture Recommendation

For the first version, use a **modular monolith** for the central platform:

- **Next.js:** Both frontend and backend.
- **React + TypeScript:** User interface.
- **Route Handlers / Server Actions:** API and server-side mutations.
- **Server-only domain services:** Business rules, authorization, orchestration, audit.
- **Prisma + PostgreSQL:** Central operational data.
- **Identity provider:** Authentication, SSO, MFA as required.
- **Separate customer-side connector:** Controlled source access within the customer network.
- **Queue/scheduler/worker:** Reliable long-running and scheduled tasks when needed.
- **Object storage:** Optional encrypted evidence/export storage.

Keep modules separated in code, but do not split everything into microservices before there is a measured need. The connector must be independently secured and must not provide unrestricted access to customer systems. Build tenant security first, start with read-only connector jobs, and enable destructive operations only after explicit approvals, tests, audit, and recovery controls are in place.

**Success means the platform's operations are authorized, scoped, traceable, and verifiable—not merely that the pages and APIs exist.**
