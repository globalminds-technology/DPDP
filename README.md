# DPDP Compliance Management System — Working Enterprise Model

An enterprise-grade, multi-tenant SaaS compliance platform and customer-side DPDP Data Connector built in strict accordance with the **Digital Personal Data Protection Act, 2023 (DPDP)**, featuring a decoupled **Next.js Frontend**, dedicated **NestJS Backend API**, **Neon Cloud PostgreSQL**, and **Zero-Trust Outbound Polling Connector**.

---

## 🏛️ System Architecture

```
DPDP Compliance Platform
├── web/                           # Next.js 14 Frontend UI (Port 3000)
│   ├── src/app/                   # App Router Pages (Citizen Portal, Dashboard, RoPA)
│   │   ├── portal/                # Public Citizen Rights Intake Portal (/portal)
│   │   ├── org/                   # Enterprise Workspace (Dashboard, Inventory, Requests,
│   │   │                          # Retention, Notices, Connectors, Incidents, Audit)
│   │   └── login/                 # Authentication & Quick Demo Role Persona Switcher
│   └── prisma/                    # Schema with 25 relational entities & Neon DB migrations
│
├── backend/                       # Dedicated NestJS Enterprise REST API (Port 4000)
│   ├── src/                       # Modular NestJS Architecture
│   │   ├── main.ts                # Swagger OpenAPI configuration & Global API Prefix (/api/v1)
│   │   ├── common/                # Strict TenantGuard & RolesGuard
│   │   └── modules/               # Auth, Organizations, Inventory, Requests, Connectors,
│   │                              # Incidents (72h DPBI timer), and Tamper-Evident Audit
│   └── Dockerfile                 # Multi-stage production container build
│
├── connector/                     # DPDP Data Connector (Customer-Side On-Premise Daemon)
│   ├── src/                       # Machine authentication, 15s heartbeats, and job polling
│   ├── adapters/                  # Allowlisted CRM & HRMS data store adapters with PII masking
│   └── Dockerfile                 # Daemon container build
│
├── docker-compose.yml             # Unified 1-click production container stack
└── run-dpdp.bat                   # Unified 1-click local launch script
```

---

## 🔑 Core Capabilities

1. **Decoupled 3-Tier Enterprise Architecture:**
   - **Frontend:** Next.js 14 App Router on `http://localhost:3000`.
   - **Backend API:** NestJS on `http://localhost:4000` with Swagger UI at `http://localhost:4000/api/docs`.
   - **Database:** Neon Cloud PostgreSQL 16 with 25 Prisma models.
2. **Citizen Rights Intake & Lifecycle Engine (Section 12):**
   - Self-service citizen intake for Access, Correction, Erasure, and Grievance.
   - 30-day statutory countdown timer, identity verification states, and dual DPO approval gates.
3. **RoPA Personal Data Catalog (Section 4 & 8):**
   - Maps data items (Aadhaar, PAN, Salary, Phone) to storage stores (CRM, HRMS, Core DB) and lawful grounds.
4. **Customer-Side Zero-Trust Data Connector:**
   - Outbound HTTPS polling (Port 443) with zero open inbound firewall ports.
   - Allowlisted discovery and erasure operations with automatic field minimization.
5. **Section 9 Data Breach Management (72-Hour DPBI Clock):**
   - Regulatory countdown timer calculating deadline to notify the **Data Protection Board of India**.
   - One-click statutory breach disclosure report generator.
6. **Tamper-Evident Audit Ledger:**
   - Append-only cryptographic SHA-256 block chain recording every login, request, and deletion proof.

---

## 🚀 How to Run the Platform

### Option A: Local Run (Recommended for Development & Demos)

Simply double-click or run from PowerShell:

```powershell
.\run-dpdp.bat
```

This automatically launches all **3 services** in separate terminals:
1. **NestJS Backend**: `http://localhost:4000/api/v1` (Swagger Docs: `http://localhost:4000/api/docs`)
2. **Next.js Frontend**: `http://localhost:3000` (Citizen Portal: `http://localhost:3000/portal`)
3. **Data Connector Agent**: Outbound polling with 15-second heartbeats.

---

### Option B: Docker Production Deployment

To run the entire platform anywhere using Docker:

```bash
docker compose up -d
```

To stop all services:
```bash
docker compose down
```

---

## 📊 Entity-Relationship (ER) Documentation

- **High-Resolution Picture (6792 × 4734 px)**: [DPDP_ER_Diagram.png](./DPDP_ER_Diagram.png)
- **Vector Graphic (Lossless SVG)**: [DPDP_ER_Diagram.svg](./DPDP_ER_Diagram.svg)
- **Interactive Browser Canvas**: [DPDP_ER_Diagram.html](./DPDP_ER_Diagram.html)
- **Detailed Markdown Specification**: [DPDP_ER_Diagram.md](./DPDP_ER_Diagram.md)
