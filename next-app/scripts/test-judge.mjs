// Runs real programs through the free judge. On this computer's g++ by default, on the real service with --live.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runOnCompilerExplorer as judge } from '../lib/judge/compiler-explorer.ts';

const lines = (s) => s.split('\n').map((text) => ({ text }));
if (!process.argv.includes('--live')) globalThis.fetch = async (_url, { body }) => {
    const { source, options } = JSON.parse(body), dir = mkdtempSync(join(tmpdir(), 'judge-'));
    writeFileSync(join(dir, 'a.cpp'), source);
    const built = spawnSync('g++', [...options.userArguments.split(' '), 'a.cpp', '-o', 'a'], { cwd: dir, encoding: 'utf8' });
    if (built.status) return Response.json({ code: -1, didExecute: false, buildResult: { code: 1, stderr: lines(built.stderr) } });
    const stdout = execFileSync(join(dir, 'a'), { input: options.executeParameters.stdin, encoding: 'utf8', maxBuffer: 1e8 });
    return Response.json({ code: 0, didExecute: true, buildResult: { code: 0 }, stdout: lines(stdout) });
};

const inc = '#include <bits/stdc++.h>\nusing namespace std;\n';
const two = [{ input: '21', output: '42\n' }, { input: '5', output: '10' }];
const cases = [
    ['Accepted', inc.split('\n')[0] + '\n#define int long long\nusing namespace std;\nint y,child,status,all,run_;\nsigned main(){int a;cin>>a;cout<<a*2<<endl;}', Array.from({ length: 20 }, (_, i) => ({ input: String(i), output: String(i * 2) }))],
    ['Accepted', inc + 'int deep(int n){volatile char a[100];a[0]=n;return n?deep(n-1)+a[0]*0+1:0;}\nint main(){string s;getline(cin,s);int n;cin>>n;cout<<s<<"\\n\\n"<<deep(n);}', [{ input: 'سلام é\n300000', output: 'سلام é\n300000' }, { input: '\n7', output: '7' }]],
    ['Wrong Answer', inc + 'int main(){int a;cin>>a;cout<<42;}', two],
    ['Compilation Error', inc + 'int main(){\n  cout << x;\n}', two],
    ['Runtime Error', inc + 'int main(){vector<int> v;cout<<v.at(3);}', two],
    ['Runtime Error', inc + 'int main(){vector<char> v(2000000000,1);cout<<v[7];}', two],
    ['Time Limit Exceeded', inc + 'int main(){int a;cin>>a;volatile long long i=0;while(a==5)i++;cout<<a*2;}', two],
];
for (const [want, code, tests] of cases) {
    const started = Date.now(), got = await judge(code, tests, 1000, 256);
    assert.equal(got.verdict, want, JSON.stringify(got).slice(0, 600));
    assert.equal(got.results.length, tests.length);
    if (want === 'Wrong Answer' || want === 'Time Limit Exceeded') assert.equal(got.testsPassed, 1, 'the other test still counts');
    if (want === 'Compilation Error') assert.match(got.results[0].compileError, /:4:\d+: error: .x. was not declared/, 'the line number must be the member\'s own');
    console.log(want, `${Date.now() - started}ms`, got.time, got.memory, got.results[0].runtimeError ?? '');
}
