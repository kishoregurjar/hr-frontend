"use client";

import { Clock, Brain, Sparkles, Crown, Sun, Moon, Equal, X } from "lucide-react";

const COGNITIVE_GAMES = [
  {
    id: "zip",
    name: "Zip Pathfinder",
    category: "Spatial Reasoning",
    duration: "6 mins",
    difficulty: "Easy • Medium • Hard",
    accent: "blue",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200/80",
    surfaceClass: "from-blue-50/90 to-indigo-50/60 border-blue-100",
    description:
      "Connect sequential numerical checkpoints across a walled grid without crossing paths or leaving valid tiles unvisited.",
    skills: ["Spatial Path Planning", "Route Optimization", "Working Memory"],
    previewType: "zip",
  },
  {
    id: "tango",
    name: "Tango Deduction",
    category: "Deductive Logic",
    duration: "8 mins",
    difficulty: "Easy • Medium • Hard",
    accent: "amber",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200/80",
    surfaceClass: "from-amber-50/90 to-orange-50/60 border-amber-100",
    description:
      "Balance Sun and Moon symbols equally across every row and column while obeying adjacent (=) and opposite (×) rules.",
    skills: ["Constraint Satisfaction", "Binary Logic", "Pattern Analysis"],
    previewType: "tango",
  },
  {
    id: "sudoku",
    name: "Mini Sudoku",
    category: "Quantitative Deduction",
    duration: "10 mins",
    difficulty: "Easy • Medium • Hard",
    accent: "emerald",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    surfaceClass: "from-emerald-50/90 to-teal-50/60 border-emerald-100",
    description:
      "Complete a structured 6×6 numerical grid with unique digits 1–6 across every row, column, and 2×3 sub-block under time pressure.",
    skills: ["Numerical Deduction", "Attention to Detail", "Processing Speed"],
    previewType: "sudoku",
  },
  {
    id: "mahjong",
    name: "Mahjong Tile Match",
    category: "Visual Recognition",
    duration: "7 mins",
    difficulty: "Easy • Medium • Hard",
    accent: "indigo",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
    surfaceClass: "from-indigo-50/90 to-violet-50/60 border-indigo-100",
    description:
      "Clear multi-layered matching tiles connected within three straight turns while optimizing move order and combo velocity.",
    skills: ["Visual Scanning", "Strategic Sequencing", "Rapid Recall"],
    previewType: "mahjong",
  },
  {
    id: "nqueens",
    name: "Queens Spatial Logic",
    category: "Spatial Constraints",
    duration: "8 mins",
    difficulty: "Easy • Medium • Hard",
    accent: "rose",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200/80",
    surfaceClass: "from-rose-50/90 to-pink-50/60 border-rose-100",
    description:
      "Place one Queen in every row, column, and colored territory such that no two Queens touch horizontally, vertically, or diagonally.",
    skills: ["Spatial Planning", "Elimination Logic", "Executive Focus"],
    previewType: "nqueens",
  },
];

