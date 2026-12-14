'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  FileText,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Shield,
  ArrowRight,
  Send,
  HelpCircle,
  Lock,
  Building2,
  Mail,
  Copy,
  ExternalLink,
  ChevronRight,
  Database,
  Check,
  Globe,
  Users,
  X,
  Phone,
  MapPin,
  MessageSquare,
} from 'lucide-react';

interface PublishedNoticeItem {
  id: string;
  name: string;
  language: string;
  version: string;
  title: string;
  content: string;
  contentHash: string;
  publishedAt: string;
}

interface OrgData {
  id: string;
  name: string;
  slug: string;
  status: string;
  industry?: string;
  dpoName?: string;
  dpoEmail?: string;
  dpoPhone?: string;
  dpoAddress?: string;
  publishedNotices?: PublishedNoticeItem[];
}

export default function TenantCitizenPortalPage({
  params,
}: {
  params: { slug: string };
}) {
  const routerParams = useParams();
  const slug = (params?.slug || routerParams?.slug || '') as string;

  const [org, setOrg] = useState<OrgData | null>(null);
  const [orgLoading, setOrgLoading] = useState(true);
  const [orgNotFound, setOrgNotFound] = useState(false);

  const [activeTab, setActiveTab] = useState<'submit' | 'track'>('submit');

  // Submission Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [requestType, setRequestType] = useState('ACCESS');
  const [priority, setPriority] = useState('MEDIUM');
  const [notes, setNotes] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Section 9 Minor / Parental Consent State
  const [isMinor, setIsMinor] = useState(false);
  const [parentName, setParentName] = useState('');
  const [parentContact, setParentContact] = useState('');
  const [parentRelationship, setParentRelationship] = useState('FATHER');
  const [verificationMethod, setVerificationMethod] = useState('AADHAAR_OTP');
  const [parentConfirmed, setParentConfirmed] = useState(false);

  // Section 12 Correction / Updating State
  const [correctionFullName, setCorrectionFullName] = useState('');
  const [correctionPhone, setCorrectionPhone] = useState('');
  const [correctionCity, setCorrectionCity] = useState('');
  const [correctionPan, setCorrectionPan] = useState('');

  // Section 14 Nominee State
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeRelationship, setNomineeRelationship] = useState('SPOUSE');
  const [nomineeContact, setNomineeContact] = useState('');

  // Tracking State
  const [searchRef, setSearchRef] = useState('');
  const [trackedRequest, setTrackedRequest] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Contact DPO Modal State
  const [showDpoModal, setShowDpoModal] = useState(false);
  const [dpoModalTab, setDpoModalTab] = useState<'info' | 'message'>('info');
  const [dpoCopied, setDpoCopied] = useState(false);
  const [dpoMessageName, setDpoMessageName] = useState('');
  const [dpoMessageEmail, setDpoMessageEmail] = useState('');
  const [dpoMessageText, setDpoMessageText] = useState('');
  const [dpoMessageSending, setDpoMessageSending] = useState(false);
  const [dpoMessageSuccess, setDpoMessageSuccess] = useState<string | null>(null);

  // Dedicated Statutory Privacy Policy Modal State
  const [showPrivacyPolicyModal, setShowPrivacyPolicyModal] = useState(false);
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(null);

  // Form highlight state
  const [isGrievanceHighlighted, setIsGrievanceHighlighted] = useState(false);

  // Live Consumer-Facing Cookie Banner State
  const [cookieConsent, setCookieConsent] = useState<'GRANTED' | 'REJECTED' | null>(null);
  const [showCookieToast, setShowCookieToast] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`dpdp_cookie_consent_${slug}`);
      if (saved) {
        setCookieConsent(saved as 'GRANTED' | 'REJECTED');
      }
    } catch {}
  }, [slug]);

  const handleConsentDecision = async (decision: 'GRANTED' | 'REJECTED') => {
    try {
      localStorage.setItem(`dpdp_cookie_consent_${slug}`, decision);
    } catch {}
    setCookieConsent(decision);
    setShowCookieToast(true);
    setTimeout(() => setShowCookieToast(false), 4000);

    // Dispatch telemetry to DPDP Compliance engine
    try {
      await fetch('/api/v1/consent-banner/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantSlug: slug,
          subjectReference: `citizen-${Date.now().toString(36)}`,
          eventType: decision,
          channel: 'PORTAL_PUBLIC_BANNER',
        }),
      });
    } catch {}
  };

  const handleDirectDpoGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dpoMessageEmail.trim() || !dpoMessageText.trim()) return;
    setDpoMessageSending(true);
    try {
      const res = await fetch('/api/v1/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          organizationId: org?.id,
          requesterName: dpoMessageName.trim() || 'Citizen Requester',
          requesterEmail: dpoMessageEmail.trim(),
          requestType: 'GRIEVANCE',
          priority: 'HIGH',
          notes: dpoMessageText.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.request) {
        setDpoMessageSuccess(data.request.referenceNumber);
        setDpoMessageText('');
      } else {
        alert(data.error || 'Failed to file grievance with DPO office');
      }
    } catch {
      alert('Network error while filing grievance');
    } finally {
      setDpoMessageSending(false);
    }
  };

  // Fetch organization branding details
  useEffect(() => {
    if (!slug) return;
    setOrgLoading(true);
    fetch(`/api/v1/portal/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!res.ok) {
          if (res.status === 404) setOrgNotFound(true);
          throw new Error('Organization not found');
        }
        return res.json();
      })
      .then((data) => {
        if (data.organization) {
          setOrg(data.organization);
          setOrgNotFound(false);
        }
      })
      .catch((err) => {
        console.error('Error loading organization:', err);
      })
      .finally(() => {
        setOrgLoading(false);
      });
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);

    if (isMinor && (!parentName.trim() || !parentContact.trim() || !parentConfirmed)) {
      setSubmitError('DPDP Section 9 Mandate: Please complete lawful parent/guardian details and confirm declaration.');
      setIsSubmitting(false);
      return;
    }

    if (requestType === 'NOMINATION' && (!nomineeName.trim() || !nomineeContact.trim())) {
      setSubmitError('DPDP Section 14 Mandate: Please provide full legal name and contact details for the designated nominee.');
      setIsSubmitting(false);
      return;
    }

    const correctionFields =
      requestType === 'CORRECTION'
        ? {
            ...(correctionFullName.trim() ? { full_name: correctionFullName.trim() } : {}),
            ...(correctionPhone.trim() ? { phone_number: correctionPhone.trim() } : {}),
            ...(correctionCity.trim() ? { city: correctionCity.trim() } : {}),
            ...(correctionPan.trim() ? { pan_number: correctionPan.trim().toUpperCase() } : {}),
          }
        : undefined;

    if (requestType === 'CORRECTION' && Object.keys(correctionFields || {}).length === 0) {
      setSubmitError('DPDP Section 12 Mandate: Please specify at least one corrected value (Full Name, Mobile Number, City, or PAN) to update.');
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/v1/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          organizationId: org?.id,
          requesterName: fullName,
          requesterEmail: email,
          requesterPhone: phone,
          requestType,
          priority,
          notes,
          isMinor,
          parentName: isMinor ? parentName : undefined,
          parentContact: isMinor ? parentContact : undefined,
          parentRelationship: isMinor ? parentRelationship : undefined,
          verificationMethod: isMinor ? verificationMethod : undefined,
          nomineeName: requestType === 'NOMINATION' ? nomineeName : undefined,
          nomineeContact: requestType === 'NOMINATION' ? nomineeContact : undefined,
          nomineeRelationship: requestType === 'NOMINATION' ? nomineeRelationship : undefined,
          correctionFields,
        }),
      });

      const data = await res.json();
      if (res.ok && data.request) {
        setSubmittedRef(data.request.referenceNumber);
        setFullName('');
        setEmail('');
        setPhone('');
        setNotes('');
        setIsMinor(false);
        setParentName('');
        setParentContact('');
        setParentConfirmed(false);
        setNomineeName('');
        setNomineeContact('');
        setCorrectionFullName('');
        setCorrectionPhone('');
        setCorrectionCity('');
        setCorrectionPan('');
      } else {
        setSubmitError(data.error || 'Failed to submit privacy request.');
      }
    } catch {
      setSubmitError('Network error while submitting request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrack = async (e?: React.FormEvent, refToTrack?: string) => {
    if (e) e.preventDefault();
    const query = (refToTrack || searchRef).trim();
    if (!query) return;

    setIsSearching(true);
    setSearchError(null);
    setTrackedRequest(null);

    try {
      const res = await fetch(`/api/v1/requests?reference=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (res.ok && data.requests && data.requests.length > 0) {
        setTrackedRequest(data.requests[0]);
      } else {
        setSearchError('No matching request found for this reference code.');
      }
    } catch {
      setSearchError('Failed to lookup request status.');
    } finally {
      setIsSearching(false);
    }
  };

  const copyRefToClipboard = () => {
    if (!submittedRef) return;
    navigator.clipboard.writeText(submittedRef);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayName = org?.name || slug.replace(/-/g, ' ').toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16 font-sans">
      {/* Top Organization Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 backdrop-blur-md bg-white/90">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white font-extrabold flex items-center justify-center text-sm shadow-md">
              {displayName.charAt(0)}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 leading-tight">
                {displayName}
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Verified Data Fiduciary</span>
                <span className="text-slate-300">•</span>
                <span className="font-mono text-slate-400">/portal/{slug}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3 text-xs text-slate-600">
            <button
              onClick={() => setShowDpoModal(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition text-slate-700 font-medium cursor-pointer shadow-xs"
            >
              <Mail className="w-3.5 h-3.5 text-indigo-600" />
              <span>Contact DPO</span>
            </button>
            <div className="hidden sm:flex px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold items-center space-x-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>DPDP Act (2023) Compliant</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Hero Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm text-center space-y-4">
          <div className="inline-flex items-center space-x-1.5 px-3.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
            <Shield className="w-3.5 h-3.5 text-indigo-600" />
            <span>DPDP Citizen Privacy Rights Portal (Sections 11–14)</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Exercise Your Personal Data Rights with {displayName}
          </h1>

          <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Under India&apos;s Digital Personal Data Protection Act, you have legal rights to access
            summaries of your stored personal information, demand correction or deletion, nominate
            representatives, or register formal grievances with the Data Protection Officer.
          </p>

          {/* Tab Selector */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 mt-2">
            <button
              type="button"
              onClick={() => setActiveTab('submit')}
              className={`px-6 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'submit'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Submit New Request
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('track')}
              className={`px-6 py-2.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'track'
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Track Request Status
            </button>
          </div>
        </div>

        {/* Tab 1: Submit Request */}
        {activeTab === 'submit' && (
          <div
            id="portal-request-form"
            className={`bg-white rounded-3xl p-6 sm:p-10 border shadow-sm transition-all duration-300 ${
              isGrievanceHighlighted
                ? 'border-indigo-500 ring-4 ring-indigo-100 shadow-indigo-100'
                : 'border-slate-200'
            }`}
          >
            {isGrievanceHighlighted && (
              <div className="mb-6 p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-between text-indigo-950 text-xs animate-in fade-in">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-5 h-5 text-indigo-600 shrink-0" />
                  <div>
                    <div className="font-bold text-indigo-900">
                      Form Configured: Statutory Grievance Redressal (DPDP Act Section 13)
                    </div>
                    <div className="text-indigo-700 text-[11px] mt-0.5">
                      Your request category is automatically preset to formal grievance for direct escalation to {org?.dpoName || 'the Data Protection Officer'}.
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsGrievanceHighlighted(false)}
                  className="text-indigo-600 hover:text-indigo-900 font-bold p-1.5 rounded-lg hover:bg-indigo-100 transition cursor-pointer"
                  title="Dismiss banner"
                >
                  ✕
                </button>
              </div>
            )}
            {submittedRef ? (
              <div className="text-center py-8 space-y-5">
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-2xl font-bold text-slate-900">
                    Privacy Request Registered!
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Your request has been filed with <strong>{displayName}</strong>.
                    Save your unique tracking reference code:
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 max-w-md mx-auto">
                  <div className="px-5 py-3 rounded-xl bg-slate-900 text-indigo-300 font-mono text-base font-bold tracking-wider select-all shadow-inner">
                    {submittedRef}
                  </div>
                  <button
                    onClick={copyRefToClipboard}
                    className="p-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition text-slate-600"
                    title="Copy reference code"
                  >
                    {copied ? <Check className="w-5 h-5 text-emerald-600" /> : <Copy className="w-5 h-5" />}
                  </button>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 max-w-lg mx-auto text-left">
                  <div className="font-semibold text-slate-900 mb-1">What happens next?</div>
                  <ul className="list-disc list-inside space-y-1 text-slate-600">
                    <li>The Compliance Officer / DPO has been notified to review your request.</li>
                    <li>Connected internal database stores will be queried according to DPDP workflows.</li>
                    <li>You will receive updates directly or can track in real time using the button below.</li>
                  </ul>
                </div>

                <div className="pt-2 flex justify-center gap-3">
                  <button
                    onClick={() => {
                      setSearchRef(submittedRef);
                      setActiveTab('track');
                      handleTrack(undefined, submittedRef);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow transition"
                  >
                    Track Request Now →
                  </button>
                  <button
                    onClick={() => setSubmittedRef(null)}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-base font-bold text-slate-900">
                    Data Principal Identification & Details
                  </h2>
                  <p className="text-xs text-slate-500">
                    Provide the identity information registered with {displayName}.
                  </p>
                </div>

                {submitError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Full Legal Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ramesh Sundaram"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Registered Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. ramesh.sundaram@gmail.com"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Mobile / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Request Category (DPDP Act, 2023) *
                    </label>
                    <select
                      value={requestType}
                      onChange={(e) => setRequestType(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white font-medium text-slate-800"
                    >
                      <option value="ACCESS">Section 11: Summary of Personal Data & Processing Activities</option>
                      <option value="CORRECTION">Section 12: Correction & Updating Inaccurate Personal Data</option>
                      <option value="ERASURE">Section 12(3): Complete Erasure / Right to be Forgotten</option>
                      <option value="NOMINATION">Section 14: Register Data Principal Nominee</option>
                      <option value="GRIEVANCE">Section 13: Grievance Redressal with Compliance Officer</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Specific Details or Scope of Request
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Provide any specific account IDs, customer numbers, or context to help identify your records..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                {/* DPDP Section 12: Correction & Updating Structured Fields */}
                {requestType === 'CORRECTION' && (
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center gap-2">
                      <span className="p-1 bg-sky-100 text-sky-700 rounded-lg">
                        <FileText className="w-4 h-4" />
                      </span>
                      <div>
                        <span className="text-xs font-bold text-sky-950 block">
                          DPDP Section 12: Specify Personal Data to Correct / Update
                        </span>
                        <span className="text-[11px] text-sky-900/80">
                          Fill in only the fields you want updated in {displayName}&apos;s records. Leave unchanged fields blank.
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Corrected Full Legal Name
                        </label>
                        <input
                          type="text"
                          value={correctionFullName}
                          onChange={(e) => setCorrectionFullName(e.target.value)}
                          placeholder="e.g. Priya Sharma-Nair"
                          className="w-full px-3 py-2 bg-white border border-sky-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          New Mobile / Phone Number
                        </label>
                        <input
                          type="tel"
                          value={correctionPhone}
                          onChange={(e) => setCorrectionPhone(e.target.value)}
                          placeholder="e.g. +91 98765 99999"
                          className="w-full px-3 py-2 bg-white border border-sky-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          New City / Residential Location
                        </label>
                        <input
                          type="text"
                          value={correctionCity}
                          onChange={(e) => setCorrectionCity(e.target.value)}
                          placeholder="e.g. Pune"
                          className="w-full px-3 py-2 bg-white border border-sky-300 rounded-xl text-xs focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Corrected PAN Number (Optional)
                        </label>
                        <input
                          type="text"
                          value={correctionPan}
                          onChange={(e) => setCorrectionPan(e.target.value)}
                          placeholder="e.g. ABCDE1234F"
                          className="w-full px-3 py-2 bg-white border border-sky-300 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-sky-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* DPDP Section 14: Data Principal Nominee Card */}
                {requestType === 'NOMINATION' && (
                  <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center gap-2">
                      <span className="p-1 bg-purple-100 text-purple-700 rounded-lg">
                        <Users className="w-4 h-4" />
                      </span>
                      <div>
                        <span className="text-xs font-bold text-purple-900 block">
                          DPDP Section 14: Statutory Right of Nomination
                        </span>
                        <span className="text-[11px] text-purple-900/80">
                          Designate a representative who shall exercise your privacy rights in the event of death or incapacity.
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nominee Full Legal Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={nomineeName}
                          onChange={(e) => setNomineeName(e.target.value)}
                          placeholder="e.g. Ananya Sundaram"
                          className="w-full px-3 py-2 bg-white border border-purple-300 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Relationship to You *
                        </label>
                        <select
                          value={nomineeRelationship}
                          onChange={(e) => setNomineeRelationship(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-purple-300 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none font-medium text-slate-800"
                        >
                          <option value="SPOUSE">Spouse</option>
                          <option value="SON_DAUGHTER">Son / Daughter</option>
                          <option value="PARENT">Father / Mother</option>
                          <option value="SIBLING">Brother / Sister</option>
                          <option value="LEGAL_HEIR">Designated Legal Heir / Attorney</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nominee Contact (Email & Mobile) *
                        </label>
                        <input
                          type="text"
                          required
                          value={nomineeContact}
                          onChange={(e) => setNomineeContact(e.target.value)}
                          placeholder="e.g. ananya@sample.com · +91 98111 22233"
                          className="w-full px-3 py-2 bg-white border border-purple-300 rounded-xl text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* DPDP Section 9: Minor & Verifiable Parental Consent Section */}
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="isMinorCheckbox"
                      checked={isMinor}
                      onChange={(e) => setIsMinor(e.target.checked)}
                      className="mt-1 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                    />
                    <label htmlFor="isMinorCheckbox" className="text-xs text-slate-800 cursor-pointer">
                      <span className="font-bold text-amber-900 block">
                        Is this request submitted on behalf of a minor (under 18 years) or person under legal guardianship?
                      </span>
                      <span className="text-[11px] text-amber-800/80 mt-0.5 block">
                        Under Section 9 of the DPDP Act 2023, personal data of children requires verifiable parental/guardian consent.
                      </span>
                    </label>
                  </div>

                  {isMinor && (
                    <div className="pt-3 border-t border-amber-200/60 space-y-3 animate-in fade-in duration-200">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Lawful Parent / Guardian Full Name *
                          </label>
                          <input
                            type="text"
                            required={isMinor}
                            value={parentName}
                            onChange={(e) => setParentName(e.target.value)}
                            placeholder="e.g. Vikram Sharma"
                            className="w-full px-3 py-2 bg-white border border-amber-300/80 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Relationship to Minor *
                          </label>
                          <select
                            value={parentRelationship}
                            onChange={(e) => setParentRelationship(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-amber-300/80 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none font-medium text-slate-800"
                          >
                            <option value="FATHER">Father</option>
                            <option value="MOTHER">Mother</option>
                            <option value="LEGAL_GUARDIAN">Court-Appointed Legal Guardian</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Parent Contact (Email or Mobile) *
                          </label>
                          <input
                            type="text"
                            required={isMinor}
                            value={parentContact}
                            onChange={(e) => setParentContact(e.target.value)}
                            placeholder="e.g. parent@example.com or +91 98200..."
                            className="w-full px-3 py-2 bg-white border border-amber-300/80 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Verifiable Consent Method *
                          </label>
                          <select
                            value={verificationMethod}
                            onChange={(e) => setVerificationMethod(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-amber-300/80 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none font-medium text-slate-800"
                          >
                            <option value="AADHAAR_OTP">Aadhaar e-KYC / OTP (Simulated)</option>
                            <option value="DIGILOCKER">DigiLocker Document Attestation</option>
                            <option value="SELF_DECLARATION">Govt ID Proof & Signed Legal Declaration</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 pt-1">
                        <input
                          type="checkbox"
                          id="parentConfirm"
                          required={isMinor}
                          checked={parentConfirmed}
                          onChange={(e) => setParentConfirmed(e.target.checked)}
                          className="mt-0.5 w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                        />
                        <label htmlFor="parentConfirm" className="text-[11px] text-amber-950 leading-relaxed cursor-pointer font-medium">
                          I solemnly declare under penalty of law that I am the biological parent or legally appointed guardian of the minor Data Principal, and I grant verifiable consent for processing in compliance with Section 9 of the DPDP Act 2023.
                        </label>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-600 flex items-start space-x-3">
                  <Lock className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold text-slate-900">DPDP Statutory Guarantee</div>
                    <p>
                      Under the DPDP Act 2023, {displayName} is legally required to acknowledge and
                      process this request within prescribed statutory timelines. For security, high-risk
                      requests (such as database erasure) may require a one-time OTP identity confirmation.
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition disabled:opacity-50"
                >
                  {isSubmitting ? 'Registering Request in Organization Queue...' : 'Submit Privacy Request'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: Track Request */}
        {activeTab === 'track' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  Track Your Existing DPDP Request
                </h3>
                <p className="text-xs text-slate-500">
                  Enter the tracking reference code assigned to your request.
                </p>
              </div>

              <form onSubmit={handleTrack} className="flex gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchRef}
                    onChange={(e) => setSearchRef(e.target.value)}
                    placeholder="e.g. REQ-20261116-XXXX or DPR-2026-0001"
                    className="w-full pl-10 pr-3.5 py-2.5 border border-slate-300 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-500 transition disabled:opacity-50"
                >
                  {isSearching ? 'Searching...' : 'Track Request'}
                </button>
              </form>

              {searchError && (
                <div className="p-3.5 rounded-xl bg-red-50 text-red-700 text-xs flex items-center space-x-2 border border-red-200">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{searchError}</span>
                </div>
              )}
            </div>

            {/* Tracked Details Card */}
            {trackedRequest && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-slate-400 tracking-wider">
                      OFFICIAL REFERENCE CODE
                    </span>
                    <h3 className="text-2xl font-bold font-mono text-indigo-600">
                      {trackedRequest.referenceNumber}
                    </h3>
                    <div className="text-xs text-slate-500 mt-1">
                      Filed by <strong>{trackedRequest.requesterName}</strong> on{' '}
                      {new Date(trackedRequest.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                        trackedRequest.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : trackedRequest.status === 'REJECTED'
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      Status: {trackedRequest.status}
                    </span>
                    <span
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                        trackedRequest.identityVerificationStatus === 'VERIFIED'
                          ? 'bg-sky-100 text-sky-800 border border-sky-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      Identity: {trackedRequest.identityVerificationStatus}
                    </span>
                  </div>
                </div>

                {/* DPDP Section 12: Data Correction Summary & Live Confirmation */}
                {(() => {
                  let correctionMeta: any = null;
                  try {
                    if (trackedRequest.resolutionNotes) {
                      const parsed = JSON.parse(trackedRequest.resolutionNotes);
                      if (parsed.correction) correctionMeta = parsed.correction;
                    }
                  } catch {}

                  if (!correctionMeta) return null;

                  const applied = !!correctionMeta.appliedAt;
                  return (
                    <div
                      className={`p-5 rounded-2xl border shadow-xs space-y-3 ${
                        applied
                          ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200'
                          : 'bg-sky-50/70 border-sky-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className={`w-5 h-5 ${applied ? 'text-emerald-600' : 'text-sky-600'}`} />
                          <h4 className="text-sm font-bold text-slate-900">
                            {applied
                              ? 'DPDP Section 12: Database Record Corrected & Verified'
                              : 'DPDP Section 12: Requested Data Corrections'}
                          </h4>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            applied
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : 'bg-sky-100 text-sky-800 border border-sky-200'
                          }`}
                        >
                          {applied ? `Applied ${new Date(correctionMeta.appliedAt).toLocaleDateString()}` : 'Pending DPO & Connector'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {Object.entries(correctionMeta.requestedChanges || {}).map(([field, val]: [string, any]) => (
                          <div key={field} className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center justify-between">
                            <span className="text-slate-500 font-mono text-[11px]">{field}</span>
                            <span className="font-bold text-slate-900">{String(val)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* DPDP Section 11: Encrypted DSAR Data Export Vault */}
                {(() => {
                  let dsarVault: any = null;
                  try {
                    if (trackedRequest.resolutionNotes) {
                      const parsed = JSON.parse(trackedRequest.resolutionNotes);
                      if (parsed.dsarVault) dsarVault = parsed.dsarVault;
                    }
                  } catch {}

                  if (!dsarVault) return null;

                  return (
                    <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 shadow-xs space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-xs">
                            <Lock className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-sm font-bold text-slate-900">
                                DPDP Section 11: Encrypted DSAR Personal Data Archive Ready
                              </h4>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                Cryptographically Sealed
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5">
                              Your verified personal data export across enterprise data stores has been synthesized and signed.
                            </p>
                          </div>
                        </div>

                        <a
                          href={`/api/v1/requests/${trackedRequest.id}/dsar-vault/download?token=${dsarVault.token}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-sm transition whitespace-nowrap"
                        >
                          <FileText className="w-4 h-4" />
                          Download Personal Data Dossier (.JSON)
                        </a>
                      </div>

                      <div className="pt-2 border-t border-blue-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 font-mono">
                        <div className="truncate max-w-md">
                          <span className="font-semibold text-slate-700">SHA-256 Seal:</span> {dsarVault.sha256Seal}
                        </div>
                        <div className="text-amber-700 font-sans font-medium text-[11px]">
                          ⏳ Expiring download link valid until: {new Date(dsarVault.expiresAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Database Execution Tasks */}
                {trackedRequest.tasks && trackedRequest.tasks.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
                      <Database className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Data Connector Orchestration Tasks</span>
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {trackedRequest.tasks.map((task: any) => (
                        <div
                          key={task.id}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between font-semibold text-slate-900">
                            <span>{task.title || 'Database Task'}</span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {task.status}
                            </span>
                          </div>
                          {task.description && (
                            <div className="text-slate-600 text-[11px] leading-relaxed">
                              {task.description}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Progress Stepper Timeline */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Statutory Progress Timeline
                  </h4>
                  <div className="border-l-2 border-indigo-200 pl-4 space-y-4">
                    {trackedRequest.statusEvents && trackedRequest.statusEvents.length > 0 ? (
                      trackedRequest.statusEvents.map((evt: any, idx: number) => (
                        <div key={idx} className="relative">
                          <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-600 ring-4 ring-white" />
                          <div className="text-xs font-bold text-slate-900">
                            {evt.toStatus} — {evt.reason || 'Status updated'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {new Date(evt.occurredAt).toLocaleString()}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs text-slate-500">
                        Request currently queued for review.
                      </div>
                    )}
                  </div>
                </div>

                {/* Official Communications */}
                {trackedRequest.communications && trackedRequest.communications.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Communications from Data Protection Officer
                    </h4>
                    <div className="space-y-2">
                      {trackedRequest.communications.map((c: any) => (
                        <div
                          key={c.id}
                          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between font-semibold text-slate-900">
                            <span>{c.subject}</span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(c.sentAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-slate-600 leading-relaxed">{c.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* 1. DPO Contact & Statutory Grievance Modal */}
      {showDpoModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
                  <Shield className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Data Protection Officer (DPO) Office</h3>
                  <p className="text-[11px] text-slate-500">Statutory Redressal Desk · DPDP Act 2023 Sec. 8(9) & 13</p>
                </div>
              </div>
              <button
                onClick={() => setShowDpoModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex items-center p-1 bg-slate-100 rounded-xl text-xs font-medium">
              <button
                type="button"
                onClick={() => setDpoModalTab('info')}
                className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  dpoModalTab === 'info'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Officer Contact Details
              </button>
              <button
                type="button"
                onClick={() => setDpoModalTab('message')}
                className={`flex-1 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  dpoModalTab === 'message'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Send Direct Grievance
              </button>
            </div>

            {dpoModalTab === 'info' ? (
              <div className="space-y-3.5 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Designated Compliance Officer
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    {org?.dpoName || `${displayName} Data Protection Officer`}
                  </div>
                  <div className="text-slate-600 font-medium">
                    Appointed Data Protection Officer, {displayName}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-indigo-600" />
                      <div>
                        <div className="text-[10px] text-slate-400 font-semibold uppercase">Official DPO Email</div>
                        <div className="text-xs font-mono font-bold text-slate-900">
                          {org?.dpoEmail || `privacy@${slug}.in`}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(org?.dpoEmail || `privacy@${slug}.in`);
                        setDpoCopied(true);
                        setTimeout(() => setDpoCopied(false), 2000);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      {dpoCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{dpoCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-white">
                    <Phone className="w-4 h-4 text-indigo-600" />
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">Grievance Helpline</div>
                      <div className="text-xs font-bold text-slate-800">
                        {org?.dpoPhone || '+91 (080) 4129-9000'} <span className="text-[11px] text-slate-400 font-normal">(Mon–Fri, 9:30 AM – 6:00 PM IST)</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-white">
                    <MapPin className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-[10px] text-slate-400 font-semibold uppercase">Statutory Registered Office</div>
                      <div className="text-xs text-slate-700 leading-relaxed">
                        {org?.dpoAddress || 'Level 4, Embassy Tech Village, Outer Ring Road, Devarabeesanahalli, Bengaluru, Karnataka - 560103, India'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-indigo-950 text-[11px] leading-relaxed">
                  <strong>Statutory SLA Guarantee:</strong> Under Section 13 of the DPDP Act 2023, the DPO office is legally mandated to acknowledge your grievance within 24 hours and provide formal resolution within statutory deadlines.
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => {
                      setShowDpoModal(false);
                      setRequestType('GRIEVANCE');
                      setActiveTab('submit');
                      setIsGrievanceHighlighted(true);
                      setTimeout(() => {
                        const el = document.getElementById('portal-request-form');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }, 100);
                    }}
                    className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>File formal grievance on this portal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setShowDpoModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleDirectDpoGrievance} className="space-y-3.5 text-xs">
                {dpoMessageSuccess ? (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                    <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div className="font-bold text-slate-900 text-sm">Grievance Registered Successfully!</div>
                    <p className="text-slate-600 text-[11px]">
                      Your grievance has been formally filed with reference code:
                    </p>
                    <div className="font-mono font-bold text-indigo-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200 inline-block text-xs">
                      {dpoMessageSuccess}
                    </div>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowDpoModal(false);
                          setSearchRef(dpoMessageSuccess);
                          setActiveTab('track');
                          handleTrack(undefined, dpoMessageSuccess);
                        }}
                        className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition cursor-pointer"
                      >
                        Track Grievance Status Now →
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-slate-500 text-[11px]">
                      Direct statutory grievance submission to the Data Protection Officer under DPDP Act Section 13.
                    </p>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Your Full Name</label>
                      <input
                        type="text"
                        value={dpoMessageName}
                        onChange={(e) => setDpoMessageName(e.target.value)}
                        placeholder="e.g. Ramesh Sundaram"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Your Registered Email *</label>
                      <input
                        type="email"
                        required
                        value={dpoMessageEmail}
                        onChange={(e) => setDpoMessageEmail(e.target.value)}
                        placeholder="e.g. ramesh.sundaram@gmail.com"
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Grievance or Issue Details *</label>
                      <textarea
                        required
                        rows={3}
                        value={dpoMessageText}
                        onChange={(e) => setDpoMessageText(e.target.value)}
                        placeholder="Describe your privacy concern, unauthorized communication, or correction request..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setDpoModalTab('info')}
                        className="px-3.5 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={dpoMessageSending}
                        className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-500 transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{dpoMessageSending ? 'Submitting...' : 'Submit Grievance to DPO'}</span>
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      )}

      {/* 2. Dedicated Statutory Privacy Notice & Policy Modal */}
      {showPrivacyPolicyModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-slate-100 max-h-[85vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
                  <FileText className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">DPDP Act (2023) Statutory Privacy Notice</h3>
                  <p className="text-[11px] text-slate-500">Legal Disclosure & Citizen Rights Notice · Section 5 & 6</p>
                </div>
              </div>
              <button
                onClick={() => setShowPrivacyPolicyModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-4 text-xs text-slate-600 pr-1 leading-relaxed">
              {org?.publishedNotices && org.publishedNotices.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Published Organization Notices ({org.publishedNotices.length})</span>
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {org.publishedNotices.map((n, idx) => {
                        const isSelected = selectedNoticeId ? selectedNoticeId === n.id : idx === 0;
                        return (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => setSelectedNoticeId(n.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {n.language} · v{n.version}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {(() => {
                    const activeNotice =
                      org.publishedNotices.find((n) => n.id === selectedNoticeId) || org.publishedNotices[0];
                    return (
                      <div className="p-3 rounded-xl bg-white border border-slate-200/80 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 text-xs">{activeNotice.title}</span>
                          <span className="text-[10px] font-mono text-slate-400">{activeNotice.contentHash}</span>
                        </div>
                        <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{activeNotice.content}</p>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 text-indigo-950 space-y-1">
                <div className="font-bold text-indigo-900">Data Fiduciary Identity</div>
                <p>
                  This Privacy Notice is issued by <strong>{displayName}</strong> (/portal/{slug}), operating as a registered Data Fiduciary under the provisions of the Digital Personal Data Protection Act, 2023.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">1. Categories of Personal Data Collected</h4>
                <p>
                  In accordance with Section 5 of the Act, we only collect digital personal data that is necessary for specified lawful purposes:
                </p>
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-slate-700 font-medium">
                  <li><strong>Identifiers:</strong> Full legal name, verified email address, phone number, and KYC documents where required by law.</li>
                  <li><strong>Transactional:</strong> Invoicing, billing address, and payment confirmation metadata.</li>
                  <li><strong>Technical & Cookies:</strong> Essential session cookies and opt-in telemetry for fraud prevention.</li>
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">2. Lawful Grounds & Purpose Limitation</h4>
                <p>
                  Under Section 4 & 6, personal data is processed strictly on the basis of <strong>explicit, informed, unconditional consent</strong> or for legitimate uses explicitly permitted under Section 7 of the DPDP Act. We never sell or exchange citizen personal data.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">3. Citizen Rights Under DPDP Act (Sections 11–14)</h4>
                <p>
                  As a Data Principal, you have statutory legal rights enforceable under Indian law:
                </p>
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-slate-700">
                  <li><strong>Right to Access (Section 11):</strong> Request a summary of personal data being processed and identities of Data Processors with whom it was shared.</li>
                  <li><strong>Right to Correction & Erasure (Section 12):</strong> Request correction of inaccurate data and permanent erasure of stored personal data.</li>
                  <li><strong>Right of Grievance Redressal (Section 13):</strong> Right to have grievances redressed by our Data Protection Officer within statutory timelines.</li>
                  <li><strong>Right to Nominate (Section 14):</strong> Nominate an individual to exercise your rights in event of death or incapacity.</li>
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">4. Data Retention & Erasure Standards</h4>
                <p>
                  Under Section 8(7), personal data is retained only as long as necessary to fulfill the documented purpose or to comply with statutory Indian laws (such as PMLA, Companies Act, and Income Tax Act). Upon expiration or consent withdrawal, data is securely purged.
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">5. Escalation to the Data Protection Board of India (DPBI)</h4>
                <p>
                  If you are unsatisfied with the resolution provided by our Data Protection Officer, you have the statutory legal right under Section 13(3) to file a formal appeal directly with the <strong>Data Protection Board of India (DPBI)</strong>.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between shrink-0">
              <button
                onClick={() => {
                  setShowPrivacyPolicyModal(false);
                  setShowDpoModal(true);
                }}
                className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View DPO Contact Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowPrivacyPolicyModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
              >
                Close Notice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Real Consumer-Facing Website Cookie & Privacy Banner */}
      {cookieConsent === null && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-xl z-40 bg-white rounded-2xl p-5 border border-slate-300 shadow-2xl space-y-3 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full text-[10px] font-bold border border-indigo-100">
                <Shield className="w-3 h-3 text-indigo-600" />
                DPDP Act (2023) Notice
              </span>
              <span className="text-xs font-bold text-slate-900">Cookie & Data Privacy Notice</span>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>{displayName}</strong> uses essential cookies for site functionality and non-essential cookies for privacy-preserving analytics. In compliance with India&apos;s DPDP Act 2023, you have full control over your personal data.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={() => handleConsentDecision('GRANTED')}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-xs transition-colors cursor-pointer"
            >
              Accept All Cookies
            </button>
            <button
              onClick={() => handleConsentDecision('REJECTED')}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Reject Non-Essential
            </button>
            <button
              onClick={() => setShowPrivacyPolicyModal(true)}
              className="text-xs text-indigo-600 hover:underline ml-auto font-medium cursor-pointer"
            >
              Privacy Notice & Policy ↗
            </button>
          </div>
        </div>
      )}

      {/* 4. Floating Pill to Re-open Cookie Preferences */}
      {cookieConsent !== null && (
        <button
          onClick={() => setCookieConsent(null)}
          title="Manage cookie & privacy preferences"
          className="fixed bottom-4 left-4 z-40 px-3 py-1.5 rounded-full bg-white border border-slate-200 shadow-md text-[11px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Shield className="w-3.5 h-3.5 text-indigo-600" />
          <span>Cookie Preferences ({cookieConsent === 'GRANTED' ? 'Accepted' : 'Essential Only'})</span>
        </button>
      )}

      {/* 5. Instant Confirmation Toast */}
      {showCookieToast && (
        <div className="fixed top-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-medium animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Privacy preferences updated & recorded to DPDP ledger.</span>
        </div>
      )}
    </div>
  );
}
