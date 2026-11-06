# DPDP Compliance Management System — Entity-Relationship (ER) Diagram

This document contains the complete database entity-relationship model for the **DPDP Compliance Management System**, implemented using **Neon Cloud PostgreSQL** and **Prisma ORM**.

---

## 1. ER Diagram Picture & Visual Files

- **High-Resolution PNG Picture (6792 x 4734 px)**: [DPDP_ER_Diagram.png](./DPDP_ER_Diagram.png)
- **Vector Graphic SVG (Infinite Zoom)**: [DPDP_ER_Diagram.svg](./DPDP_ER_Diagram.svg)
- **Interactive Browser Canvas & Downloader**: [DPDP_ER_Diagram.html](./DPDP_ER_Diagram.html)

![DPDP Compliance Platform ER Diagram](./DPDP_ER_Diagram.png)

---

## 2. Visual Entity-Relationship Diagram (Mermaid)

```mermaid
erDiagram
    %% =========================================================================
    %% DOMAIN 1: TENANCY & IDENTITY MANAGEMENT
    %% =========================================================================
    Organization ||--o{ OrganizationMembership : "has"
    UserIdentity ||--o{ OrganizationMembership : "assigned"
    
    Organization {
        string id PK "cuid"
        string name "Organization enterprise name"
        string slug UK "Unique tenant url slug"
        string status "ACTIVE, SUSPENDED"
        string settings "JSON config & DPO contact"
        datetime createdAt "Creation timestamp"
        datetime updatedAt "Update timestamp"
    }

    UserIdentity {
        string id PK "cuid"
        string email UK "User primary email"
        string displayName "Full legal name"
        string passwordHash "Bcrypt hashed credential"
        string status "ACTIVE, SUSPENDED"
        datetime createdAt "Account creation date"
        datetime lastLoginAt "Last session timestamp"
    }

    OrganizationMembership {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string userIdentityId FK "References UserIdentity(id)"
        string role "PLATFORM_ADMIN, ORG_ADMIN, DPO, etc."
        string status "ACTIVE, SUSPENDED"
        datetime createdAt "Assignment timestamp"
    }

    %% =========================================================================
    %% DOMAIN 2: DATA INVENTORY & LAWFUL PROCESSING PURPOSES (RoPA)
    %% =========================================================================
    Organization ||--o{ DataSource : "owns"
    Organization ||--o{ ProcessingPurpose : "defines"
    Organization ||--o{ DataInventoryItem : "catalogs"
    DataSource ||--o{ DataInventoryItem : "stores"
    ProcessingPurpose ||--o{ DataInventoryItem : "authorizes"

    DataSource {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string name "e.g. Workday HRMS, CRM"
        string sourceType "DATABASE, HR_SYSTEM, CRM, FILE_STORAGE"
        string owner "Department or system custodian"
        string status "ACTIVE, INACTIVE, ERROR"
        string config "Connection metadata JSON"
        datetime createdAt "Enrollment date"
        datetime updatedAt "Last modification"
    }

    ProcessingPurpose {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string name "e.g. Payroll, Customer Support"
        string description "Processing rationale"
        string lawfulBasis "CONSENT, LEGITIMATE_USE, STATUTORY_DUTY"
        string owner "Compliance officer / Custodian"
        string status "ACTIVE, DEPRECATED"
        datetime createdAt "Definition timestamp"
        datetime updatedAt "Last modification"
    }

    DataInventoryItem {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string dataSourceId FK "References DataSource(id)"
        string purposeId FK "References ProcessingPurpose(id)"
        string name "e.g. Aadhaar, Bank Details, Email"
        string dataCategory "IDENTIFIERS, FINANCIAL, BIOMETRIC, HEALTH"
        string storageLocation "DB table, cloud bucket, partition"
        string retentionPeriod "Storage duration e.g. 7 years"
        string status "ACTIVE, ARCHIVED"
        datetime reviewDate "Next scheduled RoPA audit"
    }

    %% =========================================================================
    %% DOMAIN 3: DATA PRINCIPAL RIGHTS (DPR) WORKFLOW ENGINE
    %% =========================================================================
    Organization ||--o{ DataPrincipalRequest : "intakes"
    DataPrincipalRequest ||--o{ RequestTask : "contains"
    DataPrincipalRequest ||--o{ RequestApproval : "requires"
    DataPrincipalRequest ||--o{ RequestCommunication : "logs"
    DataPrincipalRequest ||--o{ RequestStatusEvent : "tracks"

    DataPrincipalRequest {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string referenceNumber UK "e.g. DPR-2026-0005"
        string requesterName "Citizen full name"
        string requesterEmail "Citizen contact email"
        string requesterPhone "Citizen phone number"
        string identityVerificationStatus "UNVERIFIED, VERIFIED, REJECTED"
        string requestType "ACCESS, CORRECTION, ERASURE, GRIEVANCE"
        string status "INTAKE, IN_REVIEW, COMPLETED, REJECTED"
        string priority "LOW, MEDIUM, HIGH, URGENT"
        string assignedTo "Officer email or ID"
        datetime dueAt "Statutory SLA window"
        datetime closedAt "Resolution timestamp"
        string resolutionNotes "Closing audit remarks"
    }

    RequestTask {
        string id PK "cuid"
        string requestId FK "References DataPrincipalRequest(id)"
        string title "Task description"
        string description "Fulfillment details"
        string assignedTo "Assignee identity"
        string status "PENDING, IN_PROGRESS, COMPLETED"
        datetime dueAt "Sub-task deadline"
        datetime completedAt "Completion timestamp"
    }

    RequestApproval {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string requestId FK "References DataPrincipalRequest(id)"
        string targetType "DATA_PRINCIPAL_REQUEST, RETENTION_DELETION"
        string targetId "Target entity ID"
        string requestedBy "Handler identity"
        string decidedBy "DPO identity"
        string decision "PENDING, APPROVED, REJECTED"
        string reason "DPO dual-approval rationale"
        datetime decidedAt "Decision timestamp"
    }

    RequestCommunication {
        string id PK "cuid"
        string requestId FK "References DataPrincipalRequest(id)"
        string channel "EMAIL, PORTAL, SMS"
        string direction "INBOUND, OUTBOUND"
        string sender "Sender identity / Officer"
        string subject "Message subject header"
        string message "Full body text"
        datetime sentAt "Dispatch timestamp"
    }

    RequestStatusEvent {
        string id PK "cuid"
        string requestId FK "References DataPrincipalRequest(id)"
        string fromStatus "Previous lifecycle state"
        string toStatus "New lifecycle state"
        string actorId "Transitioning agent or user"
        string reason "State change justification"
        datetime occurredAt "Event timestamp"
    }

    %% =========================================================================
    %% DOMAIN 4: RETENTION POLICIES, DRY-RUNS & ERASURE VERIFICATION
    %% =========================================================================
    Organization ||--o{ RetentionPolicy : "governs"
    RetentionPolicy ||--o{ RetentionReview : "schedules"
    RetentionPolicy ||--o{ RetentionException : "protects"
    Organization ||--o{ DeletionVerification : "audits"

    RetentionPolicy {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string name "Policy name e.g. Customer Data Retention"
        string scope "System or category scope"
        int retentionDays "Duration in days"
        string reviewInterval "MONTHLY, QUARTERLY, ANNUAL"
        string owner "Compliance lead"
        string status "ACTIVE, ARCHIVED"
    }

    RetentionReview {
        string id PK "cuid"
        string policyId FK "References RetentionPolicy(id)"
        string status "SCHEDULED, IN_DRY_RUN, COMPLETED"
        int candidateCount "Number of records flagged"
        string candidateDetails "JSON array of record identifiers"
        string reviewedBy "Officer identity"
        datetime startedAt "Review start time"
        datetime completedAt "Review conclusion time"
    }

    RetentionException {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string policyId FK "References RetentionPolicy(id)"
        string reason "Exception rationale"
        string status "ACTIVE, EXPIRED, REVOKED"
        string legalHoldReason "Section 8(7) pending litigation hold"
        string approvedBy "Legal officer identity"
        datetime expiresAt "Hold expiry timestamp"
    }

    DeletionVerification {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string connectorJobId FK "References ConnectorJob(id)"
        string verificationStatus "VERIFIED, PARTIAL_VERIFIED, FAILED"
        string verificationMethod "HASH_MATCH, RECORD_ABSENCE_CHECK"
        string limitations "Replication or backup notes"
        string verifiedBy "Auditor / Custodian"
        datetime verifiedAt "Cryptographic sign-off"
    }

    %% =========================================================================
    %% DOMAIN 5: PRIVACY NOTICES & CONSENT GOVERNANCE LEDGER
    %% =========================================================================
    Organization ||--o{ PrivacyNotice : "drafts"
    PrivacyNotice ||--o{ NoticePublication : "publishes"
    Organization ||--o{ ConsentEvent : "records"
    ProcessingPurpose ||--o{ ConsentEvent : "applies to"
    NoticePublication ||--o{ ConsentEvent : "version referenced"

    PrivacyNotice {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string name "Notice title e.g. Master Privacy Notice"
        string language "Language code e.g. en, hi, ta"
        string status "DRAFT, PUBLISHED, ARCHIVED"
        datetime createdAt "Draft creation timestamp"
    }

    NoticePublication {
        string id PK "cuid"
        string noticeId FK "References PrivacyNotice(id)"
        string version "Version identifier e.g. 1.0, 2.0"
        string title "Published heading"
        string content "Full Section 5 notice text"
        string contentHash "SHA-256 integrity hash"
        datetime publishedAt "Effective publication date"
    }

    ConsentEvent {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string subjectReference "Pseudonymous citizen hash / ID"
        string purposeId FK "References ProcessingPurpose(id)"
        string noticePublicationId FK "References NoticePublication(id)"
        string eventType "GRANTED, WITHDRAWN, PREFERENCE_UPDATE"
        string channel "WEB_PORTAL, MOBILE_APP, PAPER_FORM"
        datetime occurredAt "Capture timestamp"
    }

    %% =========================================================================
    %% DOMAIN 6: DATA CONNECTOR ENGINE (ZERO-TRUST OUTBOUND POLLING)
    %% =========================================================================
    Organization ||--o{ ConnectorInstance : "registers"
    Organization ||--o{ ConnectorJob : "submits"
    ConnectorInstance ||--o{ ConnectorJob : "polls & claims"
    DataSource ||--o{ ConnectorJob : "targets"
    ConnectorJob ||--o{ ConnectorJobEvent : "chronicles"
    ConnectorJob ||--o{ DeletionVerification : "proves"

    ConnectorInstance {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string name "e.g. Acme Mumbai On-Premise Node"
        string machineTokenHash UK "SHA-256 bearer token hash"
        string version "Daemon version e.g. 1.2.0"
        string status "ENROLLED, ACTIVE, OFFLINE, REVOKED"
        string capabilities "Allowlist JSON array"
        datetime lastSeenAt "15s Heartbeat timestamp"
        datetime revokedAt "Revocation date if disabled"
    }

    ConnectorJob {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string connectorInstanceId FK "References ConnectorInstance(id)"
        string dataSourceId FK "References DataSource(id)"
        string jobType "DISCOVERY, READ_ONLY_SEARCH, APPROVAL_GATED_ERASURE"
        string status "PENDING, CLAIMED, RUNNING, COMPLETED, FAILED"
        string scopeDescriptor "JSON search/erasure parameters"
        string requestedBy "Handler identity"
        string approvalId "DPO dual-approval link"
        string idempotencyKey UK "UUID guaranteeing single execution"
        string resultMetadata "Safe masked summary JSON"
        datetime startedAt "Execution start time"
        datetime completedAt "Execution conclusion time"
    }

    ConnectorJobEvent {
        string id PK "cuid"
        string jobId FK "References ConnectorJob(id)"
        string eventType "CLAIMED, STARTED, RESULT_SUBMITTED, FAILED"
        string details "Event log summary"
        string correlationId "Distributed tracing ID"
        datetime occurredAt "Event timestamp"
    }

    %% =========================================================================
    %% DOMAIN 7: INCIDENTS, EVIDENCE LOCKER & AUDIT TRAIL
    %% =========================================================================
    Organization ||--o{ Incident : "tracks"
    Incident ||--o{ IncidentEvent : "timeline"
    Incident ||--o{ IncidentEvidence : "preserves"
    Organization ||--o{ AuditEvent : "cryptographic trail"

    Incident {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string referenceNumber UK "e.g. INC-2026-0912"
        string title "Incident brief summary"
        string description "Detailed attack / leak indicators"
        string severity "LOW, MEDIUM, HIGH, CRITICAL"
        string status "REPORTED, TRIAGING, CONTAINED, CLOSED"
        datetime discoveredAt "Detection timestamp (starts 72h clock)"
        string ownerId "Assigned incident responder"
        datetime closedAt "Resolution timestamp"
        string postIncidentNotes "Post-mortem review notes"
    }

    IncidentEvent {
        string id PK "cuid"
        string incidentId FK "References Incident(id)"
        string actorId "Responder identity"
        string eventType "DETECTION, TRIAGE, CONTAINMENT, RESOLUTION"
        string description "Action performed"
        datetime occurredAt "Event timestamp"
    }

    IncidentEvidence {
        string id PK "cuid"
        string incidentId FK "References Incident(id)"
        string storageReference "URI e.g. s3://evidence/anomaly.pcap"
        string contentHash "SHA-256 cryptographic seal"
        string classification "INTERNAL, CONFIDENTIAL, REGULATORY"
        datetime createdAt "Capture timestamp"
    }

    AuditEvent {
        string id PK "cuid"
        string organizationId FK "References Organization(id)"
        string actorType "USER, CONNECTOR, SYSTEM"
        string actorId "User ID, machine token, or system job"
        string actorEmail "Actor email address"
        string action "AUTH.LOGIN, REQUEST.APPROVE, JOB.DISPATCH"
        string targetType "Entity modified"
        string targetId "Target record ID"
        string outcome "SUCCESS, FAILURE, DENIED"
        string correlationId "Distributed trace identifier"
        string metadata "Safe JSON payload details"
        datetime occurredAt "Non-repudiable timestamp"
    }
```

