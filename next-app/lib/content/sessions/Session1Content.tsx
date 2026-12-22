import { Terminal, Info, AlertTriangle, FileText } from 'lucide-react';

export default function Session1Content() {
    return (
        <div className="space-y-12 text-white">
            <section className="space-y-6">
                <div className="flex items-center gap-3 text-[#E8C15A] mb-6">
                    <Terminal className="w-6 h-6" />
                    <h2 className="text-2xl sm:text-3xl font-medium">Standard I/O: iostream</h2>
                </div>
                <div className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6 sm:p-8">
                    <h3 className="text-xl font-medium mb-4 text-white">Console Output (cout)</h3>
                    <p className="text-[var(--color-text-secondary)] mb-4 leading-relaxed">
                        The <code className="text-[#E8C15A] bg-white/[0.04] px-1.5 py-0.5 rounded font-mono">cout</code> object is used for outputting data to the standard output device (usually your screen). It is buffered and type-safe.
                    </p>
                    <div className="bg-black/50 rounded-[9px] p-4 font-mono text-sm border border-[var(--color-line)] mb-6 overflow-x-auto">
                        <pre className="text-green-400">{`// Example of formatting with iomanip
cout << right << setw(5) << 122;
cout << setw(5) << 78 << '\\n';

// Basic Types
int num = 10;
string str = "Hello, CPP!";
cout << "Result: " << num << " - " << str << endl;`}</pre>
                    </div>
                </div>
                <div className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6 sm:p-8">
                    <h3 className="text-xl font-medium mb-4 text-white">Console Input (cin)</h3>
                    <p className="text-[var(--color-text-secondary)] mb-4">Used for getting input from the user. Note that <code className="text-[#E8C15A]">cin</code> stops reading at whitespace (space, tab, newline).</p>
                    <div className="bg-blue-900/20 border border-blue-500/20 rounded-[9px] p-4 mb-6">
                        <h4 className="text-blue-400 font-medium mb-2 text-sm uppercase tracking-wider flex items-center gap-2">
                            <Info className="w-4 h-4" /> Pro Tip: getline()
                        </h4>
                        <p className="text-sm text-white mb-2">To read a full line of text including spaces, use <code className="font-mono bg-black/30 px-1 rounded">getline(cin, str)</code>.</p>
                        <div className="bg-black/30 p-2 rounded text-xs font-mono text-[var(--color-text-secondary)]">
                            <pre>{`string str;
// Reads until space
cin >> str; 

// Reads whole line until enter
getline(cin, str);

// Reads until custom delimiter ('.')
getline(cin, str, '.');`}</pre>
                        </div>
                    </div>
                </div>
            </section>

            <section className="space-y-6 pt-8 border-t border-[var(--color-line)]">
                <div className="flex items-center gap-3 text-[#E8C15A] mb-6">
                    <AlertTriangle className="w-6 h-6" />
                    <h2 className="text-2xl sm:text-3xl font-medium">Error & Logging</h2>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-[var(--color-surface)] p-5 rounded-[9px] border border-[var(--color-line)]">
                        <h4 className="font-medium text-red-400 mb-2">cerr (Unbuffered)</h4>
                        <p className="text-sm text-[var(--color-text-secondary)]">Outputs immediately. Best for critical errors.</p>
                    </div>
                    <div className="bg-[var(--color-surface)] p-5 rounded-[9px] border border-[var(--color-line)]">
                        <h4 className="font-medium text-yellow-400 mb-2">clog (Buffered)</h4>
                        <p className="text-sm text-[var(--color-text-secondary)]">Stores in buffer first. Best for non-critical logging.</p>
                    </div>
                </div>
            </section>

            <section className="space-y-6 pt-8 border-t border-[var(--color-line)]">
                <div className="flex items-center gap-3 text-[#E8C15A] mb-6">
                    <FileText className="w-6 h-6" />
                    <h2 className="text-2xl sm:text-3xl font-medium">Data Types & Limits</h2>
                </div>
                <p className="text-[var(--color-text-secondary)]">Understanding the limits of data types is crucial in Competitive Programming to avoid Overflow and Underflow.</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                    {['int', 'double', 'float', 'char', 'bool', 'long long', 'short', 'unsigned int'].map(type => (
                        <div key={type} className="bg-[var(--color-surface)] p-3 rounded-lg border border-[var(--color-line)] font-mono text-sm text-[#E8C15A]">{type}</div>
                    ))}
                </div>
                <div className="bg-[var(--color-surface)] rounded-[12px] border border-[var(--color-line)] p-6">
                    <h3 className="text-lg font-medium mb-3 text-white">How to check limits?</h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <span className="text-xs text-[var(--color-text-secondary)] uppercase font-medium block mb-2">Modern C++ (limits)</span>
                            <pre className="bg-black/50 p-3 rounded-lg text-xs font-mono text-green-400">{`#include <limits>
cout << numeric_limits<int>::max();`}</pre>
                        </div>
                        <div>
                            <span className="text-xs text-[var(--color-text-secondary)] uppercase font-medium block mb-2">Simpler (climits)</span>
                            <pre className="bg-black/50 p-3 rounded-lg text-xs font-mono text-green-400">{`#include <climits>
cout << INT_MAX;`}</pre>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