function MiniBoardPreview({ type }) {
  if (type === "zip") {
    const cells = [
      { n: "1", active: true, start: true },
      { n: "→", active: true },
      { n: "↓", active: true },
      { wall: true },
      { n: "", active: false },
      { wall: true },
      { n: "2", active: true },
      { n: "↓", active: true },
      { n: "", active: false },
      { n: "4", active: true },
      { n: "←", active: true },
      { n: "3", active: true },
    ];
    return (
      <div className="grid grid-cols-4 gap-1.5 w-36 mx-auto">
        {cells.map((c, idx) => (
          <div
            key={idx}
            className={`h-7 rounded-md flex items-center justify-center text-[11px] font-bold border ${
              c.wall
                ? "bg-slate-800 border-slate-800"
                : c.start
                ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                : c.active
                ? "bg-blue-100/90 text-blue-700 border-blue-300"
                : "bg-white text-slate-400 border-slate-200"
            }`}
          >
            {c.wall ? "" : c.n}
          </div>
        ))}
      </div>
    );
  }

  if (type === "tango") {
    const cells = ["sun", "moon", "sun", "moon", "moon", "sun", "moon", "sun", "sun", "moon", "", "sun"];
    return (
      <div className="relative w-36 mx-auto">
        <div className="grid grid-cols-4 gap-1.5">
          {cells.map((val, idx) => (
            <div
              key={idx}
              className="h-7 rounded-md bg-white border border-amber-200/80 flex items-center justify-center shadow-2xs"
            >
              {val === "sun" && <Sun className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />}
              {val === "moon" && <Moon className="h-3.5 w-3.5 text-indigo-600 fill-indigo-500" />}
            </div>
          ))}
        </div>
        <span className="absolute left-[46%] top-[10px] bg-white rounded-full px-1 border border-slate-200 text-[9px] font-black text-slate-600">
          <Equal className="h-2.5 w-2.5 inline" />
        </span>
        <span className="absolute left-[22%] top-[41px] bg-white rounded-full px-1 border border-slate-200 text-[9px] font-black text-rose-600">
          <X className="h-2.5 w-2.5 inline" />
        </span>
      </div>
    );
  }

  if (type === "sudoku") {
    const nums = ["4", "1", "6", "2", "3", "5", "2", "", "5", "4", "", "1", "6", "3", "", "5", "2", "4"];
    return (
      <div className="grid grid-cols-6 gap-1 w-44 mx-auto bg-emerald-200/50 p-1.5 rounded-lg border border-emerald-200">
        {nums.map((n, idx) => (
          <div
            key={idx}
            className={`h-6 rounded flex items-center justify-center text-[10px] font-extrabold ${
              n ? "bg-white text-slate-800 shadow-2xs" : "bg-emerald-50/90 text-emerald-700 border border-dashed border-emerald-300"
            }`}
          >
            {n || "?"}
          </div>
        ))}
      </div>
    );
  }

  if (type === "mahjong") {
    const tiles = [
      { label: "◆", tone: "bg-indigo-600 text-white border-indigo-700" },
      { label: "★", tone: "bg-white text-amber-600 border-slate-200" },
      { label: "●", tone: "bg-white text-emerald-600 border-slate-200" },
      { label: "▲", tone: "bg-white text-rose-600 border-slate-200" },
      { label: "★", tone: "bg-white text-amber-600 border-slate-200" },
      { label: "◆", tone: "bg-indigo-600 text-white border-indigo-700" },
      { label: "▲", tone: "bg-white text-rose-600 border-slate-200" },
      { label: "●", tone: "bg-white text-emerald-600 border-slate-200" },
    ];
    return (
      <div className="grid grid-cols-4 gap-1.5 w-36 mx-auto">
        {tiles.map((t, idx) => (
          <div
            key={idx}
            className={`h-9 rounded-md border flex items-center justify-center text-xs font-black shadow-xs border-b-2 ${t.tone}`}
          >
            {t.label}
          </div>
        ))}
      </div>
    );
  }

  // nqueens
  const regions = [
    { bg: "bg-rose-100", q: true },
    { bg: "bg-rose-100", x: true },
    { bg: "bg-sky-100", x: true },
    { bg: "bg-sky-100" },
    { bg: "bg-amber-100", x: true },
    { bg: "bg-amber-100" },
    { bg: "bg-sky-100", q: true },
    { bg: "bg-emerald-100" },
    { bg: "bg-amber-100" },
    { bg: "bg-emerald-100", q: true },
    { bg: "bg-emerald-100", x: true },
    { bg: "bg-violet-100" },
  ];
  return (
    <div className="grid grid-cols-4 gap-1 w-36 mx-auto">
      {regions.map((cell, idx) => (
        <div
          key={idx}
          className={`h-7 rounded-md border border-white/80 flex items-center justify-center text-[10px] font-bold shadow-2xs ${cell.bg}`}
        >
          {cell.q ? (
            <Crown className="h-3.5 w-3.5 text-slate-900 fill-amber-400" />
          ) : cell.x ? (
            <span className="text-slate-400 text-[10px]">×</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default function GamesShowcaseSection() {
  return (
    <section id="games" className="py-14 sm:py-20 bg-[#f8fafc] border-t border-slate-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 md:px-8 space-y-10 sm:space-y-12">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
            <Brain className="h-3.5 w-3.5" />
            Cognitive Game Suite
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
            5 Interactive Cognitive Assessments Built Into Every Workspace
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm md:text-base leading-relaxed">
            Evaluate problem-solving speed, spatial logic, and deductive accuracy through timed puzzle rounds that resist static memorization and AI copy-pasting.
          </p>
        </div>

        {/* 5-Game Visual Grid */}
        <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {COGNITIVE_GAMES.map((game) => (
            <div
              key={game.id}
              className="group rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-6 shadow-xs hover:shadow-lg hover:border-blue-200 transition-all duration-300 flex flex-col justify-between"
            >
              <div className="space-y-4">
                {/* Top Meta Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${game.badgeClass}`}>
                    {game.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {game.duration}
                  </span>
                </div>

                {/* Mini Puzzle Preview Canvas */}
                <div
                  className={`rounded-2xl bg-gradient-to-br ${game.surfaceClass} border p-4 sm:p-5 flex flex-col items-center justify-center min-h-[126px] group-hover:scale-[1.01] transition-transform duration-300`}
                >
                  <MiniBoardPreview type={game.previewType} />
                </div>

                {/* Title & Description */}
                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {game.name}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {game.description}
                  </p>
                </div>
              </div>

              {/* Footer: Skills & Difficulty */}
              <div className="pt-4 mt-4 border-t border-slate-100 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {game.skills.map((skill) => (
                    <span
                      key={skill}
                      className="text-[10px] font-semibold text-slate-600 bg-slate-100/90 px-2 py-0.5 rounded-md"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                  <span>Difficulty Levels</span>
                  <span className="text-slate-600 font-semibold">{game.difficulty}</span>
                </div>
              </div>
            </div>
          ))}

          {/* 6th Summary Card: Custom Weightage & Config */}
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 text-white p-6 sm:p-7 shadow-md flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-blue-500/20 blur-2xl pointer-events-none" />
            <div className="space-y-4 relative z-10">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-blue-300 bg-blue-500/15 border border-blue-400/25 px-3 py-1 rounded-full">
                <Sparkles className="h-3 w-3" />
                Configurable Per Role
              </span>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight leading-snug">
                Mix Cognitive Games + Technical Quizzes in One Test
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Choose any combination of the 5 games, adjust Easy/Medium/Hard timers per company, and pair them with your Question Bank MCQs using custom 40/60 scoring weights.
              </p>
            </div>

            <div className="pt-5 mt-5 border-t border-white/10 grid grid-cols-2 gap-3 relative z-10">
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <p className="text-lg font-black text-blue-300 tabular-nums">40 / 60</p>
                <p className="text-[10px] text-slate-300 font-medium">Quiz & Game Split</p>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                <p className="text-lg font-black text-emerald-300 tabular-nums">3 Tiers</p>
                <p className="text-[10px] text-slate-300 font-medium">Custom Difficulty</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
