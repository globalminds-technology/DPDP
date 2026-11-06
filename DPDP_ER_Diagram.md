# DPDP Compliance Management System — Entity-Relationship Diagram

This document contains the complete database entity-relationship schema for the DPDP compliance platform, consisting of **25 relational models** deployed on **Neon Cloud PostgreSQL**.

---

## Interactive ER Diagram Viewer & Exporter

You can open the self-contained HTML file in any browser to inspect, pan, zoom, and export the diagram:
- **File Location:** `c:\Users\USER\Desktop\DPDP\DPDP_ER_Diagram.html`
- **One-Click Export:** Features direct buttons for **Download PNG** (High-DPI 2x resolution), **Download SVG** (vector graphic), and **Print to PDF**.

---

## Mermaid ER Schema Definition

```mermaid
erDiagram
    Organization ||--o{ OrganizationMembership : "employs"
    UserIdentity ||--o{ OrganizationMembership : "belongs to"

    Organization ||--o{ DataSource : "owns"
    Organization ||--o{ ProcessingPurpose : "establishes"
    Organization ||--o{ DataInventoryItem : "catalogs"
    Organization ||--o{ ConnectorInstance : "enrolls"
    Organization ||--o{ DataPrincipalRequest : "receives"
    Organization ||--o{ RetentionPolicy : "defines"
    Organization ||--o{ PrivacyNotice : "publishes"
    Organization ||--o{ Incident : "triages"
    Organization ||--o{ AuditEvent : "logs"

    DataSource ||--o{ DataInventoryItem : "contains"
    ProcessingPurpose ||--o{ DataInventoryItem : "governs"
    ProcessingPurpose ||--o{ ConsentEvent : "tracks"
    DataSource ||--o{ ConnectorJob : "targets"

    DataPrincipalRequest ||--o{ RequestTask : "decomposes into"
    DataPrincipalRequest ||--o{ RequestApproval : "requires"
    DataPrincipalRequest ||--o{ RequestCommunication : "logs"
    DataPrincipalRequest ||--o{ RequestStatusEvent : "tracks history"
    Organization ||--o{ RequestApproval : "authorizes"

    ConnectorInstance ||--o{ ConnectorJob : "executes"
    ConnectorJob ||--o{ ConnectorJobEvent : "emits"
    ConnectorJob ||--o{ DeletionVerification : "proves"
    Organization ||--o{ DeletionVerification : "validates"

    RetentionPolicy ||--o{ RetentionReview : "schedules"
    RetentionPolicy ||--o{ RetentionException : "governs"
    Organization ||--o{ RetentionException : "approves"

    PrivacyNotice ||--o{ NoticePublication : "versions"
    NoticePublication ||--o{ ConsentEvent : "records consent on"
    Organization ||--o{ ConsentEvent : "maintains"

    Incident ||--o{ IncidentEvent : "timeline"
    Incident ||--o{ IncidentEvidence : "locks"

    Organization {
        string id PK
        string name
        string slug UK
        string status
        string settings
        datetime createdAt
    }

    UserIdentity {
        string id PK
        string email UK
        string displayName
        string passwordHash
        string status
        datetime lastLoginAt
    }

    OrganizationMembership {
        string id PK
        string organizationId FK
        string userIdentityId FK
        string role
        string status
    }

    DataSource {
        string id PK
        string organizationId FK
        string name
        string sourceType
        string owner
        string status
    }

    ProcessingPurpose {
        string id PK
        string organizationId FK
        string name
        string lawfulBasis
        string status
    }

    DataInventoryItem {
        string id PK
        string organizationId FK
        string dataSourceId FK
        string purposeId FK
        string name
        string dataCategory
        string retentionPeriod
    }

    DataPrincipalRequest {
        string id PK
        string organizationId FK
        string referenceNumber UK
        string requesterName
        string requesterEmail
        string requestType
        string status
        string identityVerificationStatus
        string priority
    }

    RequestApproval {
        string id PK
        string organizationId FK
        string requestId FK
        string targetType
        string targetId
        string decision
        string decidedBy
    }

    ConnectorInstance {
        string id PK
        string organizationId FK
        string name
        string machineTokenHash UK
        string version
        string status
        string capabilities
        datetime lastSeenAt
    }

    ConnectorJob {
        string id PK
        string organizationId FK
        string connectorInstanceId FK
        string dataSourceId FK
        string jobType
        string status
        string scopeDescriptor
        string idempotencyKey UK
    }

    RetentionPolicy {
        string id PK
        string organizationId FK
        string name
        string scope
        int retentionDays
        string reviewInterval
    }

    RetentionException {
        string id PK
        string organizationId FK
        string policyId FK
        string reason
        string legalHoldReason
        string status
    }

    PrivacyNotice {
        string id PK
        string organizationId FK
        string name
        string language
        string status
    }

    NoticePublication {
        string id PK
        string noticeId FK
        string version
        string content
        string contentHash
    }

    ConsentEvent {
        string id PK
        string organizationId FK
        string purposeId FK
        string noticePublicationId FK
        string subjectReference
        string eventType
        string channel
    }

    Incident {
        string id PK
        string organizationId FK
        string referenceNumber UK
        string title
        string severity
        string status
        datetime discoveredAt
    }

    AuditEvent {
        string id PK
        string organizationId FK
        string actorType
        string actorId
        string action
        string outcome
        string metadata
        datetime occurredAt
    }
```
