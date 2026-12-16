"use client";

import { useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";

const faqs = [
  {
    question: "How do game-based assessments evaluate candidates?",
    answer:
      "Game-based assessments measure core cognitive traits such as working memory, spatial reasoning, pattern recognition, and logical deduction under timed conditions.",
  },
  {
    question: "How does HireQuest prevent AI tools like ChatGPT from being used to cheat?",
    answer:
      "Our interactive visual puzzles (Zip Pathfinder, Tango, Mahjong, Queens, Mini Sudoku, Pipe Puzzle, Sum Merge, and Sliding Puzzle) rely on timed spatial and multi-step board manipulation rather than static text prompts—making copy-paste AI cheating ineffective.",
  },
  {
    question: "Can HR customize question and game weightage?",
    answer:
      "Yes! HR recruiters can adjust quiz weightage (e.g. 40%) and game weightage (e.g. 60%) in the Assessment Settings step, along with Easy/Medium/Hard difficulty per company.",
  },
  {
    question: "Are tab switches and webcam signals recorded during candidate tests?",
    answer:
      "Yes. HireQuest captures pre-test camera face verification and non-punitively logs tab switches, window blur events, and fullscreen exits into an Integrity Signal Summary for HR review.",
  },
  {
    question: "What devices and browsers can candidates use?",
    answer:
      "Candidates can take assessments directly from modern desktop or mobile browsers (Chrome, Edge, Safari, Firefox) with no software installation required.",
  },
  {
    question: "Does every company get an isolated workspace and custom subdomain?",
    answer:
      "Yes. Each company receives dedicated multi-tenant data isolation, custom branding/logo settings, and a dedicated workspace subdomain (e.g. yourcompany.hirequest.com).",
  },
  {
    question: "How long are candidate assessment links valid?",
    answer:
      "Candidate invitation links are valid for 3 days by default. HR can easily resend expired links or bulk-invite candidates via CSV and email inbox parsing.",
  },
  {
    question: "Can we run multi-round pipelines from screening to interviews?",
    answer:
      "Yes. You can advance shortlisted candidates from Round 1 Screening into Technical Assessments and Interviews with automated notifications and unified scorecards.",
  },
];

export default function FaqSection() {
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <section
      id="faq"
      className="relative overflow-hidden bg-gradient-to-b from-blue-50/75 via-indigo-50/35 to-white py-16 sm:py-24 border-t border-blue-100/80"
    >
      {/* Subtle bottom-left stepped geometric accent (brand blue/indigo) */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-0 left-0 hidden lg:flex items-end"
      >
        <div className="w-16 h-40 bg-gradient-to-b from-blue-200/55 to-indigo-200/30" />
        <div className="w-16 h-28 bg-gradient-to-b from-indigo-200/55 to-cyan-200/30" />
        <div className="w-16 h-16 bg-gradient-to-b from-cyan-200/55 to-blue-100/20" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          {/* Left Sticky Heading Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4 text-center lg:text-left">
            <span className="inline-block text-[10px] sm:text-xs font-bold uppercase tracking-widest text-blue-600 bg-white/90 px-3 py-1 rounded-full border border-blue-100 shadow-2xs">
              Got Questions?
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Frequently Asked
              <span className="block text-blue-600">Questions</span>
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto lg:mx-0 leading-relaxed">
              Everything you need to know about candidate assessments, anti-cheat signals, and automated pipeline workflows.
            </p>
            <div className="pt-1 flex justify-center lg:justify-start">
              <a
                href="#contact"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors group"
              >
                <span>Still have questions? Talk to our team</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </a>
            </div>
          </div>

          {/* Right Divider-Based Accordion List */}
          <div className="lg:col-span-7 divide-y divide-slate-200/90 border-t border-b border-slate-200/90">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              const panelId = `faq-panel-${index}`;
              const buttonId = `faq-button-${index}`;

              return (
                <div key={faq.question} className="transition-colors">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full flex items-center justify-between py-4 sm:py-5 text-left font-bold text-xs sm:text-sm md:text-base text-slate-900 hover:text-blue-600 gap-4 cursor-pointer transition-colors group"
                  >
                    <span className={isOpen ? "text-blue-600" : ""}>
                      {faq.question}
                    </span>
                    <span
                      className={`h-7 w-7 rounded-full flex items-center justify-center flex-shrink-0 transition-colors ${
                        isOpen
                          ? "bg-blue-100 text-blue-600"
                          : "text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600"
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="h-4 w-4" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                    </span>
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-4 sm:pb-5 pr-8 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