---

## 2. Table Cardinality & Relationships Matrix

| Primary Entity (1) | Related Entity (Many) | Relationship Type | Cascade Deletion Rule | Purpose in DPDP Architecture |
| :--- | :--- | :--- | :--- | :--- |
| **`Organization`** | `OrganizationMembership` | 1 to Many (`1:N`) | `CASCADE` | Isolates multi-tenant memberships to designated enterprise workspaces. |
| **`UserIdentity`** | `OrganizationMembership` | 1 to Many (`1:N`) | `CASCADE` | Allows user credentials to participate in RBAC roles across tenant organizations. |
| **`Organization`** | `DataSource` | 1 to Many (`1:N`) | `CASCADE` | Scopes enterprise applications (HRMS, CRM, Databases) to their owner tenant. |
| **`Organization`** | `ProcessingPurpose` | 1 to Many (`1:N`) | `CASCADE` | Binds legal bases under Section 7 of the DPDP Act to the tenant. |
| **`DataSource`** | `DataInventoryItem` | 1 to Many (`1:N`) | `CASCADE` | Catalogs specific personal data items within physical and cloud stores. |
| **`ProcessingPurpose`**| `DataInventoryItem` | 1 to Many (`1:N`) | `SET NULL` | Associates data elements with authorized RoPA lawful processing purposes. |
| **`Organization`** | `DataPrincipalRequest` | 1 to Many (`1:N`) | `CASCADE` | Manages citizen requests (Access, Correction, Erasure) within the tenant. |
| **`DataPrincipalRequest`**| `RequestTask` | 1 to Many (`1:N`) | `CASCADE` | Tracks fulfillment steps assigned to handlers before closure. |
| **`DataPrincipalRequest`**| `RequestApproval` | 1 to Many (`1:N`) | `CASCADE` | Enforces the mandatory **DPO Dual-Approval Gate** for sensitive erasures. |
| **`DataPrincipalRequest`**| `RequestCommunication` | 1 to Many (`1:N`)| `CASCADE` | Logs official audit communications displayed on the public citizen portal. |
| **`RetentionPolicy`** | `RetentionReview` | 1 to Many (`1:N`) | `CASCADE` | Orchestrates automated storage limitation dry-runs under Section 8(7). |
| **`RetentionPolicy`** | `RetentionException` | 1 to Many (`1:N`) | `CASCADE` | Prevents deletion when statutory duties or legal holds exist. |
| **`PrivacyNotice`** | `NoticePublication` | 1 to Many (`1:N`) | `CASCADE` | Version-controls Section 5 multilingual notices with SHA-256 integrity hashes. |
| **`ProcessingPurpose`**| `ConsentEvent` | 1 to Many (`1:N`) | `CASCADE` | Immutable ledger of consent grants, withdrawals, and channel references. |
| **`Organization`** | `ConnectorInstance` | 1 to Many (`1:N`) | `CASCADE` | Enrolls customer-side daemon nodes authenticated via mutual bearer tokens. |
| **`ConnectorInstance`**| `ConnectorJob` | 1 to Many (`1:N`) | `CASCADE` | Queues outbound HTTPS jobs (Read-only search, discovery, approval-gated erasure). |
| **`ConnectorJob`** | `DeletionVerification` | 1 to Many (`1:N`) | `CASCADE` | Provides cryptographic proof that citizen data was successfully deleted. |
| **`Incident`** | `IncidentEvent` & `IncidentEvidence` | 1 to Many (`1:N`)| `CASCADE` | Chronicles the 72-hour DPBI reporting timeline and locked file hashes. |
| **`Organization`** | `AuditEvent` | 1 to Many (`1:N`) | `CASCADE` | Non-repudiable, append-only log of every system operation. |

---

## 3. Key Design Principles

1. **Strict Cryptographic Multi-Tenancy:** Every functional record contains an indexed `organizationId`. Queries are strictly partitioned so tenants cannot access each other's data.
2. **Data Privacy by Design:** Data Principal personal data is masked at rest; database credentials and plain SQL queries are never dispatched to customer connector nodes.
3. **Statutory Non-Repudiation:** Approvals, consent events, notice revisions, and incident evidence are sealed with SHA-256 cryptographic hashes for regulatory audits under DPDP Rule mandates.

