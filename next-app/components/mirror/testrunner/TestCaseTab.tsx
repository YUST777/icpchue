import { useState } from 'react';
import {
    CheckCircle2,
    XCircle,
    Play,
    Plus,
    Edit2,
    Save,
    X
} from 'lucide-react';
import { SubmissionResult, Example, customTestCaseSchema } from '../types';

interface TestCaseTabProps {
    testCases: Example[];
    selectedTestCase: number;
    setSelectedTestCase: (index: number) => void;
    result: SubmissionResult | null;
    onAddTestCase?: (testCase: Example) => void;
    onDeleteTestCase?: (index: number) => void;
    onUpdateTestCase?: (index: number, testCase: Example) => void;
    sampleTestCasesCount: number;
}

export default function TestCaseTab({
    testCases,
    selectedTestCase,
    setSelectedTestCase,
    result,
    onAddTestCase,
    onDeleteTestCase,
    onUpdateTestCase,
    sampleTestCasesCount
}: TestCaseTabProps) {
    const [showAddForm, setShowAddForm] = useState(false);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [formInput, setFormInput] = useState('');
    const [formOutput, setFormOutput] = useState('');
    const [formError, setFormError] = useState<string | null>(null);

    const handleAddTestCase = () => {
        setFormError(null);
        const validationResult = customTestCaseSchema.safeParse({
            input: formInput,
            output: formOutput
        });
        if (!validationResult.success) {
            setFormError(validationResult.error.issues[0]?.message || 'Invalid input');
            return;
        }
        const newTestCase: Example = {
            input: formInput.trim(),
            output: formOutput.trim(),
            expectedOutput: formOutput.trim(),
            isCustom: true
        };
        onAddTestCase?.(newTestCase);
        setFormInput('');
        setFormOutput('');
        setShowAddForm(false);
    };

    const handleUpdateTestCase = () => {
        if (editingIndex === null) return;
        setFormError(null);
        const validationResult = customTestCaseSchema.safeParse({
            input: formInput,
            output: formOutput
        });
        if (!validationResult.success) {
            setFormError(validationResult.error.issues[0]?.message || 'Invalid input');
            return;
        }
        const updatedTestCase: Example = {
            input: formInput.trim(),
            output: formOutput.trim(),
            expectedOutput: formOutput.trim(),
            isCustom: true
        };
        onUpdateTestCase?.(editingIndex, updatedTestCase);
        setFormInput('');
        setFormOutput('');
        setEditingIndex(null);
    };

    const startEditing = (index: number) => {
        const tc = testCases[index];
        setFormInput(tc.input);
        setFormOutput(tc.output || tc.expectedOutput || '');
        setEditingIndex(index);
        setShowAddForm(false);
        setFormError(null);
    };

    const cancelEditing = () => {
        setEditingIndex(null);
        setShowAddForm(false);
        setFormInput('');
        setFormOutput('');
        setFormError(null);
    };

    const isCustomTestCase = (index: number) => {
        return index >= sampleTestCasesCount || testCases[index]?.isCustom;
    };

    return (
        <>
            {/* Case Tabs with Add Button */}
            <div className="flex items-center gap-1.5 flex-wrap mb-2">
                {testCases.map((tc, index) => (
                    <div key={index} className="relative group">
                        <button
                            onClick={() => {
                                setSelectedTestCase(index);
                                cancelEditing();
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-2 ${selectedTestCase === index
                                ? 'bg-[#1B1B1B] text-white shadow-sm'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[#1B1B1B]/50'
                                } ${tc.isCustom ? 'pr-7' : ''}`}
                        >
                            {result && result.results[index] && (
                                result.results[index].passed
                                    ? <CheckCircle2 size={12} className="text-green-400" />
                                    : <XCircle size={12} className="text-red-400" />
                            )}
                            {tc.isCustom && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" title="Custom test case" />}
                            Case {index + 1}
                        </button>
                        {isCustomTestCase(index) && onDeleteTestCase && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (window.confirm('Delete this test case?')) {
                                        onDeleteTestCase(index);
                                        if (selectedTestCase >= testCases.length - 1) {
                                            setSelectedTestCase(Math.max(0, testCases.length - 2));
                                        }
                                    }
                                }}
                                className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 min-w-0! min-h-0! p-0! bg-red-500 text-white rounded-full opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-opacity hover:bg-red-600"
                                title="Delete test case"
                            >
                                <X size={10} />
                            </button>
                        )}
                    </div>
                ))}

                {onAddTestCase && (
                    <button
                        onClick={() => {
                            setShowAddForm(true);
                            setEditingIndex(null);
                            setFormInput('');
                            setFormOutput('');
                            setFormError(null);
                        }}
                        className="px-3 py-1.5 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 text-[#E8C15A] hover:bg-[#E8C15A]/10 border border-dashed border-[#E8C15A]/30 hover:border-[#E8C15A]/50"
                    >
                        <Plus size={12} />
                        Add
                    </button>
                )}
            </div>

            {/* Add/Edit Form */}
            {(showAddForm || editingIndex !== null) && (
                <div className="bg-[#1B1B1B] rounded-[9px] p-3 border border-[var(--color-line)] space-y-3 animate-fade-in flex flex-col min-h-0">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-white">
                            {editingIndex !== null ? `Edit Test Case ${editingIndex + 1}` : 'Add Custom Test Case'}
                        </h3>
                        <button
                            onClick={cancelEditing}
                            className="p-1 text-[var(--color-text-muted)] hover:text-white transition-colors"
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {formError && (
                        <div className="px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400">
                            {formError}
                        </div>
                    )}

                    <div className="flex flex-col md:grid md:grid-cols-2 gap-3 md:gap-4 flex-1 min-h-0">
                        <div className="flex flex-col min-h-0">
                            <label className="text-[10px] md:text-xs font-medium text-[var(--color-text-muted)] mb-1.5 md:mb-2 block uppercase tracking-wider">
                                Input <span className="text-red-400">*</span>
                            </label>
                            <textarea
                                value={formInput}
                                onChange={(e) => setFormInput(e.target.value)}
                                placeholder="Enter test input..."
                                className="w-full h-28 md:h-40 bg-[#1B1B1B] border border-[var(--color-line)] rounded-lg p-2.5 md:p-3 text-xs md:text-sm font-mono text-[#d4d4d4] placeholder-[#555] focus:outline-none focus:border-[#E8C15A]/50 resize-none scrollbar-thin scrollbar-thumb-white/10"
                            />
                        </div>
                        <div className="flex flex-col min-h-0">
                            <label className="text-[10px] md:text-xs font-medium text-[var(--color-text-muted)] mb-1.5 md:mb-2 block uppercase tracking-wider">
                                Expected Output <span className="text-[var(--color-text-muted)]">(optional)</span>
                            </label>
                            <textarea
                                value={formOutput}
                                onChange={(e) => setFormOutput(e.target.value)}
                                placeholder="Enter expected output..."
                                className="w-full h-28 md:h-40 bg-[#1B1B1B] border border-[var(--color-line)] rounded-lg p-2.5 md:p-3 text-xs md:text-sm font-mono text-[#d4d4d4] placeholder-[#555] focus:outline-none focus:border-[#E8C15A]/50 resize-none scrollbar-thin scrollbar-thumb-white/10"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            onClick={cancelEditing}
                            className="px-4 py-2 text-xs font-medium text-[var(--color-text-muted)] hover:text-white transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={editingIndex !== null ? handleUpdateTestCase : handleAddTestCase}
                            className="px-4 py-2 bg-[var(--color-action)] hover:bg-[var(--color-action-hover)] text-black text-xs font-medium rounded-lg transition-colors flex items-center gap-2"
                        >
                            <Save size={14} />
                            {editingIndex !== null ? 'Update' : 'Add Test Case'}
                        </button>
                    </div>
                </div>
            )}

            {/* Selected Test Case Details */}
            {!showAddForm && editingIndex === null && testCases[selectedTestCase] && (
                <div className="flex flex-col md:grid md:grid-cols-3 gap-3 md:gap-3 flex-1 md:min-h-0">
                    <div className="flex flex-col shrink-0 md:shrink md:flex-1 md:min-h-0">
                        <div className="flex items-center justify-between mb-1.5 shrink-0">
                            <label className="text-[10px] md:text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Input</label>
                            {isCustomTestCase(selectedTestCase) && onUpdateTestCase && (
                                <button
                                    onClick={() => startEditing(selectedTestCase)}
                                    className="p-1 text-[var(--color-text-muted)] hover:text-[#E8C15A] transition-colors"
                                    title="Edit test case"
                                >
                                    <Edit2 size={12} />
                                </button>
                            )}
                        </div>
                        <div className="bg-[#1B1B1B] rounded-lg p-2.5 border border-[var(--color-line)] font-mono text-xs text-[#d4d4d4] whitespace-pre-wrap leading-relaxed overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 min-h-[44px] max-h-[140px] md:max-h-none md:flex-1">
                            {testCases[selectedTestCase].input || <span className="italic text-[var(--color-text-muted)]">Empty input</span>}
                        </div>
                    </div>
                    <div className="flex flex-col shrink-0 md:shrink md:flex-1 md:min-h-0">
                        <div className="flex items-center justify-between mb-1.5 shrink-0">
                            <label className="text-[10px] md:text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Expected Output</label>
                        </div>
                        <div className="bg-[#1B1B1B] rounded-lg p-2.5 border border-[var(--color-line)] font-mono text-xs text-[#d4d4d4] whitespace-pre-wrap leading-relaxed overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 min-h-[44px] max-h-[140px] md:max-h-none md:flex-1">
                            {testCases[selectedTestCase].output || testCases[selectedTestCase].expectedOutput || <span className="italic text-[var(--color-text-muted)]">No expected output</span>}
                        </div>
                    </div>

                    {/* Actual Output */}
                    <div className="flex flex-col shrink-0 md:shrink md:flex-1 md:min-h-0">
                        <div className="flex items-center justify-between mb-1.5 shrink-0">
                            <label className="text-[10px] md:text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">Actual Output</label>
                            {result && result.results[selectedTestCase] && (
                                <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${result.results[selectedTestCase].passed ? 'bg-[#E8C15A]/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                    {result.results[selectedTestCase].verdict}
                                </span>
                            )}
                        </div>
                        <div className={`bg-[#1B1B1B] rounded-lg p-2.5 border font-mono text-xs whitespace-pre-wrap leading-relaxed overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 min-h-[44px] max-h-[140px] md:max-h-none md:flex-1 ${result && result.results[selectedTestCase]
                            ? result.results[selectedTestCase].passed
                                ? 'border-[#E8C15A]/20 text-[#d4d4d4]'
                                : 'border-red-500/20 text-red-300'
                            : 'border-[var(--color-line)] text-[var(--color-text-muted)]'
                            }`}>
                            {result && result.results[selectedTestCase]
                                ? (result.results[selectedTestCase].output || <span className="italic opacity-50">No output</span>)
                                : <span className="italic opacity-30">Run code to see output</span>
                            }
                        </div>
                    </div>
                </div>
            )}

            {/* Empty State */}
            {testCases.length === 0 && !showAddForm && (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                    <div className="w-16 h-16 rounded-full bg-white/[0.04] flex items-center justify-center mb-4">
                        <Play size={28} className="text-[var(--color-text-muted)]" />
                    </div>
                    <p className="text-[var(--color-text-muted)] text-sm mb-4">No test cases available</p>
                    {onAddTestCase && (
                        <button
                            onClick={() => {
                                setShowAddForm(true);
                                setFormInput('');
                                setFormOutput('');
                            }}
                            className="px-4 py-2 text-xs font-medium rounded-lg flex items-center gap-2 text-[#E8C15A] hover:bg-[#E8C15A]/10 border border-[#E8C15A]/30"
                        >
                            <Plus size={14} />
                            Add Custom Test Case
                        </button>
                    )}
                </div>
            )}
        </>
    );
}
