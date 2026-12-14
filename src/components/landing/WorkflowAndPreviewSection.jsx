"use client";

import { useState } from "react";
import {
  Sliders,
  MailCheck,
  ShieldCheck,
  Award,
  BarChart3,
  Users,
  Eye,
  CheckCircle2,
  ArrowRight,
  Clock,
  Sparkles,
} from "lucide-react";

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: Sliders,
    title: "Configure Role & Weightage",
    description:
      "Select from 5 cognitive games, attach custom MCQs from your Question Bank, and set your 40/60 quiz-to-game scoring ratio.",
    highlight: "2-Minute Setup",
  },
  {
    step: "02",
    icon: MailCheck,
    title: "Invite & Parse Candidates",
    description:
      "Upload CSVs or sync inbound resume emails directly to your workspace, then dispatch secure 3-day token invitation links.",
    highlight: "Zero Manual Sorting",
  },
  {
    step: "03",
    icon: ShieldCheck,
    title: "Proctored Assessment Flow",
    description:
      "Candidates verify identity via webcam face check and complete timed tests with non-punitive tab-switch and fullscreen signals.",
    highlight: "AI Integrity Guard",
  },
  {
    step: "04",
    icon: Award,
    title: "Scorecard & Round Advance",
    description:
      "Review percentile rankings, per-game cognitive breakdowns, and advance top candidates to Technical or Interview rounds in one click.",
    highlight: "Instant Shortlisting",
  },
];

const PREVIEW_TABS = [
  { id: "scorecard", label: "Candidate Scorecard", icon: BarChart3 },
  { id: "pipeline", label: "Leaderboard & Pipeline", icon: Users },
  { id: "integrity", label: "Proctoring Signals", icon: Eye },
];

