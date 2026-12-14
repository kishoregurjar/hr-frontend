import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata = {
  title: "Terms of Service | HireQuest",
  description: "Terms governing use of HireQuest recruitment and cognitive assessment workspaces.",
};

export default function TermsOfServicePage() {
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
              <FileText className="h-3.5 w-3.5" />
              Legal Terms
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Terms of Service
            </h1>
            <p className="text-xs text-slate-500">
              Effective Date: December 2026 • HireQuest Technologies
            </p>
          </div>

          <div className="space-y-5 text-sm text-slate-600 leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">1. Platform Usage</h2>
              <p>
                HireQuest provides organizations with gamified cognitive assessments, technical quizzes, and multi-round hiring workflows. Workspace administrators are responsible for managing HR seats, candidate invitations, and assessment configurations.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">2. Subscriptions &amp; Quotas</h2>
              <p>
                Paid subscriptions and trial workspaces operate according to the active plan&apos;s seat, candidate, and monthly invitation limits. Existing subscriber terms are protected by snapshot records during active billing periods.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">3. Assessment Integrity</h2>
              <p>
                Candidates agree to complete assessments honestly without automated solvers, unauthorized assistance, or tampering with browser/session state.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-base font-bold text-slate-900">4. Support</h2>
              <p>
                Questions regarding billing or enterprise terms can be directed to{" "}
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
