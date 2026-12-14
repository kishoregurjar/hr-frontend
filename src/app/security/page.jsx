import Link from "next/link";
import { ArrowLeft, Lock, ShieldCheck, Building2, Eye } from "lucide-react";

export const metadata = {
  title: "Security & Compliance | HireQuest",
  description: "HireQuest security architecture, tenant isolation, and assessment integrity safeguards.",
};

export default function SecurityPage() {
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

        <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-10 shadow-sm space-y-8">
          <div className="space-y-2 border-b border-slate-100 pb-6">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Enterprise Security
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Security &amp; Compliance
            </h1>
            <p className="text-xs text-slate-500">
              How HireQuest protects tenant workspaces, candidate PII, and assessment integrity.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Building2,
                title: "Multi-Tenant Isolation",
                desc: "Every company workspace operates with dedicated subdomain routing and scoped database access controls.",
              },
              {
                icon: Lock,
                title: "Encrypted Transport & Payments",
                desc: "All platform traffic uses HTTPS/TLS encryption and subscription billing is processed via Razorpay.",
              },
              {
                icon: Eye,
                title: "Non-Punitive Proctoring",
                desc: "Webcam verification and tab/fullscreen signals give HR transparent audit logs without harsh false-positive blocks.",
              },
              {
                icon: ShieldCheck,
                title: "Role-Based Access Control",
                desc: "Granular Owner, HR Recruiter, and Candidate permissions separate administrative billing from screening operations.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 space-y-2">
                  <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-extrabold text-slate-900">{item.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