export default function WorkflowAndPreviewSection() {
  const [activeTab, setActiveTab] = useState("scorecard");

  return (
    <section id="workflow" className="py-14 sm:py-20 bg-white border-t border-slate-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8 space-y-16 sm:space-y-20">
        {/* Part 1: 4-Step Workflow */}
        <div className="space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
              How HireQuest Works
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              From Job Requisition to Shortlisted Talent in 4 Steps
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm md:text-base">
              Built for busy recruitment teams who want structured, bias-free candidate evaluation without spreadsheet chaos.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="relative rounded-2xl border border-slate-200/90 bg-slate-50/60 hover:bg-white p-5 sm:p-6 shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-500/20">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-black text-slate-300 tracking-widest">
                        STEP {item.step}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-200/70">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {item.highlight}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Part 2: Inside the Platform Static UI Preview */}
        <div id="preview" className="space-y-8 scroll-mt-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                Inside the Platform
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Actionable Candidate Scorecards &amp; Proctoring Insights
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Preview the exact evaluation reports, leaderboard rankings, and integrity timelines your HR team receives after every candidate submission.
              </p>
            </div>

            {/* Tab Switcher */}
            <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1.5 border border-slate-200/80 self-start">
              {PREVIEW_TABS.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isActive
                        ? "bg-white text-blue-600 shadow-xs border border-slate-200/80"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <TabIcon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mock Browser Frame */}
          <div className="rounded-3xl border border-slate-200/90 bg-slate-50 shadow-xl shadow-slate-200/60 overflow-hidden">
            {/* Browser Bar */}
            <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-[11px] font-mono text-slate-400 hidden sm:inline">
                  acme.hirequest.com/results/sample-report
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                Sample HR Report View
              </span>
            </div>

            {/* Tab Content */}
            <div className="p-3.5 sm:p-8">
              {activeTab === "scorecard" && (
                <div className="grid gap-5 sm:gap-6 lg:grid-cols-12 items-start">
                  {/* Left Summary */}
                  <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          Candidate Profile
                        </p>
                        <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                          Ananya Sharma
                        </h3>
                        <p className="text-xs text-slate-500">
                          Software Engineer • Round 1 Screening
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        94th Percentile
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2 border-t border-slate-100">
                      <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-2.5 sm:p-3 text-center">
                        <p className="text-base sm:text-xl font-black text-blue-600 tabular-nums">88.4%</p>
                        <p className="text-[10px] font-semibold text-slate-600">Weighted Total</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 sm:p-3 text-center">
                        <p className="text-base sm:text-xl font-black text-slate-900 tabular-nums">85%</p>
                        <p className="text-[10px] font-semibold text-slate-600">Quiz (40%)</p>
                      </div>
                      <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-2.5 sm:p-3 text-center">
                        <p className="text-base sm:text-xl font-black text-indigo-600 tabular-nums">90.7%</p>
                        <p className="text-[10px] font-semibold text-slate-600">Games (60%)</p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
                        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>Integrity Signal: Verified</span>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        0 Tab Switches • Face Matched
                      </span>
                    </div>
                  </div>

                  {/* Right Cognitive Breakdown */}
                  <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-6 space-y-4 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-slate-900">
                        Cognitive Domain Breakdown
                      </h4>
                      <span className="text-[11px] text-slate-500 font-medium">
                        Completed in 21m 40s
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      {[
                        { label: "Zip Pathfinder (Spatial Path Planning)", score: 94, color: "bg-blue-600" },
                        { label: "Tango Deduction (Constraint Logic)", score: 89, color: "bg-amber-500" },
                        { label: "Mini Sudoku (Quantitative Deduction)", score: 91, color: "bg-emerald-500" },
                        { label: "Queens Spatial Logic (Executive Planning)", score: 88, color: "bg-indigo-600" },
                      ].map((bar) => (
                        <div key={bar.label} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-slate-700">{bar.label}</span>
                            <span className="text-slate-900 tabular-nums font-bold">{bar.score}%</span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${bar.color}`}
                              style={{ width: `${bar.score}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                        Recommended Action: Advance to Round 2 Technical
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-blue-600">
                        Shortlist Ready <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "pipeline" && (
                <div className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-2xs">
                  <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">
                        Multi-Round Candidate Leaderboard
                      </h4>
                      <p className="text-xs text-slate-500">
                        Automatically ranked by weighted score &amp; completion velocity
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-100">
                        Round 1: Screening (142)
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                        Shortlisted (28)
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {[
                      { name: "Ananya Sharma", role: "Frontend Engineer", score: "88.4%", status: "Advanced to Round 2", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                      { name: "Vikram Patel", role: "Full-Stack Developer", score: "84.9%", status: "Shortlisted", badge: "bg-blue-50 text-blue-700 border-blue-200" },
                      { name: "Meera Nair", role: "Data Analyst", score: "81.2%", status: "Under Review", badge: "bg-amber-50 text-amber-700 border-amber-200" },
                    ].map((row, idx) => (
                      <div key={row.name} className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[11px]">
                            #{idx + 1}
                          </span>
                          <div>
                            <p className="font-bold text-slate-900">{row.name}</p>
                            <p className="text-[11px] text-slate-500">{row.role}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
                          <span className="font-black text-slate-900 tabular-nums text-sm">{row.score}</span>
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${row.badge}`}>
                            {row.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "integrity" && (
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    {
                      title: "Webcam Identity Check",
                      value: "Verified",
                      desc: "Pre-test face capture and periodic presence alignment logged locally and securely.",
                      tone: "text-emerald-600 bg-emerald-50 border-emerald-100",
                    },
                    {
                      title: "Tab & Window Focus",
                      value: "Non-Punitive Log",
                      desc: "Every window blur or tab switch is timestamped for HR review without abrupt auto-disqualification.",
                      tone: "text-blue-600 bg-blue-50 border-blue-100",
                    },
                    {
                      title: "Fullscreen & Timing",
                      value: "Server Timed",
                      desc: "Fullscreen exit events and exact per-section solve durations protect against external solver delays.",
                      tone: "text-indigo-600 bg-indigo-50 border-indigo-100",
                    },
                  ].map((card) => (
                    <div
                      key={card.title}
                      className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${card.tone}`}>
                          {card.value}
                        </span>
                        <Clock className="h-4 w-4 text-slate-400" />
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900">{card.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
