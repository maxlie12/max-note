// Run: node --test scripts/duo-research.test.mjs
// Drives the autonomous research loop with scripted fake agents, a temp git repo and a fake clock: no CLI is called.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const TMP = await fs.mkdtemp(path.join(os.tmpdir(), 'duo-research-test-'))
process.env.DUO_STATE_DIR = path.join(TMP, 'state'); process.env.DUO_CONTEXT_DIR = path.join(TMP, 'ctx')
const R = await import('../duo-research.mjs')
const S = await import('../duo-server.mjs')
test.after(() => fs.rm(TMP, { recursive: true, force: true }))

let n = 0
async function setup({ script, tests = () => ({ ok: true, summary: 'fake: pass', results: [] }), clock, budgets, rounds = 6, hours = 8, first = 'codex', source = 'bundle', extra = {} } = {}) {
  const base = path.join(TMP, 'case' + ++n), repo = path.join(base, 'wt'), root = path.join(base, 'root')
  await fs.mkdir(repo, { recursive: true }); await fs.mkdir(path.join(root, source, 'sub'), { recursive: true })
  await fs.writeFile(path.join(root, source, 'START-HERE.md'), 'atlas'); await fs.writeFile(path.join(root, source, 'sub', 'a.txt'), 'a')
  await fs.writeFile(path.join(root, source, '.env'), 'SECRET=1'); await fs.writeFile(path.join(root, source, 'client_secret.json'), '{}')
  const g = (...a) => execFileSync('git', a, { cwd: repo })
  g('init', '-q'); g('config', 'user.name', 'duo-test'); g('config', 'user.email', 'duo-test@example.invalid'); g('config', 'commit.gpgsign', 'false')
  await fs.writeFile(path.join(repo, 'README.md'), 'base'); g('add', '-A'); g('commit', '-qm', 'base')
  const calls = [], meter = R.createMeter(path.join(base, 'meter'))
  let t = 0
  const research = R.createResearch({
    ask: async (who, prompt, opts) => { calls.push({ who, prompt, opts }); return script(who, calls.length, opts.cwd, prompt) },
    worktree: async () => repo, commitAll: S.commitAll, git: S.git, meter, stateDir: path.join(base, 'runs'), root,
    runTests: async dir => tests(dir), now: clock || (() => (t += 60e3)), sleep: async () => {}, ...extra
  })
  await research.init()
  const cfg = { goal: 'Kiểm tra giả thuyết P15', rounds, hours, first, source, tests: [], budgets }
  return { research, repo, root, calls, meter, cfg, base, g }
}
const ok = (who, i, dir, status = 'CONTINUE') => fs.writeFile(path.join(dir, `note-${i}.md`), who).then(() => ({ text: `Vòng ${i}\n## HANDOFF\nhypothesis: h${i}\ndone: note-${i}.md\nevidence: fake\nnext: việc ${i + 1}\nstatus: ${status}`, usage: { in: 1000, out: 100, cost: 0 } }))
const quota = () => { throw Object.assign(new Error('Claude usage limit reached'), { code: 'quota' }) }
const run = async s => { await s.research.start(s.cfg); await s.research.wait(); return (await s.research.status()).run }
const state = async s => JSON.parse(await fs.readFile(path.join(s.base, 'runs', (await s.research.status()).run.id, 'state.json'), 'utf8'))

