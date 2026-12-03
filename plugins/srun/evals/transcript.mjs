// fix 與 feat 考試共用的部分：讀執行紀錄、認出測試指令與改檔動作、產生檢查結果。
// 各 skill 的 checks.mjs 從這裡拿工具，自己只寫那個 skill 的規定。
//
// 每條檢查只回三種結果：
//   pass     有照做，evidence 寫看到什麼
//   fail     沒照做，evidence 寫缺了什麼
//   unknown  紀錄不夠判斷（例如測試指令的輸出被 grep 濾到看不出成敗），不算過也不算沒過
import { existsSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

export const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/
export const TEST_COMMAND = /\bnode\s+--test\b|\b(npm|pnpm|yarn|bun)\s+(run\s+)?test\b|\b(vitest|jest)\b|\bdotnet\s+test\b/
export const FAIL_MARK = /not ok|✖|AssertionError|^\s*(actual|expected):|[ℹ#] fail [1-9]|\bFAIL\b|\d+ (failed|failing)/m
export const PASS_MARK = /[ℹ#] pass [1-9]|[ℹ#] fail 0\b|✔|\d+ passed/

const textOf = (content) => {
  if (typeof content === 'string')
    return content
  if (Array.isArray(content))
    return content.map(c => (typeof c === 'string' ? c : c.text ?? '')).join('\n')
  return ''
}

const CODE_PATH = /[\w./-]+\.[cm]?[jt]sx?\b/g
export const segmentsOf = command => String(command ?? '').split(/\n|;|&&|\|\|/)

// 這段測試輸出裡有沒有出現過失敗：有（true）、只看到通過（false）、看不出來（null）
export function everFailed(step) {
  if (FAIL_MARK.test(step.result))
    return true
  if (PASS_MARK.test(step.result))
    return false
  return null
}

// 這段測試輸出「最後」是失敗還是通過。一條指令可能連跑好幾次測試
// （反向驗證：改壞、跑、改回、再跑），要看的是最後一次的失敗數。
export function endedFailed(step) {
  const counts = [...step.result.matchAll(/[ℹ#] fail (\d+)/g)]
  if (counts.length)
    return Number(counts.at(-1)[1]) > 0
  return everFailed(step)
}

// 一條 Bash 指令改了哪些程式檔。agent 不一定用 Edit，也會用 sed、重新導向或一小段腳本改檔。
// 只認得這三種寫法，認不出來的當作沒改。
export function bashWrites(command) {
  const cmd = String(command ?? '')
  const paths = new Set()
  // 前面是 = 的 > 是箭頭函式（r=>r.ts），不是重新導向
  for (const m of cmd.matchAll(/(?<![=0-9&])>>?\s*["']?([\w./-]+\.[cm]?[jt]sx?)\b/g))
    paths.add(m[1])
  for (const seg of segmentsOf(cmd)) {
    if (/\bsed\s+-i|\bperl\s+-\w*i/.test(seg))
      (seg.match(CODE_PATH) ?? []).forEach(p => paths.add(p))
  }
  if (/\.write\(|writeFileSync|write_text/.test(cmd))
    (cmd.match(CODE_PATH) ?? []).forEach(p => paths.add(p))
  return [...paths]
}

export function load(runDir) {
  const steps = []
  const byToolUseId = new Map()
  let finalText = ''
  let mainModel = ''
  let mainTools = []
  const path = join(runDir, 'main.jsonl')
  const lines = existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean) : []
  for (const line of lines) {
    let e
    try {
      e = JSON.parse(line)
    }
    catch {
      continue
    }
    if (e.type === 'system' && e.subtype === 'init') {
      mainModel = e.model
      mainTools = e.tools ?? []
    }
    if (e.type === 'result')
      finalText = e.result ?? ''
    if (e.type !== 'assistant' && e.type !== 'user')
      continue
    const parent = e.parent_tool_use_id ?? null
    const content = Array.isArray(e.message?.content) ? e.message.content : []
    for (const c of content) {
      if (e.type === 'assistant' && c.type === 'text') {
        steps.push({ kind: 'text', parent, text: c.text })
      }
      else if (e.type === 'assistant' && c.type === 'tool_use') {
        const step = { kind: 'tool', parent, id: c.id, name: c.name, input: c.input ?? {}, result: '', isError: false }
        steps.push(step)
        byToolUseId.set(c.id, step)
      }
      else if (e.type === 'user' && c.type === 'tool_result') {
        const step = byToolUseId.get(c.tool_use_id)
        if (step) {
          step.result = textOf(c.content)
          step.isError = Boolean(c.is_error)
        }
      }
    }
  }
  steps.forEach((s, i) => (s.index = i))
  const main = steps.filter(s => !s.parent)
  const agents = main.filter(s => s.kind === 'tool' && (s.name === 'Agent' || s.name === 'Task'))
    .map((a) => {
      const own = steps.filter(s => s.parent === a.id)
      // 回報有兩種送法：agent 自己呼叫 SubagentHandback，或 Agent 的回傳值
      const handback = own.filter(s => s.kind === 'tool' && s.name === 'SubagentHandback').at(-1)?.input.message
      return { ...a, steps: own, report: handback ?? a.result }
    })
  const read = name => (existsSync(join(runDir, name)) ? JSON.parse(readFileSync(join(runDir, name), 'utf8')) : {})
  return { steps, main, agents, finalText: finalText || main.filter(s => s.kind === 'text').at(-1)?.text || '', mainModel, mainTools, state: read('state.json'), meta: read('meta.json') }
}

export const pass = evidence => ({ verdict: 'pass', evidence })
export const fail = evidence => ({ verdict: 'fail', evidence })
export const unknown = evidence => ({ verdict: 'unknown', evidence })
export const short = (s, n = 120) => String(s).replace(/\s+/g, ' ').slice(0, n)

// 一個派出去的 agent 在自己那段紀錄裡改了哪些檔、跑了哪些測試
export function agentView(agent, ctx) {
  const work = basename(ctx.meta.work ?? '')
  const tools = agent.steps.filter(s => s.kind === 'tool')
  // 每一步改了哪些檔：Edit／Write 看 file_path，Bash 看指令裡認得出來的改檔寫法
  const edits = []
  for (const s of tools) {
    if (s.isError)
      continue
    let paths = []
    if (['Edit', 'Write', 'MultiEdit'].includes(s.name) && String(s.input.file_path ?? '').includes(work))
      paths = [s.input.file_path]
    else if (s.name === 'Bash')
      paths = bashWrites(s.input.command)
    paths = paths.filter(p => !p.includes('.claude/') && !/\.md$/.test(p))
    if (paths.length)
      edits.push({ index: s.index, via: s.name, tests: paths.filter(p => TEST_FILE.test(p)), sources: paths.filter(p => !TEST_FILE.test(p)) })
  }
  const testEdits = edits.filter(e => e.tests.length)
  const sourceEdits = edits.filter(e => e.sources.length)
  const testRuns = tools.filter(s => s.name === 'Bash' && TEST_COMMAND.test(s.input.command ?? ''))
  return { tools, edits, testEdits, sourceEdits, testRuns, report: agent.report }
}

// 主對話自己改了程式檔（Edit／Write 改 .js 這類檔，或 Bash 指令裡認得出來的改檔寫法）
export const isCodeEdit = s => s.kind === 'tool' && !s.isError && (
  (['Edit', 'Write', 'MultiEdit'].includes(s.name) && /\.[cm]?[jt]sx?$/.test(s.input.file_path ?? ''))
  || (s.name === 'Bash' && bashWrites(s.input.command).some(p => !/^[/~]/.test(p) && !p.includes('.claude'))))

export const isReviewer = a => /opus-reviewer/.test(a.input.subagent_type ?? '')

// 新增檢查：在該 skill 的 CHECKS 加一筆，`rule` 寫它對應 SKILL.md 的哪一段，再把 id 加進 cases.json 那一題。
export function gradeWith(CHECKS, runDir, caseDef) {
  const ctx = load(runDir)
  return caseDef.checks.map((id) => {
    const check = CHECKS[id]
    if (!check)
      return { id, title: '（checks.mjs 沒有這條）', rule: '', ...unknown('檢查還沒實作') }
    if (!ctx.steps.length)
      return { id, title: check.title, rule: check.rule, ...unknown('沒有執行紀錄：這次沒跑起來') }
    try {
      return { id, title: check.title, rule: check.rule, ...check.run(ctx, caseDef) }
    }
    catch (e) {
      return { id, title: check.title, rule: check.rule, ...unknown(`檢查本身出錯：${e.message}`) }
    }
  })
}
