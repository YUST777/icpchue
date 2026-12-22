import { FileText, Code } from "lucide-react";

interface MobileViewToggleProps {
    mobileView: "problem" | "code";
    setMobileView: (view: "problem" | "code") => void;
    /** Style variant: "pill" for the problem/ header, "tabs" for the mirror header */
    variant?: "pill" | "tabs";
}

export function MobileViewToggle({
    mobileView,
    setMobileView,
    variant = "pill",
}: MobileViewToggleProps) {
    if (variant === "tabs") {
        return (
            <div className="flex md:hidden w-full border-t border-[var(--color-line)]">
                <button
                    onClick={() => setMobileView("problem")}
                    className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 text-xs sm:text-sm font-medium transition-colors relative touch-manipulation active:bg-white/[0.08]
                        ${
                            mobileView === "problem"
                                ? "text-white bg-white/[0.04]"
                                : "text-[var(--color-text-secondary)] active:text-white active:bg-white/[0.04]"
                        }`}
                >
                    <FileText size={14} className="sm:w-4 sm:h-4" />
                    <span>Problem</span>
                    {mobileView === "problem" && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E8C15A]" />
                    )}
                </button>
                <button
                    onClick={() => setMobileView("code")}
                    className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 text-xs sm:text-sm font-medium transition-colors relative touch-manipulation active:bg-white/[0.08]
                        ${
                            mobileView === "code"
                                ? "text-white bg-white/[0.04]"
                                : "text-[var(--color-text-secondary)] active:text-white active:bg-white/[0.04]"
                        }`}
                >
                    <Code size={14} className="sm:w-4 sm:h-4" />
                    <span>Code</span>
                    {mobileView === "code" && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E8C15A]" />
                    )}
                </button>
            </div>
        );
    }

    // "pill" variant
    return (
        <div className="flex md:hidden bg-[var(--color-raised)] p-0.5 rounded-lg border border-[var(--color-line)] shrink-0">
            <button
                onClick={() => setMobileView("problem")}
                aria-label="View problem statement"
                className={`min-w-[36px] h-8 px-2 flex items-center justify-center gap-1 rounded-md transition-all text-xs font-medium ${
                    mobileView === "problem"
                        ? "bg-[var(--color-raised)] text-white shadow-sm border border-[var(--color-line)]"
                        : "text-[var(--color-text-secondary)] hover:text-white active:bg-white/[0.04]"
                }`}
            >
                <FileText size={14} strokeWidth={2.5} />
            </button>
            <button
                onClick={() => setMobileView("code")}
                aria-label="View code editor"
                className={`min-w-[36px] h-8 px-2 flex items-center justify-center gap-1 rounded-md transition-all text-xs font-medium ${
                    mobileView === "code"
                        ? "bg-[var(--color-raised)] text-white shadow-sm border border-[var(--color-line)]"
                        : "text-[var(--color-text-secondary)] hover:text-white active:bg-white/[0.04]"
                }`}
            >
                <Code size={14} strokeWidth={2.5} />
            </button>
        </div>
    );
}
