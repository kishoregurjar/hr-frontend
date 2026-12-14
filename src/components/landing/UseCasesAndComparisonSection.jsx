"use client";

import { CheckCircle2, XCircle, Zap, Target, Layers, Clock } from "lucide-react";

const HIRING_PRESETS = [
  {
    icon: Zap,
    title: "Quick High-Volume Screening",
    duration: "~15 mins",
    mix: "2 Cognitive Games + 10 Role MCQs",
    description:
      "Filter large applicant pools and campus hiring drives rapidly while preserving candidate completion rates.",
    tone: "bg-blue-50 text-blue-600 border-blue-100",
  },
  {
    icon: Target,
    title: "Targeted Technical & Analyst",
    duration: "~25 mins",
    mix: "3 Cognitive Games + Technical Quiz",
    description:
      "Assess logical deduction, spatial planning, and domain knowledge together before scheduling engineering interviews.",
    tone: "bg-indigo-50 text-indigo-600 border-indigo-100",
  },
  {
    icon: Layers,
    title: "Comprehensive Multi-Round",
    duration: "~35 mins",
    mix: "Full 5-Game Suite + Proctored Rounds",
    description:
      "Combine all cognitive games with weighted multi-round pipelines and full session integrity reporting for key hires.",
    tone: "bg-emerald-50 text-emerald-600 border-emerald-100",
  },
];

const TRADITIONAL_ISSUES = [
  "Keyword-stuffed resumes hide genuine problem-solving ability.",
  "Static text MCQs are easily copied into AI chatbots like ChatGPT.",
  "Manual CSV shortlisting and email follow-ups waste days of HR time.",
  "Disconnected quiz tools lack multi-round progression and proctoring.",
  "Long, monotonous 60-minute tests drive high candidate drop-off.",
];

const HIREQUEST_ADVANTAGES = [
  "Interactive spatial & deductive puzzles measure real cognitive agility.",
  "Timed visual board mechanics resist copy-paste AI cheating.",
  "Automated inbox resume parsing + 3-day token invites save hours.",
  "Unified multi-tenant workspace with 40/60 scoring & round advancement.",
  "Engaging 6–10 minute game rounds keep candidate experience positive.",
];

export default function UseCasesAndComparisonSection() {
  return (
    <section id="comparison" className="bg-[#f8fafc] border-t border-slate-200/80">
      {/* Part 1: Hiring Scenarios / Recommended Assessment Formats */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8 py-14 sm:py-20 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
              Flexible Configurations
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Tailor Assessment Length to Every Hiring Goal
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md">
            You don&apos;t have to assign all 5 games every time—mix and match games, difficulty levels, and quiz weights per job opening.
          </p>
        </div>

        <div className="grid gap-5 sm:gap-6 md:grid-cols-3">
          {HIRING_PRESETS.map((preset) => {
            const Icon = preset.icon;
            return (
              <div
                key={preset.title}
                className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`h-10 w-10 rounded-xl border flex items-center justify-center ${preset.tone}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      {preset.duration}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {preset.title}
                  </h3>
                  <p className="text-[11px] font-bold text-blue-600 uppercase tracking-wide">
                    {preset.mix}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {preset.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Part 2: Traditional Screening vs HireQuest (Full-Bleed Width) */}
      <div className="w-full bg-slate-900 text-white py-14 sm:py-20 relative overflow-hidden">
        <div className="absolute -top-24 right-0 w-96 h-96 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 md:px-8 space-y-8 sm:space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-300 bg-blue-500/15 border border-blue-400/25 px-3 py-1 rounded-full">
              Why Teams Switch to HireQuest
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
              Built for Modern, AI-Aware Recruitment
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Compare traditional resume-and-quiz screening with HireQuest&apos;s gamified, proctored hiring engine.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Traditional */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-6 sm:p-8 space-y-4">
              <h3 className="text-base sm:text-lg font-bold text-slate-200">
                Traditional Screening Tools
              </h3>
              <ul className="space-y-3">
                {TRADITIONAL_ISSUES.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* HireQuest */}
            <div className="rounded-2xl bg-gradient-to-br from-blue-600/25 to-indigo-600/20 border border-blue-400/30 p-6 sm:p-8 space-y-4">
              <h3 className="text-base sm:text-lg font-bold text-white">
                HireQuest Platform
              </h3>
              <ul className="space-y-3">
                {HIREQUEST_ADVANTAGES.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-100 leading-relaxed">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
