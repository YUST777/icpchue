"use client";

import { CFProblemData } from "../shared/types";
import type { SheetProblem } from "./ProblemDrawer";
import {
    HeaderLogo,
    NavigationBlock,
    HeaderActions,
    MobileViewToggle,
    useNavigationIds,
} from "../header";
import { Play, CloudUpload, StickyNote, Search, Loader2 } from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";
import { CommandPalette } from "../header/CommandPalette";
import { useUIStore } from "@/hooks/useUIStore";
import { useState } from "react";

interface ProblemHeaderProps {
    sheetId: string;
    problem: CFProblemData | null;
    mobileView: "problem" | "code";
    setMobileView: (view: "problem" | "code") => void;
    navigationBaseUrl: string;
    problemId: string;
    onToggleSidebar: () => void;
    onOpenDrawer?: () => void;
    sheetProblems?: SheetProblem[];
    onSubmit: () => void;
    onRunTests: () => void;
    submitting: boolean;
    isRunningTests?: boolean;
    isSubmittingCF?: boolean;
    activeTab: 'description' | 'submissions' | 'analytics' | 'solution';
    setActiveTab: (tab: 'description' | 'submissions' | 'analytics' | 'solution') => void;
    showNotes: boolean;
    setShowNotes: (show: boolean) => void;
}

