#!/usr/bin/env node
// retro 的用時與 token 統計：讀 Claude Code transcript 算出本次 run 的時間去哪、token 花多少。
// 用法：node retro-usage.mjs [session-id] [--since <ISO 時間>] [--project <專案目錄>]
//   session-id 省略時，取 --project（預設 cwd）對應 transcript 目錄裡最近修改的一份
//   --since 只統計該時間之後的訊息（傳 pipeline 起跑時間，排除 run 之前的討論）
//     省略時，取 transcript 裡最後一次呼叫 srun:feat 或 srun:fix 的時間；找不到才從頭算
// 輸出：單行 JSON，直接併進 retro 條目的 usage 欄。純確定性計算，不靠模型記憶。
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

const args = process.argv.slice(2)
let sessionId = null; let since = null; let project = process.cwd()
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--since') since = new Date(args[++i])
  else if (args[i] === '--project') project = args[++i]
  else sessionId = args[i]
}

const projectsRoot = join(homedir(), '.claude', 'projects')
// Claude Code 把專案路徑裡每個非英數字元（含底線、中文）各換成一個連字號當 transcript 目錄名
const encoded = project.replace(/[^A-Za-z0-9]/g, '-')
let transcript = null
if (sessionId) {
  for (const dir of readdirSync(projectsRoot)) {
    const p = join(projectsRoot, dir, `${sessionId}.jsonl`)
    if (existsSync(p)) { transcript = p; break }
  }
} else {
  const dir = join(projectsRoot, encoded)
  if (existsSync(dir)) {
    const files = readdirSync(dir).filter(f => f.endsWith('.jsonl'))
      .map(f => ({ f, m: statSync(join(dir, f)).mtimeMs })).sort((a, b) => b.m - a.m)
    if (files.length) { transcript = join(dir, files[0].f); sessionId = files[0].f.slice(0, -6) }
  }
}
if (!transcript) { console.error(`找不到 transcript（session=${sessionId ?? '自動'}，project=${encoded}）`); process.exit(1) }

const readJsonl = p => readFileSync(p, 'utf8').split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l)] } catch { return [] } })
const ts = o => o.timestamp ? new Date(o.timestamp) : null
const inWindow = o => { const t = ts(o); return t && (!since || t >= since) }
const sumUsage = (acc, u) => {
  acc.inTok += u.input_tokens || 0
  acc.cacheWriteTok += u.cache_creation_input_tokens || 0; acc.cacheReadTok += u.cache_read_input_tokens || 0
  return acc
}
// output_tokens 不記：transcript 存的是回應剛開始時的數字，不是最終值
const emptyUsage = () => ({ inTok: 0, cacheWriteTok: 0, cacheReadTok: 0 })
// 一次模型回應含多個 content block 時，transcript 拆成多行、每行附同一份 usage；同一個 message id 只算一次
const usageOnce = () => { const seen = new Set(); return m => { if (!m.usage) return false; if (m.id) { if (seen.has(m.id)) return false; seen.add(m.id) } return true } }
const toolCalls = lines => lines.reduce((n, o) => n + (o.type === 'assistant' && Array.isArray(o.message?.content) ? o.message.content.filter(c => c.type === 'tool_use').length : 0), 0)
const skillsUsed = lines => [...new Set(lines.flatMap(o => o.type === 'assistant' && Array.isArray(o.message?.content) ? o.message.content.filter(c => c.type === 'tool_use' && c.name === 'Skill').map(c => c.input?.skill).filter(Boolean) : []))]
const min = (a, b) => a && b ? +((b - a) / 60000).toFixed(1) : null
// subagent 紀錄裡不是工具結果的 user 行：派發 prompt，或主對話後來再送進來的訊息
const isMessage = o => { if (o.type !== 'user') return false; const c = (o.message || {}).content; return typeof c === 'string' || (Array.isArray(c) && !c.some(p => p.type === 'tool_result')) }

const all = readJsonl(transcript)
if (!since) {
  const startsRun = o => {
    const c = (o.message || {}).content
    if (o.type === 'user') return /<command-name>\/srun:(feat|fix)<\/command-name>/.test(typeof c === 'string' ? c : Array.isArray(c) ? c.map(p => p.text || '').join('') : '')
    return o.type === 'assistant' && Array.isArray(c) && c.some(p => p.type === 'tool_use' && p.name === 'Skill' && /^srun:(feat|fix)$/.test(p.input?.skill || ''))
  }
  const start = all.filter(o => ts(o) && startsRun(o)).pop()
  if (start) since = ts(start)
}
const main = all.filter(inWindow)
const mainUsage = emptyUsage(); const models = {}
let first = null, last = null
const dispatches = []
const humanGaps = []; let lastAssistantTs = null
// 人在選項視窗作答時，transcript 記的是 tool_result 不是人的訊息：從跳出選項到答案回來也算等人
const asked = new Map()
const mainOnce = usageOnce()
const isHuman = o => {
  if (o.type !== 'user' || o.isMeta) return false
  const c = (o.message || {}).content
  if (typeof c === 'string') return !c.startsWith('<task-notification>') && !c.startsWith('<local-command')
  return Array.isArray(c) && !c.some(p => p.type === 'tool_result')
}
for (const o of main) {
  const t = ts(o); if (!t) continue
  first = first || t; last = t
  const msg = o.message || {}
  if (o.type === 'assistant') {
    lastAssistantTs = t
    if (mainOnce(msg)) { sumUsage(mainUsage, msg.usage); models[msg.model] = (models[msg.model] || 0) + 1 }
  }
  if (isHuman(o) && lastAssistantTs) { humanGaps.push([lastAssistantTs, t]); lastAssistantTs = null }
  if (Array.isArray(msg.content)) for (const c of msg.content) {
    if (o.type === 'assistant' && c.type === 'tool_use' && c.name === 'AskUserQuestion') asked.set(c.id, t)
    if (o.type === 'user' && c.type === 'tool_result' && asked.has(c.tool_use_id)) { humanGaps.push([asked.get(c.tool_use_id), t]); asked.delete(c.tool_use_id) }
  }
  const r = o.toolUseResult
  if (r && typeof r === 'object' && r.agentId) dispatches.push({ ts: t, description: r.description || '', model: r.resolvedModel || null, agentId: r.agentId })
}

