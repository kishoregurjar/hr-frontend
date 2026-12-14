"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, LayoutDashboard, ShieldCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants";
import { useAuth } from "@/features/auth/context/AuthContext";
import HeroConsoleCard from "./HeroConsoleCard";

export default function HeroSection() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const showAuthed = mounted && !isLoading && isAuthenticated && Boolean(user);

  const isSuperAdmin =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "PLATFORM_ADMIN" ||
    user?.isSuperAdmin === true;

  return (
    <main className="relative grid gap-8 lg:gap-12 lg:grid-cols-2 items-center min-h-[calc(100vh-140px)] py-8">
      {/* Left Column */}
      <div className="relative z-10 space-y-4 sm:space-y-6 max-w-xl">
        <h2 className="text-blue-600 text-base sm:text-lg md:text-xl font-bold tracking-wide uppercase">
          Hiring Automation
        </h2>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-slate-900 leading-tight">
          RECRUIT <br />
          <span className="text-blue-600">SMARTER</span>
        </h1>

        {/* Paragraph: Static plain text */}
        <div>
          <p className="text-sm sm:text-base md:text-lg text-slate-600 font-medium leading-relaxed">
            Streamline your hiring workflow with HireQuest. Automate candidate screening by creating interactive assessments, sending test links directly to applicants&apos; emails, and tracking real-time analytics in a unified HR dashboard. Identify top talent instantly without the manual{" "}
            <span className="font-bold text-blue-600">
              sorting hassle.
            </span>
          </p>
        </div>

        <div className="pt-2 sm:pt-4 flex flex-wrap items-center gap-3 sm:gap-4">
          {showAuthed ? (
            <Link
              href={isSuperAdmin ? "/admin" : ROUTES.DASHBOARD}
              className={buttonVariants({
                variant: "default",
                size: "lg",
                className:
                  "w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold tracking-wide text-xs sm:text-sm px-6 sm:px-8 py-5 sm:py-6 rounded-full shadow-lg hover:shadow-blue-500/20 transition-all hover:scale-105 justify-center gap-2 cursor-pointer",
              })}
            >
              {isSuperAdmin ? (
                <ShieldCheck className="h-4 w-4 text-white" />
              ) : (
                <LayoutDashboard className="h-4 w-4 text-white" />
              )}
              <span>{isSuperAdmin ? "OPEN ADMIN CONSOLE" : "OPEN MY DASHBOARD"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/register?plan=DEMO"
              className={buttonVariants({
                variant: "default",
                size: "lg",
                className:
                  "w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold tracking-wide text-xs sm:text-sm px-7 sm:px-9 py-5 sm:py-6 rounded-full shadow-lg hover:shadow-blue-500/25 transition-all hover:scale-105 justify-center gap-2 cursor-pointer",
              })}
            >
              <span>START 30-DAY FREE TRIAL</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}

          <a
            href="#pricing"
            className={buttonVariants({
              variant: "outline",
              size: "lg",
              className:
                "w-full sm:w-auto bg-white/90 hover:bg-white text-slate-800 border-blue-200 hover:border-blue-400 font-bold tracking-wide text-xs sm:text-sm px-6 sm:px-8 py-5 sm:py-6 rounded-full shadow-sm hover:shadow transition-all justify-center gap-2 cursor-pointer",
            })}
          >
            <span>VIEW PRICING & PLANS</span>
          </a>
        </div>

        {/* Platform Highlights & Workspace Sign-In */}
        <div className="pt-2 space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] sm:text-xs font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              5 Cognitive Games
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              AI Face &amp; Tab Proctoring
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
              Dedicated Company Subdomains
            </span>
          </div>
          {!showAuthed && (
            <p className="text-xs text-slate-500">
              Already have a workspace?{" "}
              <Link href="/login" className="font-bold text-blue-600 hover:text-blue-700 underline underline-offset-4">
                Sign in to your account →
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* Right Column: Interactive AI Candidate Telemetry Console (TechTantra Benchmark) */}
      <div className="relative z-10 flex justify-center items-center py-4 lg:py-6">
        <HeroConsoleCard />
      </div>
    </main>
  );
}
