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
} from 'lucide-react';

interface OrgData {
  id: string;
  name: string;
  slug: string;
  status: string;
  industry?: string;
  dpoEmail?: string;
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

  // Section 14 Nominee State
  const [nomineeName, setNomineeName] = useState('');
  const [nomineeRelationship, setNomineeRelationship] = useState('SPOUSE');
  const [nomineeContact, setNomineeContact] = useState('');

  // Tracking State
  const [searchRef, setSearchRef] = useState('');
  const [trackedRequest, setTrackedRequest] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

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

          <div className="hidden sm:flex items-center space-x-3 text-xs text-slate-600">
            {org?.dpoEmail && (
              <a
                href={`mailto:${org.dpoEmail}`}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 transition text-slate-700 font-medium"
              >
                <Mail className="w-3.5 h-3.5 text-indigo-600" />
                <span>Contact DPO</span>
              </a>
            )}
            <div className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold flex items-center space-x-1.5">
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
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm">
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
    </div>
  );
}