const role = d => /coder/i.test(d) ? 'coder' : /tester/i.test(d) ? 'tester' : /re-?check|複查/i.test(d) ? 'recheck' : /review/i.test(d) ? 'reviewer' : /verify|驗證|流程/i.test(d) ? 'verify' : /comment|註解/i.test(d) ? 'comment' : 'other'
const kind = d => /修復|retry|re-?check|re-?run|仲裁/i.test(d) ? 'fix' : 'first'
const batch = d => { const m = d.match(/批\s*(\d+)/) || d.match(/第\s*(\d+)\s*批/); return m ? +m[1] : null }

const subDir = join(transcript.slice(0, -6), 'subagents')
const seen = new Set()
const out = []
const intervals = []
for (const d of dispatches) {
  const p = join(subDir, `agent-${d.agentId}.jsonl`); seen.add(d.agentId)
  const row = { role: role(d.description), batch: batch(d.description), kind: kind(d.description), model: d.model, min: null, toolCalls: null, skills: [], ...emptyUsage(), description: d.description }
  if (existsSync(p)) {
    const lines = readJsonl(p); const u = emptyUsage(); const mc = {}; let a = null, b = null; const once = usageOnce()
    // 用時只算 agent 真的在跑的區段：第一行的 attachment 時間是 session 開始不是 agent 開始；
    // agent 交回後被主對話叫回來續做，中間閒置的空檔不算
    let active = 0, seg = null
    for (const o of lines) {
      const t = ts(o); if (!t || o.type === 'attachment') continue
      if (isMessage(o)) { if (seg) active += b - seg; seg = t }
      a = a || t; seg = seg || t; b = t
      const m = o.message || {}; if (once(m)) { sumUsage(u, m.usage); mc[m.model] = (mc[m.model] || 0) + 1 }
    }
    if (seg) active += b - seg
    Object.assign(row, u, { min: a ? +(active / 60000).toFixed(1) : null, toolCalls: toolCalls(lines), skills: skillsUsed(lines), model: Object.entries(mc).sort((x, y) => y[1] - x[1])[0]?.[0] || d.model })
    if (a && b) intervals.push([a, b])
  }
  out.push(row)
}
if (existsSync(subDir)) for (const f of readdirSync(subDir)) {
  const id = f.replace(/^agent-|\.jsonl$/g, ''); if (seen.has(id) || !f.endsWith('.jsonl')) continue
  const lines = readJsonl(join(subDir, f)).filter(o => o.type !== 'attachment' && inWindow(o)); if (!lines.length) continue
  const u = emptyUsage(); const mc = {}; let a = null, b = null; const once = usageOnce()
  for (const o of lines) { const t = ts(o); if (!t) continue; a = a || t; b = t; const m = o.message || {}; if (once(m)) { sumUsage(u, m.usage); mc[m.model] = (mc[m.model] || 0) + 1 } }
  out.push({ role: 'other', batch: null, kind: 'first', model: Object.entries(mc).sort((x, y) => y[1] - x[1])[0]?.[0] || null, min: min(a, b), toolCalls: toolCalls(lines), skills: skillsUsed(lines), ...u, description: '（未對應到派發紀錄）' })
}

// 等人時間：助理最後一筆到人下一則訊息的空檔，扣掉同時有 subagent 在跑的部分
let waitingMs = 0
for (const [g0, g1] of humanGaps) {
  let covered = 0
  for (const [a, b] of intervals) { const lo = Math.max(a, g0), hi = Math.min(b, g1); if (hi > lo) covered += hi - lo }
  waitingMs += Math.max(0, (g1 - g0) - covered)
}

const byModel = {}
for (const r of out) { const m = r.model || 'unknown'; byModel[m] = byModel[m] || { dispatches: 0, min: 0, inTok: 0, cacheWriteTok: 0, cacheReadTok: 0 }; const b = byModel[m]; b.dispatches++; b.min = +(b.min + (r.min || 0)).toFixed(1); b.inTok += r.inTok; b.cacheWriteTok += r.cacheWriteTok; b.cacheReadTok += r.cacheReadTok }

console.log(JSON.stringify({
  session: sessionId, since: since ? since.toISOString() : null,
  wallClockMin: min(first, last), dispatchMin: +out.reduce((s, r) => s + (r.min || 0), 0).toFixed(1), waitingHumanMin: +(waitingMs / 60000).toFixed(1),
  mainThread: { model: Object.entries(models).sort((x, y) => y[1] - x[1])[0]?.[0] || null, ...mainUsage },
  byModel, dispatches: out,
}))
