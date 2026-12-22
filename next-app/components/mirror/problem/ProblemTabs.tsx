import { FileText, History, BarChart2, PenTool, PlayCircle } from 'lucide-react';
import { Tooltip } from '@/components/ui/Tooltip';

interface ProblemTabsProps {
    activeTab: 'description' | 'submissions' | 'analytics' | 'solution';
    setActiveTab: (tab: 'description' | 'submissions' | 'analytics' | 'solution') => void;
    isWhiteboardExpanded: boolean;
    setIsWhiteboardExpanded: (expanded: boolean) => void;
}

export default function ProblemTabs({
    activeTab,
    setActiveTab,
    isWhiteboardExpanded,
    setIsWhiteboardExpanded
}: ProblemTabsProps) {
    return (
        <div
            className="flex border-b border-[var(--color-line)] bg-[var(--color-raised)] overflow-x-auto overflow-y-hidden scrollbar-hide shrink-0"
            data-lenis-prevent
            style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}
        >
            <button
                id="onboarding-tab-description"
                onClick={() => setActiveTab('description')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 sm:py-3 text-[10px] sm:text-xs font-medium transition-colors touch-manipulation shrink-0 min-h-[44px] ${activeTab === 'description' ? 'text-white border-b-2 border-[#E8C15A] bg-[var(--color-surface)]' : 'text-[var(--color-text-secondary)] active:text-white'}`}
            >
                <Tooltip content="Problem Description" position="bottom">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <FileText size={12} className="sm:w-[14px] sm:h-[14px]" />
                        <span className="whitespace-nowrap">Description</span>
                    </div>
                </Tooltip>
            </button>

            <button
                id="onboarding-tab-submissions"
                onClick={() => setActiveTab('submissions')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 sm:py-3 text-[10px] sm:text-xs font-medium transition-colors touch-manipulation shrink-0 min-h-[44px] ${activeTab === 'submissions' ? 'text-white border-b-2 border-[#E8C15A] bg-[var(--color-surface)]' : 'text-[var(--color-text-secondary)] active:text-white'}`}
            >
                <Tooltip content="View Submissions" position="bottom">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <History size={12} className="sm:w-[14px] sm:h-[14px]" />
                        <span className="whitespace-nowrap">Submissions</span>
                    </div>
                </Tooltip>
            </button>

            <button
                id="onboarding-tab-analytics"
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 sm:py-3 text-[10px] sm:text-xs font-medium transition-colors touch-manipulation shrink-0 min-h-[44px] ${activeTab === 'analytics' ? 'text-white border-b-2 border-[#E8C15A] bg-[var(--color-surface)]' : 'text-[var(--color-text-secondary)] active:text-white'}`}
            >
                <Tooltip content="Problem Analytics" position="bottom">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <BarChart2 size={12} className="sm:w-[14px] sm:h-[14px]" />
                        <span className="whitespace-nowrap">Analytics</span>
                    </div>
                </Tooltip>
            </button>

            <button
                id="onboarding-tab-solution"
                onClick={() => setActiveTab('solution')}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 sm:py-3 text-[10px] sm:text-xs font-medium transition-colors touch-manipulation shrink-0 min-h-[44px] ${activeTab === 'solution' ? 'text-white border-b-2 border-[#E8C15A] bg-[var(--color-surface)]' : 'text-[var(--color-text-secondary)] active:text-white'}`}
            >
                <Tooltip content="View Solution" position="bottom">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <PlayCircle size={12} className="sm:w-[14px] sm:h-[14px]" />
                        <span className="whitespace-nowrap">Solution</span>
                    </div>
                </Tooltip>
            </button>

            <button
                onClick={() => setIsWhiteboardExpanded(!isWhiteboardExpanded)}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-6 py-2.5 sm:py-3 text-[10px] sm:text-xs font-medium transition-colors border-l border-[var(--color-line)] shrink-0 min-h-[44px] touch-manipulation ${isWhiteboardExpanded ? 'text-[#E8C15A] bg-[var(--color-raised)]' : 'text-[var(--color-text-secondary)] active:text-white'}`}
            >
                <Tooltip content="Toggle Whiteboard" position="bottom">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <PenTool size={12} className="sm:w-[14px] sm:h-[14px]" />
                        <span className="whitespace-nowrap">Whiteboard</span>
                    </div>
                </Tooltip>
            </button>
        </div>
    );
}
