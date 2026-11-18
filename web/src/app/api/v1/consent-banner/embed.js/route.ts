import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/server/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const tenantSlug = searchParams.get('tenant') || 'acme-tech';
  const origin = req.nextUrl.origin || 'http://localhost:3000';

  // Fetch tenant info
  const org = await prisma.organization.findUnique({
    where: { slug: tenantSlug },
    select: { name: true, slug: true, settings: true },
  });

  const orgName = org?.name || 'Acme Technologies';

  // Generate self-contained, standalone vanilla JavaScript bundle
  const scriptContent = `
(function() {
  'use strict';

  var TENANT_SLUG = "${tenantSlug}";
  var ORG_NAME = "${orgName}";
  var API_BASE = "${origin}";
  var STORAGE_KEY = 'dpdp_consent_' + TENANT_SLUG;

  // Check if consent has already been recorded
  function getStoredConsent() {
    try {
      var item = localStorage.getItem(STORAGE_KEY);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      return null;
    }
  }

  function saveConsent(consent) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
    } catch (e) {}

    // Dispatch DOM event for Google Tag Manager / Host scripts
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('dpdp:consent_updated', { detail: consent }));
    }

    // Telemetry to DPDP SaaS backend
    var payload = JSON.stringify({
      tenantSlug: TENANT_SLUG,
      subjectReference: consent.subjectId,
      eventType: consent.allAccepted ? 'GRANTED' : (consent.allRejected ? 'WITHDRAWN' : 'PREFERENCE_UPDATE'),
      categories: consent.categories,
      channel: 'WEB_BANNER',
      occurredAt: new Date().toISOString()
    });

    if (navigator.sendBeacon) {
      navigator.sendBeacon(API_BASE + '/api/v1/consent-banner/consent', new Blob([payload], { type: 'application/json' }));
    } else {
      fetch(API_BASE + '/api/v1/consent-banner/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true
      }).catch(function() {});
    }
  }

  // Create UI styles and banner
  function renderBanner() {
    if (document.getElementById('dpdp-consent-banner-root')) return;

    var style = document.createElement('style');
    style.id = 'dpdp-consent-banner-styles';
    style.innerHTML = \`
      #dpdp-consent-banner-root {
        position: fixed;
        bottom: 20px;
        left: 20px;
        right: 20px;
        max-width: 600px;
        margin: 0 auto;
        background: #ffffff;
        color: #0f172a;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        line-height: 1.5;
        border-radius: 16px;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
        border: 1px solid #e2e8f0;
        z-index: 99999999;
        padding: 20px;
        animation: dpdpSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      }
      @keyframes dpdpSlideUp {
        from { transform: translateY(30px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }
      .dpdp-banner-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 8px;
      }
      .dpdp-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: #eff6ff;
        color: #1d4ed8;
        padding: 2px 8px;
        border-radius: 9999px;
        font-size: 11px;
        font-weight: 600;
        border: 1px solid #dbeafe;
      }
      .dpdp-title {
        font-size: 14px;
        font-weight: 700;
        color: #0f172a;
      }
      .dpdp-body {
        color: #475569;
        font-size: 12px;
        margin-bottom: 16px;
      }
      .dpdp-link {
        color: #2563eb;
        text-decoration: underline;
        cursor: pointer;
      }
      .dpdp-categories {
        display: none;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 16px;
      }
      .dpdp-cat-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 0;
        border-bottom: 1px solid #f1f5f9;
        font-size: 12px;
      }
      .dpdp-cat-row:last-child {
        border-bottom: none;
      }
      .dpdp-cat-title {
        font-weight: 600;
        color: #1e293b;
      }
      .dpdp-cat-desc {
        font-size: 10px;
        color: #64748b;
      }
      .dpdp-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .dpdp-btn {
        padding: 8px 14px;
        border-radius: 10px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        border: none;
        transition: all 0.15s ease;
      }
      .dpdp-btn-primary {
        background: #0f172a;
        color: #ffffff;
      }
      .dpdp-btn-primary:hover {
        background: #1e293b;
      }
      .dpdp-btn-secondary {
        background: #ffffff;
        color: #334155;
        border: 1px solid #cbd5e1;
      }
      .dpdp-btn-secondary:hover {
        background: #f8fafc;
      }
      .dpdp-btn-text {
        background: transparent;
        color: #64748b;
        text-decoration: underline;
        font-size: 11px;
      }
      .dpdp-switch {
        position: relative;
        display: inline-block;
        width: 34px;
        height: 20px;
      }
      .dpdp-switch input {
        opacity: 0;
        width: 0;
        height: 0;
      }
      .dpdp-slider {
        position: absolute;
        cursor: pointer;
        top: 0; left: 0; right: 0; bottom: 0;
        background-color: #cbd5e1;
        transition: .3s;
        border-radius: 20px;
      }
      .dpdp-slider:before {
        position: absolute;
        content: "";
        height: 14px;
        width: 14px;
        left: 3px;
        bottom: 3px;
        background-color: white;
        transition: .3s;
        border-radius: 50%;
      }
      input:checked + .dpdp-slider {
        background-color: #2563eb;
      }
      input:disabled + .dpdp-slider {
        background-color: #94a3b8;
        cursor: not-allowed;
      }
      input:checked + .dpdp-slider:before {
        transform: translateX(14px);
      }
    \`;
    document.head.appendChild(style);

    var container = document.createElement('div');
    container.id = 'dpdp-consent-banner-root';
    container.innerHTML = \`
      <div class="dpdp-banner-header">
        <span class="dpdp-badge">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          DPDP 2023 Compliant
        </span>
        <span class="dpdp-title">Cookie & Data Privacy Notice</span>
      </div>
      <div class="dpdp-body">
        <strong>\${ORG_NAME}</strong> requests your explicit consent to process non-essential cookies and analytics tracking in accordance with the Indian Digital Personal Data Protection Act (DPDP Act 2023). 
        You have the legal right to give, deny, or withdraw consent at any time.
        <a href="\${API_BASE}/portal/\${TENANT_SLUG}" target="_blank" class="dpdp-link">Read Privacy Notice ↗</a>
      </div>

      <div class="dpdp-categories" id="dpdp-categories-panel">
        <div class="dpdp-cat-row">
          <div>
            <div class="dpdp-cat-title">Strictly Necessary Cookies</div>
            <div class="dpdp-cat-desc">Required for security, authentication, and core functionality. Cannot be disabled.</div>
          </div>
          <div>
            <label class="dpdp-switch">
              <input type="checkbox" checked disabled>
              <span class="dpdp-slider"></span>
            </label>
          </div>
        </div>

        <div class="dpdp-cat-row">
          <div>
            <div class="dpdp-cat-title">Performance & Analytics</div>
            <div class="dpdp-cat-desc">Helps us understand website usage without identifying you personally.</div>
          </div>
          <div>
            <label class="dpdp-switch">
              <input type="checkbox" id="dpdp-toggle-analytics" checked>
              <span class="dpdp-slider"></span>
            </label>
          </div>
        </div>

        <div class="dpdp-cat-row">
          <div>
            <div class="dpdp-cat-title">Marketing & Personalization</div>
            <div class="dpdp-cat-desc">Used to display tailored notices and relevant services.</div>
          </div>
          <div>
            <label class="dpdp-switch">
              <input type="checkbox" id="dpdp-toggle-marketing">
              <span class="dpdp-slider"></span>
            </label>
          </div>
        </div>
      </div>

      <div class="dpdp-actions">
        <button class="dpdp-btn dpdp-btn-primary" id="dpdp-accept-all">Accept All</button>
        <button class="dpdp-btn dpdp-btn-secondary" id="dpdp-reject-non-essential">Reject Non-Essential</button>
        <button class="dpdp-btn dpdp-btn-text" id="dpdp-toggle-pref">Customize Preferences</button>
      </div>
    \`;

    document.body.appendChild(container);

    // Event Listeners
    var prefPanel = document.getElementById('dpdp-categories-panel');
    var togglePrefBtn = document.getElementById('dpdp-toggle-pref');

    togglePrefBtn.addEventListener('click', function() {
      var isHidden = prefPanel.style.display === 'none' || !prefPanel.style.display;
      prefPanel.style.display = isHidden ? 'block' : 'none';
      togglePrefBtn.textContent = isHidden ? 'Save & Close Preferences' : 'Customize Preferences';
    });

    function getOrCreateSubjectId() {
      var subId = localStorage.getItem('dpdp_subject_id');
      if (!subId) {
        subId = 'dpdp-sub-' + Math.random().toString(36).substring(2, 12) + '-' + Date.now().toString(36);
        localStorage.setItem('dpdp_subject_id', subId);
      }
      return subId;
    }

    document.getElementById('dpdp-accept-all').addEventListener('click', function() {
      var consent = {
        subjectId: getOrCreateSubjectId(),
        allAccepted: true,
        allRejected: false,
        categories: {
          necessary: true,
          analytics: true,
          marketing: true
        },
        timestamp: new Date().toISOString()
      };
      saveConsent(consent);
      container.remove();
    });

    document.getElementById('dpdp-reject-non-essential').addEventListener('click', function() {
      var consent = {
        subjectId: getOrCreateSubjectId(),
        allAccepted: false,
        allRejected: true,
        categories: {
          necessary: true,
          analytics: false,
          marketing: false
        },
        timestamp: new Date().toISOString()
      };
      saveConsent(consent);
      container.remove();
    });
  }

  // Check stored consent on initial page load
  var existing = getStoredConsent();
  if (!existing) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', renderBanner);
    } else {
      renderBanner();
    }
  }

  // Public SDK API for developer control
  window.DPDPConsent = {
    getConsent: getStoredConsent,
    showPreferences: renderBanner,
    hasConsent: function(category) {
      var c = getStoredConsent();
      return c && c.categories ? !!c.categories[category] : false;
    }
  };
})();
`;

  return new NextResponse(scriptContent, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=60',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
