import { Terminal } from 'lucide-react';

export default function Session4Content() {
    return (
        <div className="space-y-12 text-white">
            <section className="space-y-6">
                <div className="flex items-center gap-3 text-[#E8C15A] mb-6">
                    <Terminal className="w-6 h-6" />
                    <h2 className="text-2xl sm:text-3xl font-medium">Revision Session</h2>
                </div>
                <div className="mb-8">
                    <p className="text-[var(--color-text-secondary)] text-lg">This session covers a comprehensive review of all topics from the previous sessions. Complete the 3 practice problems below to test your understanding.</p>
                </div>

                {/* Practice Problems */}
                <div className="space-y-6">
                    <h3 className="text-xl font-medium text-white border-l-4 border-[#E8C15A] pl-3">Practice Problems</h3>

                    {/* Problem 1 */}
                    <div className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6 sm:p-8">
                        <div className="flex items-center gap-2 mb-4">
                            <span className="bg-[#E8C15A] text-black px-2.5 py-1 rounded-full text-xs font-medium">Problem 1</span>
                            <span className="text-[var(--color-text-secondary)] text-sm">I/O & Data Types</span>
                        </div>
                        <h4 className="text-lg font-medium mb-3 text-white">Sum of Two Numbers</h4>
                        <p className="text-[var(--color-text-secondary)] mb-4">Read two integers from the user and print their sum. Make sure to handle the case where the sum might overflow.</p>
                        <div className="bg-black/50 rounded-[9px] p-4 font-mono text-sm border border-[var(--color-line)] overflow-x-auto">
                            <pre className="text-green-400">{`// Sample Input:
5 7
// Sample Output:
12`}</pre>
                        </div>
                    </div>

                    {/* Problem 2 */}
                    <div className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6 sm:p-8">
                        <div className="flex items-center gap-2 mb-4">
                            <span className="bg-[#E8C15A] text-black px-2.5 py-1 rounded-full text-xs font-medium">Problem 2</span>
                            <span className="text-[var(--color-text-secondary)] text-sm">Control Flow</span>
                        </div>
                        <h4 className="text-lg font-medium mb-3 text-white">Grade Calculator</h4>
                        <p className="text-[var(--color-text-secondary)] mb-4">Given a score (0-100), print the corresponding grade: A (90-100), B (80-89), C (70-79), D (60-69), F (below 60).</p>
                        <div className="bg-black/50 rounded-[9px] p-4 font-mono text-sm border border-[var(--color-line)] overflow-x-auto">
                            <pre className="text-green-400">{`// Sample Input:
85
// Sample Output:
B`}</pre>
                        </div>
                    </div>

                    {/* Problem 3 */}
                    <div className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6 sm:p-8">
                        <div className="flex items-center gap-2 mb-4">
                            <span className="bg-[#E8C15A] text-black px-2.5 py-1 rounded-full text-xs font-medium">Problem 3</span>
                            <span className="text-[var(--color-text-secondary)] text-sm">Loops</span>
                        </div>
                        <h4 className="text-lg font-medium mb-3 text-white">Factorial</h4>
                        <p className="text-[var(--color-text-secondary)] mb-4">Given a non-negative integer n, print n! (n factorial). Remember: 0! = 1.</p>
                        <div className="bg-black/50 rounded-[9px] p-4 font-mono text-sm border border-[var(--color-line)] overflow-x-auto">
                            <pre className="text-green-400">{`// Sample Input:
5
// Sample Output:
120`}</pre>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
