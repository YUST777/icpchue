import Link from "next/link";
import { ChevronLeft, ChevronRight, ListVideo, Shuffle } from "lucide-react";
import { Tooltip } from "@/components/ui/Tooltip";

interface NavigationBlockProps {
    navigationBaseUrl: string;
    prevId: string | null;
    nextId: string | null;
    prevLabel?: string;
    nextLabel?: string;
    onOpenDrawer?: () => void;
    showShuffle?: boolean;
    onShuffle?: () => string | null;
}

export function NavigationBlock({
    navigationBaseUrl,
    prevId,
    nextId,
    prevLabel,
    nextLabel,
    onOpenDrawer,
    showShuffle = false,
    onShuffle,
}: NavigationBlockProps) {
    return (
        <div className="flex items-center rounded-lg h-9 overflow-hidden ml-1 sm:ml-2 bg-[var(--color-raised)] border border-[var(--color-line)]">
            <Tooltip content="Problem List" position="bottom">
                {onOpenDrawer ? (
                    <button
                        onClick={onOpenDrawer}
                        aria-label="Problem list"
                        className="flex items-center gap-2 px-2.5 sm:px-4 lg:px-6 h-full text-white hover:bg-[#1B1B1B] transition-colors font-medium text-xs sm:text-sm whitespace-nowrap"
                    >
                        <ListVideo size={16} className="opacity-70" />
                        <span className="hidden lg:inline">Problem List</span>
                    </button>
                ) : (
                    <Link
                        href={navigationBaseUrl}
                        aria-label="Problem list"
                        className="flex items-center gap-2 px-2.5 sm:px-4 lg:px-6 h-full text-white hover:bg-[#1B1B1B] transition-colors font-medium text-xs sm:text-sm whitespace-nowrap"
                    >
                        <ListVideo size={16} className="opacity-70" />
                        <span className="hidden lg:inline">Problem List</span>
                    </Link>
                )}
            </Tooltip>

            <div className="w-px h-full bg-white/[0.08]" />

            {/* Previous */}
            <Tooltip content={prevLabel || "Previous problem"} position="bottom">
                <Link
                    href={
                        prevId
                            ? `${navigationBaseUrl}/${prevId.trim()}`
                            : "#"
                    }
                    className={`w-9 sm:w-10 lg:w-12 h-full flex items-center justify-center transition-colors ${
                        prevId
                            ? "text-[var(--color-text-secondary)] hover:text-white hover:bg-[#1B1B1B]"
                            : "text-white/20 cursor-not-allowed pointer-events-none"
                    }`}
                    aria-label="Previous problem"
                    aria-disabled={!prevId}
                >
                    <ChevronLeft size={16} />
                </Link>
            </Tooltip>

            <div className="w-px h-full bg-white/[0.08]" />

            {/* Next */}
            <Tooltip content={nextLabel || "Next problem"} position="bottom">
                <Link
                    href={
                        nextId
                            ? `${navigationBaseUrl}/${nextId.trim()}`
                            : "#"
                    }
                    className={`w-9 sm:w-10 lg:w-12 h-full flex items-center justify-center transition-colors ${
                        nextId
                            ? "text-[var(--color-text-secondary)] hover:text-white hover:bg-[#1B1B1B]"
                            : "text-white/20 cursor-not-allowed pointer-events-none"
                    }`}
                    aria-label="Next problem"
                    aria-disabled={!nextId}
                >
                    <ChevronRight size={16} />
                </Link>
            </Tooltip>

            {/* Shuffle */}
            {showShuffle && onShuffle && (
                <>
                    <div className="w-px h-full bg-white/[0.08]" />
                    <Tooltip content="Random problem" position="bottom">
                        <Link
                            href={(() => {
                                const rid = onShuffle();
                                return rid
                                    ? `${navigationBaseUrl}/${rid}`
                                    : "#";
                            })()}
                            aria-label="Random problem"
                            className="w-9 sm:w-10 lg:w-12 h-full flex items-center justify-center text-[var(--color-text-secondary)] hover:text-white hover:bg-[#1B1B1B] transition-colors"
                        >
                            <Shuffle size={14} />
                        </Link>
                    </Tooltip>
                </>
            )}
        </div>
    );
}