export default function ProblemHeader({
    problem,
    mobileView,
    setMobileView,
    navigationBaseUrl,
    problemId,
    onOpenDrawer,
    sheetProblems,
    onSubmit,
    onRunTests,
    submitting,
    isRunningTests,
    isSubmittingCF,
    activeTab,
    setActiveTab,
    showNotes,
    setShowNotes
}: ProblemHeaderProps) {
    const { prevId, nextId, prevProblem, nextProblem, getRandomId } =
        useNavigationIds({ problemId, sheetProblems });

    const { toggleSearch } = useUIStore();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    return (
        <div className="flex flex-col gap-4 border-b border-[var(--color-line)] bg-[var(--color-surface)] px-2 sm:px-4 py-1.5 sm:py-2 shrink-0 relative z-[100]">
            <div className="h-12 sm:h-14 flex items-center justify-between px-1 sm:px-4 w-full min-h-[48px] relative">
                {/* Left Side: Logo + Navigation */}
                <div className="flex items-center gap-2">
                    <HeaderLogo navigationBaseUrl={navigationBaseUrl} />
                    <NavigationBlock
                        navigationBaseUrl={navigationBaseUrl}
                        prevId={prevId}
                        nextId={nextId}
                        prevLabel={
                            prevProblem
                                ? `Prev: ${prevProblem.name}`
                                : undefined
                        }
                        nextLabel={
                            nextProblem
                                ? `Next: ${nextProblem.name}`
                                : undefined
                        }
                        onOpenDrawer={onOpenDrawer}
                        showShuffle={
                            !!(sheetProblems && sheetProblems.length > 1)
                        }
                        onShuffle={getRandomId}
                    />
                </div>

                {/* Center: Submit & Run Actions (Prominent). Shown wherever the split
                    editor is (md+): laptops with Windows display scaling or browser
                    zoom report widths under 1024px and lost the Submit button. Below
                    lg it sits in the header flow so it cannot overlap the navigation. */}
                <div className="hidden md:flex flex-col min-w-0 flex-1 items-center justify-center lg:absolute lg:left-1/2 lg:-translate-x-1/2">
                    <div className="flex items-center gap-1.5 p-1 rounded-[9px] bg-white/[0.04] border border-[var(--color-line)]">
                        <Tooltip content="Quick Search" shortcut={["Ctrl", "K"]} position="bottom">
                            <button
                                aria-label="Quick search"
                                onClick={toggleSearch}
                                className="p-2 w-10 h-10 hidden lg:flex items-center justify-center bg-[var(--color-raised)] hover:bg-[var(--color-raised)] text-[var(--color-text-secondary)] hover:text-[#E8C15A] rounded-lg transition-all border border-[var(--color-line)] hover:border-[#E8C15A]/20"
                            >
                                <Search size={18} />
                            </button>
                        </Tooltip>

                        <div className="hidden lg:block w-px h-4 bg-white/[0.04] mx-0.5" />

                        <Tooltip content={isRunningTests ? "Judging test cases..." : "Run Local Tests"} shortcut={["Ctrl", "'"]} position="bottom">
                            <button
                                onClick={onRunTests}
                                disabled={submitting}
                                aria-label="Run Local Tests"
                                className={`p-2 w-10 h-10 flex items-center justify-center rounded-lg transition-all border ${
                                    isRunningTests
                                        ? 'bg-[#E8C15A]/15 border-[#E8C15A]/40 text-[#E8C15A]'
                                        : 'bg-[var(--color-raised)] hover:bg-[var(--color-raised)] disabled:opacity-50 disabled:cursor-not-allowed text-[var(--color-text-secondary)] hover:text-white border-[var(--color-line)] hover:border-[var(--color-line)]'
                                }`}
                            >
                                {isRunningTests ? (
                                    <Loader2 size={18} className="animate-spin text-[#E8C15A]" />
                                ) : (
                                    <Play size={18} fill="currentColor" className="ml-0.5" />
                                )}
                            </button>
                        </Tooltip>

                        <Tooltip content={isSubmittingCF ? "Submitting to Codeforces..." : "Submit to Codeforces"} shortcut={["Ctrl", "Enter"]} position="bottom">
                            <button
                                onClick={onSubmit}
                                disabled={submitting}
                                aria-label="Submit to Codeforces"
                                className={`flex items-center gap-2 px-3 lg:px-5 h-10 font-medium rounded-lg transition-all border lg:min-w-[120px] justify-center ${
                                    isSubmittingCF
                                        ? 'bg-[#E8C15A]/15 border-[#E8C15A]/40 text-[#E8C15A]'
                                        : 'bg-[var(--color-raised)] hover:bg-[var(--color-raised)] disabled:opacity-50 disabled:cursor-not-allowed text-white border-[var(--color-line)] hover:border-[var(--color-line)]'
                                }`}
                            >
                                {isSubmittingCF ? (
                                    <Loader2 size={18} className="animate-spin text-[#E8C15A]" />
                                ) : (
                                    <CloudUpload size={18} className="text-[#E8C15A]" />
                                )}
                                <span className="text-sm">{isSubmittingCF ? "Submitting..." : "Submit"}</span>
                            </button>
                        </Tooltip>

                        <Tooltip content="Problem Notes" position="bottom">
                            <button
                                aria-label="Problem notes"
                                onClick={() => setShowNotes(!showNotes)}
                                className={`p-2 w-10 h-10 flex items-center justify-center rounded-lg transition-all border ${
                                    showNotes
                                    ? 'bg-[#E8C15A]/10 border-[#E8C15A]/30 text-[#E8C15A]'
                                    : 'bg-[var(--color-raised)] border-[var(--color-line)] text-[var(--color-text-secondary)] hover:text-white hover:bg-[var(--color-raised)] hover:border-[var(--color-line)]'
                                }`}
                            >
                                <StickyNote size={18} />
                            </button>
                        </Tooltip>
                    </div>
                </div>

                <CommandPalette 
                    problems={sheetProblems}
                    onRunTests={onRunTests}
                    onSubmit={onSubmit}
                    onOpenSettings={() => {
                        // We can trigger settings modal here if we expose it
                    }}
                />

                {/* Right Side: Actions (Desktop) */}
                <HeaderActions />

                {/* Mobile View Toggle */}
                <MobileViewToggle
                    mobileView={mobileView}
                    setMobileView={setMobileView}
                    variant="pill"
                />
            </div>
        </div>
    );
}
