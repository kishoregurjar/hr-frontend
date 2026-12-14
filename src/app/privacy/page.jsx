import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Privacy Policy | HireQuest",
  description: "How HireQuest collects, processes, and protects candidate and workspace data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 py-12 px-4 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to HireQuest Home
        </Link>

        <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-6">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
              <ShieldCheck className="h-3.5 w-3.5" />
              Privacy &amp; Data Protection
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              HireQuest Privacy Policy
            </h1>
            <p className="text-xs text-slate-500">
              Effective Date: December 2026 • HireQuest Technologies
            </p>
          </div>

          <div className="space-y-5 text-sm text-slate-600 leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">1. Workspace &amp; Candidate Data</h2>
              <p>
                HireQuest acts as a data processor for recruiting organizations. Each tenant company operates within an isolated workspace where candidate profiles, assessment scores, and resume files are accessible only to authorized team members of that organization.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">2. Proctoring &amp; Integrity Signals</h2>
              <p>
                During proctored assessments, HireQuest records browser focus events (tab switches, fullscreen exits) and pre-test camera verification snapshots solely to provide hiring teams with objective session integrity context.
              </p>
            </section>

            <section id="cookies" className="space-y-1.5 scroll-mt-10">
              <h2 className="text-base font-bold text-slate-900">3. Cookies &amp; Session Storage</h2>
              <p>
                We use essential authentication cookies and local session state to maintain secure login sessions, tenant subdomain routing, and active assessment progress. We do not sell personal data or run third-party advertising trackers.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">4. Contact Privacy Team</h2>
              <p>
                For data access, correction, or deletion requests, contact{" "}
                <a href="mailto:support@hirequest.com" className="text-blue-600 font-semibold hover:underline">
                  support@hirequest.com
                </a>.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