test('alternates agents, commits a checkpoint per round, stops at the round limit and writes a morning report', async () => {
  const s = await setup({ script: ok, rounds: 4 })
  const r = await run(s)
  assert.equal(r.reason, 'rounds'); assert.equal(r.round, 4)
  assert.deepEqual(s.calls.map(c => c.who), ['codex', 'claude', 'codex', 'claude'])
  assert.ok(s.calls.every(c => c.opts.edit === true && c.opts.cwd === s.repo && c.opts.timeoutMs <= 20 * 60e3))
  const log = s.g('log', '--format=%s').toString().trim().split('\n')
  assert.equal(log.length, 1 + 1 + 4, 'base + snapshot + one commit per round')
  assert.match(log[0], /r4 Claude/)
  assert.ok(existsSync(path.join(s.repo, 'bundle', 'START-HERE.md')) && existsSync(path.join(s.repo, 'bundle', 'sub', 'a.txt')))
  assert.ok(!existsSync(path.join(s.repo, 'bundle', '.env')) && !existsSync(path.join(s.repo, 'bundle', 'client_secret.json')), 'snapshot leaves secrets out')
  assert.match(s.calls[1].prompt, /BÀN GIAO TỪ VÒNG TRƯỚC:[\s\S]*next: việc 2/)
  assert.match(s.calls[0].prompt, /Không merge, push, deploy, mua hàng[\s\S]*## HANDOFF[\s\S]*status: CONTINUE/)
  const rep = (await s.research.report(r.id)).text
  assert.match(rep, /Báo cáo buổi sáng[\s\S]*Đã dùng hết số vòng[\s\S]*\| ChatGPT \| 2 \| 2,000 \|[\s\S]*\| 4 \| Claude \|/)
  assert.match(rep, /không\*\* merge, push, deploy/)
  assert.equal(r.usage.codex.turns, 2)
})

test('failover: when Claude runs out of quota, ChatGPT stands in; when both are out, the run stops and waits for the user', async () => {
  let codexLeft = 2
  const s = await setup({ script: (who, i, dir) => who === 'claude' ? quota() : (codexLeft-- > 0 ? ok(who, i, dir) : quota()), rounds: 10 })
  const r = await run(s)
  assert.equal(r.reason, 'quota')
  assert.deepEqual(s.calls.map(c => c.who), ['codex', 'claude', 'codex', 'codex'])
  assert.match(s.calls[2].prompt, /Claude đang tạm dừng[\s\S]*làm thay cả phần việc của Claude/)
  const st = await state(s)
  assert.deepEqual(st.rounds.map(x => [x.who, x.standIn]), [['codex', ''], ['codex', 'claude']])
  assert.equal(st.paused.claude, 'quota'); assert.equal(st.paused.codex, 'quota')
  assert.equal(s.calls.length, 4, 'no further CLI calls after both are paused')
})

test('an agent over 85% of its token budget is paused and the other continues', async () => {
  const s = await setup({ script: async (who, i, dir) => ({ ...(await ok(who, i, dir)), usage: { in: who === 'claude' ? 9000 : 10, out: 0 } }), budgets: { codex: 1e6, claude: 10_000 }, rounds: 4 })
  const r = await run(s)
  assert.deepEqual(s.calls.map(c => c.who), ['codex', 'claude', 'codex', 'codex'])
  assert.equal(r.paused.claude, 'budget'); assert.equal(r.paused.codex, '')
})

test('two red test rounds in a row roll the worktree back to the last green checkpoint', async () => {
  const s = await setup({ script: async (who, i, dir) => { if (i >= 2) await fs.writeFile(path.join(dir, 'bad-' + i), 'x'); return ok(who, i, dir) },
    tests: dir => (require => ({ ok: !require.some(f => f.startsWith('bad-')), summary: 'fake', results: [{ id: 'fake', state: 'fail', tail: 'boom' }] }))(Array.from(new Set(execFileSync('git', ['ls-files'], { cwd: dir }).toString().split('\n')))), rounds: 3 })
  const r = await run(s)
  const st = await state(s)
  assert.ok(st.events.some(e => /quay về checkpoint xanh|đưa worktree về checkpoint xanh/.test(e.text)))
  assert.ok(!existsSync(path.join(s.repo, 'bad-2')) && !existsSync(path.join(s.repo, 'bad-3')), 'red rounds rolled back')
  assert.ok(existsSync(path.join(s.repo, 'note-1.md')), 'green work kept')
  assert.equal(st.lastCheckpoint, st.lastGreen)
  assert.match(s.calls[2].prompt, /KIỂM THỬ TỰ ĐỘNG SAU VÒNG TRƯỚC: fake\n\[fake\]\nboom/, 'failing test output is handed to the next agent')
  assert.equal(r.reason, 'rounds')
})

test('respects the time limit with a fake clock', async () => {
  let t = 0 // each agent turn takes 20 minutes of fake time
  const s = await setup({ script: (who, i, dir) => { t += 20 * 60e3; return ok(who, i, dir) }, clock: () => t, hours: 1, rounds: 30 })
  const r = await run(s)
  assert.equal(r.reason, 'timeout'); assert.equal(r.round, 3)
  assert.ok(r.activeMs <= 3600e3, 'never starts a turn it cannot finish inside the limit')
  assert.ok(s.calls.every(c => c.opts.timeoutMs <= 3600e3))
})

test('finishes early when both agents report DONE, and stops on BLOCKED', async () => {
  const d = await setup({ script: (who, i, dir) => ok(who, i, dir, i >= 2 ? 'DONE' : 'CONTINUE'), rounds: 10 })
  assert.equal((await run(d)).reason, 'done'); assert.equal(d.calls.length, 3)
  const b = await setup({ script: (who, i, dir) => ok(who, i, dir, 'BLOCKED'), rounds: 10 })
  assert.equal((await run(b)).reason, 'blocked'); assert.equal(b.calls.length, 1)
})

test('a transient CLI error is retried once; three failed rounds in a row stop the run', async () => {
  let fails = 1
  const s = await setup({ script: (who, i, dir) => (fails-- > 0 ? Promise.reject(new Error('ECONNRESET')) : ok(who, i, dir)), rounds: 2 })
  const r = await run(s)
  assert.equal(r.reason, 'rounds'); assert.equal(s.calls.length, 3)
  assert.ok((await state(s)).events.some(e => /Thử lại thành công/.test(e.text)))
  const e = await setup({ script: () => Promise.reject(new Error('crash')), rounds: 10 })
  assert.equal((await run(e)).reason, 'errors'); assert.equal(e.calls.length, 6)
})

test('a run interrupted by a server stop is marked interrupted and resumes only on request, from its checkpoint', async () => {
  const s = await setup({ script: ok, rounds: 3 })
  await s.research.start({ ...s.cfg, rounds: 3 }); await s.research.wait()
  const id = (await s.research.status()).run.id, file = path.join(s.base, 'runs', id, 'state.json')
  const st = JSON.parse(await fs.readFile(file, 'utf8'))
  Object.assign(st, { status: 'running', reason: '', round: 1, rounds: st.rounds.slice(0, 1), config: { ...st.config, rounds: 3 } })
  st.lastCheckpoint = s.g('rev-list', '--max-parents=1', '--skip=2', '-1', 'HEAD').toString().trim() // the round-1 commit
  await fs.writeFile(file, JSON.stringify(st)); await fs.writeFile(path.join(s.repo, 'half-done.tmp'), 'partial')
  const again = R.createResearch({ ask: async (who, prompt, o) => { s.calls.push({ who }); return ok(who, 100 + s.calls.length, o.cwd) }, worktree: async () => s.repo, commitAll: S.commitAll, git: S.git,
    meter: s.meter, stateDir: path.join(s.base, 'runs'), root: s.root, runTests: async () => ({ ok: true, summary: 'ok', results: [] }), sleep: async () => {} })
  await again.init()
  assert.equal((await again.status()).run.status, 'interrupted')
  assert.equal((await again.status()).running, false, 'never resumes by itself')
  const before = s.calls.length
  await again.resume(id); await again.wait()
  const r = (await again.status()).run
  assert.equal(r.reason, 'rounds'); assert.equal(r.round, 3); assert.equal(s.calls.length - before, 2)
  assert.ok(!existsSync(path.join(s.repo, 'half-done.tmp')), 'partial round discarded on resume')
  await assert.rejects(again.resume(id), /không tiếp tục được/)
})

test('a quota stop resumes only after the user clears the flag', async () => {
  const s = await setup({ script: (who, i, dir) => quota(), rounds: 4 })
  const r = await run(s)
  assert.equal(r.reason, 'quota')
  await s.meter.quota('claude', 'limit'); await s.meter.quota('codex', 'limit')
  assert.equal(s.meter.blocked('claude'), 'quota')
  await s.meter.clear('codex')
  assert.equal(s.meter.blocked('codex'), '')
})

test('user stop ends the run after the current turn', async () => {
  let s
  s = await setup({ script: async (who, i, dir) => { if (i === 2) s.research.stop(); return ok(who, i, dir) }, rounds: 10 })
  assert.equal((await run(s)).reason, 'stopped'); assert.equal(s.calls.length, 2)
})

test('config limits: ≤8 hours, ≤30 rounds, fixed test presets, source inside the repo', async () => {
  const root = path.join(TMP, 'cfgroot'); await fs.mkdir(path.join(root, 'bundle'), { recursive: true })
  const v = c => R.validateConfig({ goal: 'g', ...c }, root)
  assert.deepEqual(v({}), { goal: 'g', hours: 8, rounds: 30, first: 'codex', ctxSpace: '', source: '', tests: [], budgets: { codex: 1e7, claude: 1e7 }, folder: '', taskId: '' })
  for (const bad of [{ hours: 8.5 }, { hours: 0 }, { rounds: 31 }, { rounds: 2.5 }, { first: 'gemini' }, { tests: ['rm -rf /'] }, { tests: ['atlas-twin', 'atlas-twin'] },
    { source: '../outside' }, { source: '.git' }, { source: 'missing' }, { source: 'C:/Windows' }, { budgets: { codex: 5 } }, { goal: '' }, { ctxSpace: '../x' }])
    assert.throws(() => v(bad), JSON.stringify(bad))
  assert.equal(v({ source: 'bundle', tests: ['atlas-twin'] }).source, 'bundle')
  const s = await setup({ script: ok })
  await s.research.start(s.cfg)
  await assert.rejects(s.research.start(s.cfg), /Đang có một phiên/)
  await s.research.wait()
})

test('the runner has no code path that merges, pushes, deploys or changes permissions', async () => {
  const src = await fs.readFile(new URL('../duo-research.mjs', import.meta.url), 'utf8')
  const code = src.split('\n').filter(l => !/^\s*\/\//.test(l) && !/researchPrompt|QUY TẮC|^- |Không merge|không\*\* merge|REASONS/.test(l)).join('\n')
  for (const word of ["'merge'", "'push'", "'rebase'", 'vercel', 'npm publish', 'settings.json', 'permission-mode', 'dangerously', 'fetch(']) assert.ok(!code.includes(word), word)
  const gitCalls = [...src.matchAll(/git\(\[\s*'([a-z-]+)'/g)].map(m => m[1])
  assert.deepEqual([...new Set(gitCalls)].sort(), ['clean', 'diff', 'reset', 'rev-parse'])
})

test('handoff parsing, quota detection and CLI usage parsing', () => {
  const h = R.parseHandoff('bla\n## HANDOFF\nhypothesis: focus shifts\n- next: chạy lại\n  với stop sau lens\nstatus: done.')
  assert.equal(h.found, true); assert.equal(h.status, 'DONE'); assert.equal(h.next, 'chạy lại\n  với stop sau lens')
  assert.deepEqual(R.parseHandoff('không có khối'), { found: false, hypothesis: '', done: '', evidence: '', next: '', status: 'CONTINUE' })
  for (const t of ['Claude AI usage limit reached|1767000000', 'Error: 429 Too Many Requests', "You've hit your usage limit", 'rate_limit_exceeded', 'insufficient_quota']) assert.ok(R.isQuotaError(t), t)
  for (const t of ['ECONNRESET', 'syntax error', 'timeout after 300s']) assert.equal(R.isQuotaError(t), false, t)
  const c = S.parseClaude(JSON.stringify({ result: ' xin chào ', total_cost_usd: 0.35, usage: { input_tokens: 2, cache_creation_input_tokens: 43160, cache_read_input_tokens: 10, output_tokens: 4 } }))
  assert.deepEqual(c, { text: 'xin chào', usage: { in: 43172, out: 4, cost: 0.35 }, limits: null })
  assert.throws(() => S.parseClaude(JSON.stringify({ is_error: true, result: 'Claude AI usage limit reached' })), e => e.code === 'quota')
  assert.equal(S.parseClaude('plain text').unmetered, true)
  const x = S.parseCodex(['{"type":"thread.started"}', 'noise', '{"type":"item.completed","item":{"type":"agent_message","text":"OK"}}',
    '{"type":"turn.completed","usage":{"input_tokens":16412,"cached_input_tokens":11520,"output_tokens":5,"reasoning_output_tokens":7}}'].join('\n'))
  assert.deepEqual(x, { text: 'OK', usage: { in: 16412, out: 12, cost: 0 } })
  assert.equal(S.parseCodex('', 'final from -o').text, 'final from -o')
  assert.throws(() => S.parseCodex('{"type":"turn.failed","error":{"message":"You exceeded your current quota"}}'), e => e.code === 'quota')
})

test('usage meter: per-day totals, 7-day sums, quota flag and user-reported percentage', async () => {
  let t = Date.parse('2026-12-29T10:00:00Z')
  const m = R.createMeter(path.join(TMP, 'meter-unit'), () => t)
  await m.record('claude', { in: 100, out: 10, cost: 0.5 }); await m.record('claude', { in: 50, out: 5 })
  t += 864e5; await m.record('claude', { in: 1, out: 1 })
  const snap = m.snapshot()
  assert.deepEqual(snap.today.claude, { turns: 1, in: 1, out: 1, cost: 0 })
  assert.deepEqual(snap.week.claude, { turns: 3, in: 151, out: 16, cost: 0.5 })
  await m.report('codex', 84); assert.equal(m.blocked('codex'), '')
  await m.report('codex', 85); assert.equal(m.blocked('codex'), 'reported')
  await m.quota('claude', 'usage limit'); assert.equal(m.blocked('claude'), 'quota')
  const reloaded = R.createMeter(path.join(TMP, 'meter-unit'), () => t); await reloaded.load()
  assert.equal(reloaded.blocked('claude'), 'quota', 'quota flag survives a server restart')
  await reloaded.clear('claude'); await reloaded.report('codex', null)
  assert.equal(reloaded.blocked('claude'), ''); assert.equal(reloaded.blocked('codex'), '')
})

test('real plan limits: Claude stream-json, Codex session log, meter blocks only until reset', async () => {
  const rl = { type: 'rate_limit_event', rate_limit_info: { status: 'allowed', unifiedWindows: { five_hour: { utilization: 0.19, resetsAt: 1798567200, status: 'allowed' }, seven_day: { utilization: 0.05, resetsAt: 1799139600 } } } }
  const c = S.parseClaude([JSON.stringify({ type: 'system' }), JSON.stringify(rl), JSON.stringify({ type: 'result', result: 'OK', usage: { input_tokens: 1, output_tokens: 1 } })].join('\n'))
  assert.equal(c.text, 'OK'); assert.deepEqual(c.limits.windows.five_hour, { pct: 19, resetsAt: 1798567200000, status: 'allowed' }); assert.equal(c.limits.windows.seven_day.pct, 5)
  assert.equal(R.claudeLimits({ status: 'allowed' }), null)

  const home = path.join(TMP, 'codex-home'), day = path.join(home, 'sessions', '2026', '12', '29'); await fs.mkdir(day, { recursive: true })
  const ev = p => JSON.stringify({ timestamp: '2026-12-29T10:00:00Z', type: 'event_msg', payload: { type: 'token_count', rate_limits: { primary: { used_percent: p, window_minutes: 300, resets_at: 1798569936 }, secondary: { used_percent: 29, window_minutes: 10080, resets_at: 1799105939 }, plan_type: 'plus' } } })
  await fs.writeFile(path.join(day, 'rollout-a.jsonl'), [ev(3), '{"type":"response_item","payload":{"content":"secret talk"}}', ev(91), ''].join('\n'))
  const x = await R.readCodexLimits(home)
  assert.deepEqual(x, { windows: { five_hour: { pct: 91, resetsAt: 1798569936000 }, seven_day: { pct: 29, resetsAt: 1799105939000 } }, plan: 'plus', at: Date.parse('2026-12-29T10:00:00Z') })
  assert.equal(await R.readCodexLimits(path.join(TMP, 'no-codex')), null)

  let t = 1798560000000
  const m = R.createMeter(path.join(TMP, 'meter-limits'), () => t)
  await m.limits('codex', x, 'log'); assert.equal(m.blocked('codex'), 'limit', '91% ≥ 85% blocks')
  await m.limits('codex', { ...x, at: x.at - 1, windows: { five_hour: { pct: 1, resetsAt: 0 } } }, 'old'); assert.equal(m.blocked('codex'), 'limit', 'older reading ignored')
  t = 1798569936001; assert.equal(m.blocked('codex'), '', 'window reset lifts the block without user action')
  await m.limits('claude', c.limits, 'turn'); assert.equal(m.blocked('claude'), ''); assert.equal(m.snapshot().limits.claude.source, 'turn')
})

test('round notes go to the linked Duo folder, the machine is kept awake only while running, status exposes the task link', async () => {
  const notes = [], awake = []
  const s = await setup({ script: (who, i, dir) => ok(who, i, dir, i === 2 ? 'BLOCKED' : 'CONTINUE'), rounds: 5,
    extra: { note: async (folder, text) => { notes.push({ folder, text }); if (notes.length === 1) throw Error('disk full') }, awake: on => awake.push(on) } })
  s.cfg.folder = 'f-1'; s.cfg.taskId = 'task-9'
  const r = await run(s)
  assert.equal(r.reason, 'blocked', 'a failing note does not stop the run')
  assert.deepEqual(awake, [true, false])
  assert.equal(r.taskId, 'task-9'); assert.equal(r.folder, 'f-1'); assert.equal(r.working, '')
  assert.ok(notes.every(n => n.folder === 'f-1'))
  assert.match(notes[1].text, /Vòng 2\/5 · Claude: BLOCKED[\s\S]*Bước tiếp: việc 3/)
  assert.match(notes.at(-1).text, /kết thúc: Agent báo BLOCKED/)
  assert.throws(() => R.validateConfig({ ...s.cfg, folder: '../x' }, s.root), /bad request/)
  const quiet = await setup({ script: ok, rounds: 1 }); await run(quiet) // no folder linked: no note, no crash
})

test('checkpoints still track the research bundle when .gitignore lists it', async () => {
  const s = await setup({ rounds: 2, script: (who, i, dir) => fs.writeFile(path.join(dir, 'bundle', `found-${i}.md`), who).then(() => ok(who, i, dir)) })
  await fs.writeFile(path.join(s.repo, '.gitignore'), 'bundle/\n'); s.g('add', '-A'); s.g('commit', '-qm', 'ignore bundle')
  await run(s)
  const tracked = s.g('ls-files', 'bundle').toString()
  assert.match(tracked, /bundle\/START-HERE\.md/); assert.match(tracked, /bundle\/found-2\.md/)
})
