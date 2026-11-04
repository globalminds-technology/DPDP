# DPDP Compliance Management System — Working Model

An enterprise-grade, multi-tenant SaaS platform and customer-side DPDP Data Connector built in strict accordance with the **Digital Personal Data Protection Act, 2023 (DPDP)** and the design specifications in `DPDP_Complete_Project_Blueprint.md` and `DPDP_Phase_by_Phase_Development_Order.md`.

---

## 🏛️ System Architecture

```
DPDP Compliance System
├── web/                           # Central SaaS Platform (Next.js 14 App Router)
│   ├── src/
│   │   ├── app/                   # App Router Pages & API Route Handlers (/api/v1/...)
│   │   │   ├── (public)/          # Landing Page, Login & Data Principal Request Portal
│   │   │   ├── platform/          # Multi-Tenant Platform Administration
│   │   │   ├── org/               # Tenant Workspace: Dashboard, Inventory, Requests,
│   │   │   │                      # Retention, Notices, Connectors, Incidents, Audit, Reports
│   │   │   └── api/v1/            # 28+ Versioned REST API Route Handlers
│   │   ├── server/                # Server-only Prisma client, RBAC, Services & Audit Engine
│   │   └── components/            # Navbars, quick demo role persona switcher & UI components
│   ├── prisma/                    # Schema with 25 relational entities & realistic seed script
│   └── tests/                     # Automated Multi-Tenant & RBAC test suite (20/20 Passing)
└── connector/                     # DPDP Data Connector (Separate Customer-Side Process)
    ├── src/                       # Machine auth, heartbeat, polling, allowlist & source adapters
    ├── adapters/                  # Read-only HRMS, CRM, and DB adapters with data minimization
    └── tests/                     # Allowlist and adapter unit test suite (4/4 Passing)
```

---

## 🔑 Key DPDP Capabilities Implemented

1. **Strict Multi-Tenancy & Tenant Isolation (Section 3.2)**
   - Every entity is strictly scoped by `organizationId`.
   - Cross-tenant data leaks and unauthorized direct object references (IDOR) are blocked at both API and repository layers.
2. **Comprehensive 9-Role RBAC Model (Section 3.1)**
   - **Platform Admin**: Cross-tenant lifecycle and global settings.
   - **Organization Admin**: Manages tenant settings, data sources, members, and connector enrollment.
   - **Privacy / Compliance Officer**: Manages data inventory, notices, retention, and reviews requests.
   - **Data Protection Officer (DPO)**: Mandatory dual approval gate for deletions and legal holds.
   - **Request Handler**: Processes assigned Data Principal requests and verifies identity.
   - **Auditor**: Read-only access to tamper-evident audit logs and evidence exports.
   - **Incident Responder**: Registers breach events, severity triage, containment actions, and evidence vault.
   - **Data Principal**: Self-service request intake and tracking via reference number (`DPR-2026-XXXX`).
   - **Connector Service Identity**: Machine bearer token authentication for customer-side daemon.
3. **Personal Data Inventory & Purpose Mapping (Section 4.3)**
   - Tracks data categories (Identifiers, Financial, Health, Contact, Employment), storage tables, retention schedules, and DPDP lawful processing grounds (Consent, Legitimate Use, Employment, Statutory Duty).
4. **Data Principal Request Lifecycle (Section 4.5 & 5.3)**
   - Self-service intake for Access, Correction, Erasure, Nomination, and Grievance.
   - Unique tracking references (e.g. `DPR-2026-0001`), identity verification stages (`UNVERIFIED` → `VERIFIED`), fulfillment task checklists, and secure communications.
5. **Retention & Governed Controlled Deletion (Section 4.6 & 5.4)**
   - Zero Data Loss boundary: Production deletions disabled by default.
   - **Dry-Run Review Simulator**: Identifies expired candidate records without altering source data.
   - Legal-Hold Exception freezing and mandatory dual approval by DPO.
6. **Customer-Side DPDP Data Connector (Section 4.7 & 7)**
   - Separate Node.js process deployed inside the customer private network.
   - Outbound HTTPS polling (`POST /api/v1/connectors/jobs/poll`) with machine bearer tokens.
   - Strict operation allowlisting (`DISCOVERY`, `READ_ONLY_SEARCH`, `DRY_RUN`, `APPROVAL_GATED_ERASURE`).
   - Strictly prohibits arbitrary SQL and shell execution.
7. **Tamper-Evident Audit Trail (Section 4.9 & 10.4)**
   - Append-only ledger recording actor, tenant, action, target, outcome, timestamp, correlation ID, and metadata.
8. **Compliance Reporting & Audit Exports (Section 4.10)**
   - Operational dashboards, SLA tracking, and one-click JSON/CSV evidence exports with audit logging.

---

## 🚀 Quick Start Guide

### 1. Web Platform (Central SaaS)

```bash
# Navigate to web application directory
cd web

# Database setup (SQLite zero-dependency local DB with Prisma)
npx prisma db push
npx tsx prisma/seed.ts

# Run automated multi-tenant test suite
npx tsx tests/test-suite.ts

# Start the web development server
npm run dev
```

Open **`http://localhost:3000`** in your browser.

- **Landing Page**: `http://localhost:3000/`
- **Organization Dashboard**: `http://localhost:3000/org/dashboard`
- **Public Data Principal Portal**: `http://localhost:3000/portal`
- **Login & Demo Personas**: `http://localhost:3000/login`

> **1-Click Demo Persona Switcher**: In the top-right navbar, click the **Role Persona** dropdown to switch between Super Admin, Org Admin, Privacy Officer, DPO, Request Handler, Auditor, Incident Responder, or Data Principal with 1 click!

---

### 2. Customer-Side DPDP Data Connector

In a separate terminal window:

```bash
# Navigate to connector directory
cd connector

# Run unit tests
npm test

# Start customer-side connector daemon
npm start
```

The connector will:
- Authenticate to the SaaS platform using machine token `dpdp-connector-token-demo-mumbai-01`.
- Send periodic health heartbeats every 15 seconds.
- Atomically poll and claim eligible allowlisted jobs.
- Execute read-only discovery/search against customer data sources.
- Submit safe, minimized results back to the SaaS platform.

---

## 🧪 Verification & Test Results

Run all test suites at any time:

```bash
# Web platform tests (RBAC, Multi-Tenancy, Request Lifecycle, Connector Jobs, Audit Trail)
cd web && npx tsx tests/test-suite.ts

# Connector tests (Allowlist, Schema Discovery, PII Masking)
cd connector && npx tsx --test tests/connector.test.ts
```

All 24 test cases pass with 100% success rate.

