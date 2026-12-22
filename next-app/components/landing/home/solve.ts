/** Checks a one-line C++ answer in the browser, with 64-bit whole numbers like the real judge. Nothing leaves the page. */

export type Verdict = { kind: 'ok' } | { kind: 'compile' } | { kind: 'wrong' | 'crash'; test: number; n: bigint; got?: bigint; want: bigint };

const right = (n: bigint) => (n * (n - BigInt(1))) / BigInt(2);

export const TESTS = [2, 4, 5, 1, 3, 6, 7, 8, 9, 10, 11, 25, 64, 99, 100, 101, 1000, 4321, 65535, 65536, 100000, 999999, 99999999, 1000000000].map(BigInt);

type Eval = (n: bigint) => bigint;
const wrap = (v: bigint) => BigInt.asIntN(64, v);

/** Turns `n * (n - 1) / 2` into a function. Knows n, whole numbers, + - * / % and brackets. Null when it does not compile. */
export function compile(source: string): Eval | null {
    const text = source.replace(/\b(\d+)(?:ll|LL)\b/g, '$1').replace(/;\s*$/, '');
    const tokens = text.match(/\d+|[a-z_]\w*|\S/gi) ?? [];
    let at = 0;
    const atom = (): Eval => {
        const token = tokens[at++];
        if (token === 'n') return (n) => n;
        if (token && /^\d{1,18}$/.test(token)) {
            const value = BigInt(token);
            return () => value;
        }
        if (token === '-') {
            const inner = atom();
            return (n) => wrap(-inner(n));
        }
        if (token === '(') {
            const inner = sum();
            if (tokens[at++] !== ')') throw new SyntaxError();
            return inner;
        }
        throw new SyntaxError();
    };
    const product = (): Eval => {
        let left = atom();
        while (['*', '/', '%'].includes(tokens[at])) {
            const sign = tokens[at++];
            const a = left;
            const b = atom();
            left = sign === '*' ? (n) => wrap(a(n) * b(n)) : sign === '/' ? (n) => a(n) / b(n) : (n) => a(n) % b(n);
        }
        return left;
    };
    const sum = (): Eval => {
        let left = product();
        while (['+', '-'].includes(tokens[at])) {
            const sign = tokens[at++];
            const a = left;
            const b = product();
            left = sign === '+' ? (n) => wrap(a(n) + b(n)) : (n) => wrap(a(n) - b(n));
        }
        return left;
    };
    try {
        const result = sum();
        return at === tokens.length ? result : null;
    } catch {
        return null;
    }
}

export function judge(source: string): Verdict {
    const run = source.length <= 200 ? compile(source) : null;
    if (!run) return { kind: 'compile' };
    for (const [i, n] of TESTS.entries()) {
        const want = right(n);
        try {
            const got = run(n);
            if (got !== want) return { kind: 'wrong', test: i + 1, n, got, want };
        } catch {
            return { kind: 'crash', test: i + 1, n, want };
        }
    }
    return { kind: 'ok' };
}
