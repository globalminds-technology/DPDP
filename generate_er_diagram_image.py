import os
import matplotlib
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

# Set writable cache directory for Matplotlib
os.environ['MPLCONFIGDIR'] = os.environ.get('TEMP', 'C:\\Users\\USER\\AppData\\Local\\Temp')

def generate_er_diagram():
    # Overall figure setup
    fig_width = 46
    fig_height = 32
    fig, ax = plt.subplots(figsize=(fig_width, fig_height), dpi=150)
    ax.set_facecolor('#090d16')
    fig.patch.set_facecolor('#090d16')

    # Domain Color Palette (Modern Dark Theme)
    palette = {
        'tenancy': {'header': '#1d4ed8', 'border': '#3b82f6', 'bg': '#0f172a'},      # Blue
        'inventory': {'header': '#0f766e', 'border': '#14b8a6', 'bg': '#0f172a'},    # Teal
        'rights': {'header': '#6d28d9', 'border': '#8b5cf6', 'bg': '#0f172a'},       # Violet
        'retention': {'header': '#c2410c', 'border': '#f97316', 'bg': '#0f172a'},    # Orange
        'consent': {'header': '#15803d', 'border': '#22c55e', 'bg': '#0f172a'},      # Green
        'connector': {'header': '#0369a1', 'border': '#0ea5e9', 'bg': '#0f172a'},    # Sky
        'audit': {'header': '#be123c', 'border': '#f43f5e', 'bg': '#0f172a'},        # Rose
    }

    # Define all 25 Entities
    # Format: (name, domain, x, y, width, height, [fields])
    # field: (type_tag, name, data_type, note)
    tables = [
        # =========================================================================
        # COLUMN 1: DOMAIN 1 (TENANCY) & DOMAIN 5 (CONSENT & NOTICES)
        # =========================================================================
        {
            'name': 'Organization',
            'domain': 'tenancy',
            'x': 1.5, 'y': 24.5, 'w': 7.0, 'h': 3.6,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('', 'name', 'string', 'Organization legal name'),
                ('UK', 'slug', 'string', 'Unique tenant routing slug'),
                ('', 'status', 'string', 'ACTIVE | SUSPENDED'),
                ('', 'settings', 'string', 'JSON config & DPO contact'),
                ('', 'createdAt', 'datetime', 'Creation timestamp'),
            ]
        },
        {
            'name': 'UserIdentity',
            'domain': 'tenancy',
            'x': 1.5, 'y': 19.5, 'w': 7.0, 'h': 3.6,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('UK', 'email', 'string', 'Citizen/Staff email'),
                ('', 'displayName', 'string', 'Full legal name'),
                ('', 'passwordHash', 'string', 'Bcrypt hashed password'),
                ('', 'status', 'string', 'ACTIVE | SUSPENDED'),
                ('', 'lastLoginAt', 'datetime', 'Last session timestamp'),
            ]
        },
        {
            'name': 'OrganizationMembership',
            'domain': 'tenancy',
            'x': 1.5, 'y': 14.5, 'w': 7.0, 'h': 3.6,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('FK', 'userIdentityId', 'string', '-> UserIdentity(id)'),
                ('', 'role', 'string', 'ORG_ADMIN, DPO, AUDITOR...'),
                ('', 'status', 'string', 'ACTIVE | SUSPENDED'),
                ('', 'createdAt', 'datetime', 'Role grant timestamp'),
            ]
        },
        {
            'name': 'PrivacyNotice',
            'domain': 'consent',
            'x': 1.5, 'y': 8.5, 'w': 7.0, 'h': 3.6,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('', 'name', 'string', 'Notice title / policy code'),
                ('', 'language', 'string', 'ISO code e.g. en, hi, ta'),
                ('', 'status', 'string', 'DRAFT | PUBLISHED | ARCHIVED'),
                ('', 'createdAt', 'datetime', 'Notice drafting date'),
            ]
        },
        {
            'name': 'NoticePublication',
            'domain': 'consent',
            'x': 1.5, 'y': 3.0, 'w': 7.0, 'h': 3.8,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'noticeId', 'string', '-> PrivacyNotice(id)'),
                ('', 'version', 'string', 'Semantic version e.g. 2.1'),
                ('', 'title', 'string', 'Section 5 Notice Heading'),
                ('', 'content', 'string', 'Full legal notice body'),
                ('UK', 'contentHash', 'string', 'SHA-256 immutable digest'),
                ('', 'publishedAt', 'datetime', 'Official release timestamp'),
            ]
        },

        # =========================================================================
        # COLUMN 2: DOMAIN 2 (ROPA / DATA INVENTORY) & CONSENT EVENTS
        # =========================================================================
        {
            'name': 'ProcessingPurpose',
            'domain': 'inventory',
            'x': 9.8, 'y': 24.0, 'w': 7.2, 'h': 4.1,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('', 'name', 'string', 'e.g. Payroll, Customer Care'),
                ('', 'description', 'string', 'Lawful rationale description'),
                ('', 'lawfulBasis', 'string', 'CONSENT | LEGITIMATE_USE'),
                ('', 'owner', 'string', 'Department / custodian'),
                ('', 'status', 'string', 'ACTIVE | DEPRECATED'),
                ('', 'updatedAt', 'datetime', 'Last policy review'),
            ]
        },
        {
            'name': 'DataSource',
            'domain': 'inventory',
            'x': 9.8, 'y': 17.5, 'w': 7.2, 'h': 4.1,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('', 'name', 'string', 'e.g. Workday HR, Postgres Core'),
                ('', 'sourceType', 'string', 'DATABASE, HRMS, CRM, S3'),
                ('', 'owner', 'string', 'System owner / DBA'),
                ('', 'status', 'string', 'ACTIVE | INACTIVE | ERROR'),
                ('', 'config', 'string', 'Encrypted connection JSON'),
                ('', 'createdAt', 'datetime', 'Enrollment date'),
            ]
        },
        {
            'name': 'DataInventoryItem',
            'domain': 'inventory',
            'x': 9.8, 'y': 10.5, 'w': 7.2, 'h': 4.6,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('FK', 'dataSourceId', 'string', '-> DataSource(id)'),
                ('FK', 'purposeId', 'string', '-> ProcessingPurpose(id)'),
                ('', 'name', 'string', 'Aadhaar, Phone, PAN, Salary'),
                ('', 'dataCategory', 'string', 'IDENTIFIER, FINANCIAL...'),
                ('', 'storageLocation', 'string', 'Table / cloud container'),
                ('', 'retentionPeriod', 'string', 'e.g. 7 years (statutory)'),
                ('', 'reviewDate', 'datetime', 'Next scheduled audit date'),
            ]
        },
        {
            'name': 'ConsentEvent',
            'domain': 'consent',
            'x': 9.8, 'y': 3.0, 'w': 7.2, 'h': 4.6,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('', 'subjectReference', 'string', 'Pseudonymous citizen hash'),
                ('FK', 'purposeId', 'string', '-> ProcessingPurpose(id)'),
                ('FK', 'noticePublicationId', 'string', '-> NoticePublication(id)'),
                ('', 'eventType', 'string', 'GRANTED | WITHDRAWN | UPD'),
                ('', 'channel', 'string', 'PORTAL, MOBILE_APP, PAPER'),
                ('', 'occurredAt', 'datetime', 'Immutable timestamp'),
            ]
        },

        # =========================================================================
        # COLUMN 3: DOMAIN 3 (DATA PRINCIPAL RIGHTS - DPR ENGINE)
        # =========================================================================
        {
            'name': 'DataPrincipalRequest',
            'domain': 'rights',
            'x': 18.2, 'y': 22.0, 'w': 7.4, 'h': 6.1,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('UK', 'referenceNumber', 'string', 'e.g. DPR-2026-0089'),
                ('', 'requesterName', 'string', 'Citizen verified name'),
                ('', 'requesterEmail', 'string', 'Citizen email contact'),
                ('', 'requesterPhone', 'string', 'Citizen phone contact'),
                ('', 'identityVerificationStatus', 'string', 'UNVERIFIED | VERIFIED'),
                ('', 'requestType', 'string', 'ACCESS | CORRECTION | ERASE'),
                ('', 'status', 'string', 'INTAKE, REVIEW, COMPLETED'),
                ('', 'priority', 'string', 'LOW | MEDIUM | HIGH | URG'),
                ('', 'dueAt', 'datetime', 'Statutory SLA countdown'),
                ('', 'closedAt', 'datetime', 'Final resolution timestamp'),
            ]
        },
        {
            'name': 'RequestTask',
            'domain': 'rights',
            'x': 18.2, 'y': 15.5, 'w': 7.4, 'h': 4.1,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'requestId', 'string', '-> DataPrincipalRequest(id)'),
                ('', 'title', 'string', 'Fulfillment task description'),
                ('', 'description', 'string', 'Data extraction instructions'),
                ('', 'assignedTo', 'string', 'Assignee officer ID'),
                ('', 'status', 'string', 'PENDING | IN_PROGRESS | DONE'),
                ('', 'dueAt', 'datetime', 'Sub-task resolution deadline'),
                ('', 'completedAt', 'datetime', 'Completion timestamp'),
            ]
        },
        {
            'name': 'RequestApproval',
            'domain': 'rights',
            'x': 18.2, 'y': 9.2, 'w': 7.4, 'h': 4.3,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('FK', 'requestId', 'string', '-> DataPrincipalRequest(id)'),
                ('', 'targetType', 'string', 'REQUEST | RETENTION_ERASURE'),
                ('', 'targetId', 'string', 'Target entity record ID'),
                ('', 'requestedBy', 'string', 'Handler officer identity'),
                ('', 'decidedBy', 'string', 'DPO authorized signatory'),
                ('', 'decision', 'string', 'PENDING | APPROVED | REJECT'),
                ('', 'decidedAt', 'datetime', 'Dual-approval timestamp'),
            ]
        },
        {
            'name': 'RequestStatusEvent',
            'domain': 'rights',
            'x': 18.2, 'y': 3.0, 'w': 7.4, 'h': 4.2,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'requestId', 'string', '-> DataPrincipalRequest(id)'),
                ('', 'fromStatus', 'string', 'Previous lifecycle phase'),
                ('', 'toStatus', 'string', 'New lifecycle phase'),
                ('', 'actorId', 'string', 'Acting officer or system bot'),
                ('', 'reason', 'string', 'Transition rationale note'),
                ('', 'occurredAt', 'datetime', 'State audit timestamp'),
            ]
        },

        # =========================================================================
        # COLUMN 4: DOMAIN 3 CONT. & DOMAIN 4 (RETENTION & ERASURE)
        # =========================================================================
        {
            'name': 'RequestCommunication',
            'domain': 'rights',
            'x': 26.8, 'y': 24.0, 'w': 7.2, 'h': 4.1,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'requestId', 'string', '-> DataPrincipalRequest(id)'),
                ('', 'channel', 'string', 'EMAIL | SMS | PORTAL'),
                ('', 'direction', 'string', 'INBOUND | OUTBOUND'),
                ('', 'sender', 'string', 'Sender / DPO Officer'),
                ('', 'subject', 'string', 'Notification subject'),
                ('', 'message', 'string', 'Encrypted message text'),
                ('', 'sentAt', 'datetime', 'Dispatch timestamp'),
            ]
        },
        {
            'name': 'RetentionPolicy',
            'domain': 'retention',
            'x': 26.8, 'y': 17.5, 'w': 7.2, 'h': 4.3,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('', 'name', 'string', 'Policy e.g. Customer Inactive'),
                ('', 'scope', 'string', 'System or data category scope'),
                ('', 'retentionDays', 'int', 'Duration e.g. 1825 (5 yrs)'),
                ('', 'reviewInterval', 'string', 'MONTHLY | QUARTERLY'),
                ('', 'owner', 'string', 'Compliance officer'),
                ('', 'status', 'string', 'ACTIVE | ARCHIVED'),
            ]
        },
        {
            'name': 'RetentionReview',
            'domain': 'retention',
            'x': 26.8, 'y': 11.2, 'w': 7.2, 'h': 4.3,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'policyId', 'string', '-> RetentionPolicy(id)'),
                ('', 'status', 'string', 'SCHEDULED | DRY_RUN | DONE'),
                ('', 'candidateCount', 'int', 'Number of flagged records'),
                ('', 'candidateDetails', 'string', 'JSON candidate references'),
                ('', 'reviewedBy', 'string', 'Reviewer officer identity'),
                ('', 'startedAt', 'datetime', 'Review start timestamp'),
                ('', 'completedAt', 'datetime', 'Review conclusion timestamp'),
            ]
        },
        {
            'name': 'RetentionException',
            'domain': 'retention',
            'x': 26.8, 'y': 6.0, 'w': 7.2, 'h': 3.8,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('FK', 'policyId', 'string', '-> RetentionPolicy(id)'),
                ('', 'reason', 'string', 'Legal exemption rationale'),
                ('', 'status', 'string', 'ACTIVE | EXPIRED | REVOKED'),
                ('', 'legalHoldReason', 'string', 'Section 8(7) litigation hold'),
                ('', 'expiresAt', 'datetime', 'Hold expiration date'),
            ]
        },
        {
            'name': 'DeletionVerification',
            'domain': 'retention',
            'x': 26.8, 'y': 0.8, 'w': 7.2, 'h': 4.0,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('FK', 'connectorJobId', 'string', '-> ConnectorJob(id)'),
                ('', 'verificationStatus', 'string', 'VERIFIED | PARTIAL | FAIL'),
                ('', 'verificationMethod', 'string', 'HASH_MATCH | ABSENCE_CHK'),
                ('', 'verifiedBy', 'string', 'Auditor / System daemon'),
                ('', 'verifiedAt', 'datetime', 'Cryptographic verification'),
            ]
        },

        # =========================================================================
        # COLUMN 5: DOMAIN 6 (CONNECTORS) & DOMAIN 7 (INCIDENTS & AUDIT)
        # =========================================================================
        {
            'name': 'ConnectorInstance',
            'domain': 'connector',
            'x': 35.2, 'y': 24.0, 'w': 7.2, 'h': 4.2,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('', 'name', 'string', 'Acme Mumbai On-Premise Node'),
                ('UK', 'machineTokenHash', 'string', 'SHA-256 bearer token'),
                ('', 'version', 'string', 'Daemon version e.g. 1.2.0'),
                ('', 'status', 'string', 'ENROLLED | ACTIVE | OFFLINE'),
                ('', 'capabilities', 'string', 'Allowlist JSON actions'),
                ('', 'lastSeenAt', 'datetime', '15s Heartbeat ping'),
            ]
        },
        {
            'name': 'ConnectorJob',
            'domain': 'connector',
            'x': 35.2, 'y': 17.5, 'w': 7.2, 'h': 4.6,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('FK', 'connectorInstanceId', 'string', '-> ConnectorInstance(id)'),
                ('FK', 'dataSourceId', 'string', '-> DataSource(id)'),
                ('', 'jobType', 'string', 'DISCOVERY | READ | ERASURE'),
                ('', 'status', 'string', 'PENDING | CLAIMED | DONE'),
                ('UK', 'idempotencyKey', 'string', 'UUID idempotency guard'),
                ('', 'resultMetadata', 'string', 'Masked summary JSON'),
                ('', 'completedAt', 'datetime', 'Job completion timestamp'),
            ]
        },
        {
            'name': 'ConnectorJobEvent',
            'domain': 'connector',
            'x': 35.2, 'y': 12.0, 'w': 7.2, 'h': 3.8,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'jobId', 'string', '-> ConnectorJob(id)'),
                ('', 'eventType', 'string', 'CLAIMED | STARTED | DONE'),
                ('', 'details', 'string', 'Event payload metadata'),
                ('', 'correlationId', 'string', 'Distributed trace UUID'),
                ('', 'occurredAt', 'datetime', 'Event timestamp'),
            ]
        },
        {
            'name': 'Incident',
            'domain': 'audit',
            'x': 35.2, 'y': 6.5, 'w': 7.2, 'h': 4.3,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('UK', 'referenceNumber', 'string', 'e.g. INC-2026-0042'),
                ('', 'title', 'string', 'Breach / Security Incident'),
                ('', 'severity', 'string', 'LOW | MEDIUM | HIGH | CRIT'),
                ('', 'status', 'string', 'REPORTED | TRIAGING | CLOSED'),
                ('', 'discoveredAt', 'datetime', '72h DPBI timer start'),
                ('', 'closedAt', 'datetime', 'Closure timestamp'),
            ]
        },
        {
            'name': 'AuditEvent',
            'domain': 'audit',
            'x': 35.2, 'y': 0.8, 'w': 7.2, 'h': 4.4,
            'fields': [
                ('PK', 'id', 'string', 'cuid primary key'),
                ('FK', 'organizationId', 'string', '-> Organization(id)'),
                ('', 'actorId', 'string', 'User / Service identity'),
                ('', 'action', 'string', 'AUTH_LOGIN, DPO_APPROVE...'),
                ('', 'entity', 'string', 'Table / Object modified'),
                ('', 'entityId', 'string', 'Target record ID'),
                ('UK', 'eventHash', 'string', 'SHA-256 tamper-evident hash'),
                ('', 'previousHash', 'string', 'Cryptographic block link'),
                ('', 'timestamp', 'datetime', 'Append-only event clock'),
            ]
        },
    ]

    # Quick map for table bounds
    table_map = {t['name']: t for t in tables}

    # Draw Domain Groups (Background bounding boxes)
    domain_groups = [
        {'title': 'DOMAIN 1: TENANCY & IDENTITY', 'color': '#1e3a8a', 'x': 1.0, 'y': 13.8, 'w': 8.0, 'h': 14.8},
        {'title': 'DOMAIN 5: PRIVACY NOTICES', 'color': '#065f46', 'x': 1.0, 'y': 2.3, 'w': 8.0, 'h': 10.7},
        {'title': 'DOMAIN 2: DATA INVENTORY & LAWFUL PURPOSES (RoPA)', 'color': '#115e59', 'x': 9.3, 'y': 9.8, 'w': 8.2, 'h': 18.8},
        {'title': 'CONSENT LEDGER', 'color': '#065f46', 'x': 9.3, 'y': 2.3, 'w': 8.2, 'h': 6.7},
        {'title': 'DOMAIN 3: DATA PRINCIPAL RIGHTS (DPR) WORKFLOW ENGINE', 'color': '#581c87', 'x': 17.7, 'y': 2.3, 'w': 8.4, 'h': 26.3},
        {'title': 'DPR COMM & RETENTION GOVERNANCE', 'color': '#7c2d12', 'x': 26.3, 'y': 0.3, 'w': 8.2, 'h': 28.3},
        {'title': 'DOMAIN 6: DATA CONNECTORS & DOMAIN 7: AUDIT / INCIDENTS', 'color': '#0c4a6e', 'x': 34.7, 'y': 0.3, 'w': 8.2, 'h': 28.3},
    ]

    for dg in domain_groups:
        rect = FancyBboxPatch(
            (dg['x'], dg['y']), dg['w'], dg['h'],
            boxstyle="round,pad=0.2,rounding_size=0.4",
            facecolor='#0a101f',
            edgecolor=dg['color'],
            linewidth=1.5,
            linestyle='--',
            alpha=0.6,
            zorder=1
        )
        ax.add_patch(rect)
        ax.text(
            dg['x'] + 0.3, dg['y'] + dg['h'] - 0.25,
            dg['title'],
            fontsize=11, fontweight='bold',
            color=dg['color'],
            family='monospace',
            zorder=2
        )

    # Function to draw an Entity Box
    for t in tables:
        dom = palette[t['domain']]
        x, y, w, h = t['x'], t['y'], t['w'], t['h']

        # Card container box
        card = FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.08,rounding_size=0.25",
            facecolor='#0d1527',
            edgecolor=dom['border'],
            linewidth=1.8,
            zorder=3
        )
        ax.add_patch(card)

        # Header title band
        header_height = 0.65
        header = FancyBboxPatch(
            (x, y + h - header_height), w, header_height,
            boxstyle="round,pad=0.08,rounding_size=0.2",
            facecolor=dom['header'],
            edgecolor=dom['border'],
            linewidth=1.0,
            zorder=4
        )
        ax.add_patch(header)

        # Table Name text
        ax.text(
            x + 0.3, y + h - 0.42,
            f"☰ {t['name']}",
            fontsize=13, fontweight='bold',
            color='#ffffff',
            va='center',
            family='sans-serif',
            zorder=5
        )

        # Draw fields
        num_fields = len(t['fields'])
        field_line_spacing = (h - header_height - 0.3) / max(num_fields, 1)

        for i, (key_type, field_name, data_type, note) in enumerate(t['fields']):
            fy = y + h - header_height - 0.3 - (i * field_line_spacing)

            # Badge indicator
            badge_color = '#334155'
            badge_text_color = '#94a3b8'
            if key_type == 'PK':
                badge_color = '#eab308'  # Gold
                badge_text_color = '#000000'
            elif key_type == 'FK':
                badge_color = '#38bdf8'  # Light Blue
                badge_text_color = '#000000'
            elif key_type == 'UK':
                badge_color = '#a855f7'  # Purple
                badge_text_color = '#ffffff'

            if key_type:
                # Key Badge pill
                badge = FancyBboxPatch(
                    (x + 0.25, fy - 0.12), 0.55, 0.26,
                    boxstyle="round,pad=0.02,rounding_size=0.08",
                    facecolor=badge_color,
                    edgecolor='none',
                    zorder=5
                )
                ax.add_patch(badge)
                ax.text(
                    x + 0.52, fy + 0.01,
                    key_type,
                    fontsize=8, fontweight='heavy',
                    color=badge_text_color,
                    ha='center', va='center',
                    family='monospace',
                    zorder=6
                )

            # Field name
            col_x = x + 0.95 if key_type else x + 0.35
            ax.text(
                col_x, fy + 0.01,
                field_name,
                fontsize=9.5, fontweight='semibold',
                color='#f1f5f9',
                va='center',
                family='monospace',
                zorder=5
            )

            # Data Type
            ax.text(
                x + w - 0.25, fy + 0.01,
                data_type,
                fontsize=8.5, fontstyle='italic',
                color='#64748b',
                ha='right', va='center',
                family='monospace',
                zorder=5
            )

    # Relationships (Lines & Arrows)
    # Format: (from_table, to_table, label, color)
    relationships = [
        ('Organization', 'OrganizationMembership', '1:N', '#3b82f6'),
        ('UserIdentity', 'OrganizationMembership', '1:N', '#3b82f6'),
        ('Organization', 'DataSource', '1:N', '#14b8a6'),
        ('Organization', 'ProcessingPurpose', '1:N', '#14b8a6'),
        ('DataSource', 'DataInventoryItem', '1:N', '#14b8a6'),
        ('ProcessingPurpose', 'DataInventoryItem', '1:N', '#14b8a6'),
        ('Organization', 'PrivacyNotice', '1:N', '#22c55e'),
        ('PrivacyNotice', 'NoticePublication', '1:N', '#22c55e'),
        ('ProcessingPurpose', 'ConsentEvent', '1:N', '#22c55e'),
        ('NoticePublication', 'ConsentEvent', '1:N', '#22c55e'),
        ('Organization', 'DataPrincipalRequest', '1:N', '#8b5cf6'),
        ('DataPrincipalRequest', 'RequestTask', '1:N', '#8b5cf6'),
        ('DataPrincipalRequest', 'RequestApproval', '1:N', '#8b5cf6'),
        ('DataPrincipalRequest', 'RequestStatusEvent', '1:N', '#8b5cf6'),
        ('DataPrincipalRequest', 'RequestCommunication', '1:N', '#8b5cf6'),
        ('Organization', 'RetentionPolicy', '1:N', '#f97316'),
        ('RetentionPolicy', 'RetentionReview', '1:N', '#f97316'),
        ('RetentionPolicy', 'RetentionException', '1:N', '#f97316'),
        ('Organization', 'ConnectorInstance', '1:N', '#0ea5e9'),
        ('ConnectorInstance', 'ConnectorJob', '1:N', '#0ea5e9'),
        ('DataSource', 'ConnectorJob', '1:N', '#0ea5e9'),
        ('ConnectorJob', 'ConnectorJobEvent', '1:N', '#0ea5e9'),
        ('ConnectorJob', 'DeletionVerification', '1:N', '#f97316'),
        ('Organization', 'Incident', '1:N', '#f43f5e'),
        ('Organization', 'AuditEvent', '1:N', '#f43f5e'),
    ]

    for from_tbl, to_tbl, rel_label, rel_color in relationships:
        t1 = table_map[from_tbl]
        t2 = table_map[to_tbl]

        # Calculate best connection points
        x1_center = t1['x'] + t1['w'] / 2.0
        y1_center = t1['y'] + t1['h'] / 2.0
        x2_center = t2['x'] + t2['w'] / 2.0
        y2_center = t2['y'] + t2['h'] / 2.0

        if abs(x1_center - x2_center) < 2.0:
            # Vertical connection in same column
            if y1_center > y2_center:
                start_x, start_y = x1_center, t1['y']
                end_x, end_y = x2_center, t2['y'] + t2['h']
            else:
                start_x, start_y = x1_center, t1['y'] + t1['h']
                end_x, end_y = x2_center, t2['y']
            rad = 0.0
        else:
            # Horizontal / diagonal connection
            if x1_center < x2_center:
                start_x, start_y = t1['x'] + t1['w'], y1_center
                end_x, end_y = t2['x'], y2_center
            else:
                start_x, start_y = t1['x'], y1_center
                end_x, end_y = t2['x'] + t2['w'], y2_center
            rad = 0.15 if y1_center < y2_center else -0.15

        arrow = FancyArrowPatch(
            (start_x, start_y), (end_x, end_y),
            connectionstyle=f"arc3,rad={rad}",
            arrowstyle="-|>",
            mutation_scale=14,
            linewidth=1.4,
            color=rel_color,
            alpha=0.55,
            linestyle='-',
            zorder=2
        )
        ax.add_patch(arrow)

    # Master Diagram Header Banner
    banner = FancyBboxPatch(
        (1.0, 29.2), 43.0, 2.2,
        boxstyle="round,pad=0.2,rounding_size=0.3",
        facecolor='#0b1329',
        edgecolor='#1e293b',
        linewidth=2.0,
        zorder=10
    )
    ax.add_patch(banner)

    # Title & Subtitle
    ax.text(
        1.8, 30.5,
        "DPDP Compliance Management System — Complete Entity-Relationship (ER) Diagram",
        fontsize=22, fontweight='bold',
        color='#ffffff',
        family='sans-serif',
        zorder=11
    )
    ax.text(
        1.8, 29.8,
        "Neon Cloud PostgreSQL 16 · Prisma ORM · 25 Models · 7 Core Domains · SHA-256 Tamper-Evident Ledger · Outbound Polling Architecture",
        fontsize=12,
        color='#94a3b8',
        family='sans-serif',
        zorder=11
    )

    # Legend inside header
    legend_items = [
        ('PK', '#eab308', '#000000', 'Primary Key'),
        ('FK', '#38bdf8', '#000000', 'Foreign Key'),
        ('UK', '#a855f7', '#ffffff', 'Unique Constraint'),
        ('1:N', '#10b981', '#000000', 'One-to-Many Rel'),
    ]
    lx = 34.0
    for ltag, lcolor, ltext_color, ldesc in legend_items:
        badge = FancyBboxPatch(
            (lx, 30.2), 0.7, 0.35,
            boxstyle="round,pad=0.04,rounding_size=0.1",
            facecolor=lcolor,
            edgecolor='none',
            zorder=11
        )
        ax.add_patch(badge)
        ax.text(
            lx + 0.35, 30.37,
            ltag,
            fontsize=9, fontweight='heavy',
            color=ltext_color,
            ha='center', va='center',
            family='monospace',
            zorder=12
        )
        ax.text(
            lx + 0.85, 30.37,
            ldesc,
            fontsize=10,
            color='#cbd5e1',
            va='center',
            family='sans-serif',
            zorder=12
        )
        lx += 2.4

    # Domain Badges Bar in Header
    domain_legend = [
        ('Tenancy & Auth', '#3b82f6'),
        ('RoPA & Inventory', '#14b8a6'),
        ('DPR Rights Workflow', '#8b5cf6'),
        ('Retention & Erasure', '#f97316'),
        ('Consent & Notices', '#22c55e'),
        ('Connectors', '#0ea5e9'),
        ('Audit & Incidents', '#f43f5e'),
    ]
    dx = 1.8
    for dname, dcolor in domain_legend:
        dot = patches.Circle((dx, 29.45), 0.12, facecolor=dcolor, edgecolor='none', zorder=11)
        ax.add_patch(dot)
        ax.text(
            dx + 0.25, 29.45,
            dname,
            fontsize=10, fontweight='medium',
            color='#e2e8f0',
            va='center',
            family='sans-serif',
            zorder=11
        )
        dx += 6.0

    # Set canvas viewport limits
    ax.set_xlim(0, 45)
    ax.set_ylim(0, 32)
    ax.axis('off')

    plt.subplots_adjust(left=0.01, right=0.99, top=0.99, bottom=0.01)

    # Save high-res PNG and SVG
    png_path = r"c:\Users\USER\Desktop\DPDP\DPDP_ER_Diagram.png"
    svg_path = r"c:\Users\USER\Desktop\DPDP\DPDP_ER_Diagram.svg"

    print("Rendering DPDP_ER_Diagram.png (high resolution 150 DPI)...")
    plt.savefig(png_path, dpi=150, facecolor=fig.get_facecolor(), edgecolor='none', bbox_inches='tight')
    print("Rendering DPDP_ER_Diagram.svg (vector format)...")
    plt.savefig(svg_path, format='svg', facecolor=fig.get_facecolor(), edgecolor='none', bbox_inches='tight')
    plt.close()
    print("Export successful!")

if __name__ == '__main__':
    generate_er_diagram()

