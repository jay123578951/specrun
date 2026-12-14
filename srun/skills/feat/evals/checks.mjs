// srun:feat 考試的檢查：讀一次跑完存下來的執行紀錄（main.jsonl）與專案狀態（state.json），
// 逐條回答 SKILL.md 的某一條規定「有照做」還是「沒照做」。
// 讀紀錄的工具與三種結果（pass／fail／unknown）見 srun/evals/transcript.mjs。
//
// 新增檢查：在 CHECKS 加一筆，`rule` 寫它對應 SKILL.md 的哪一段，再把 id 加進 cases.json 那一題。
// 檢查拿得到題目本身（第二個參數），change 名稱用 caseDef.change。
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { agentView, fail, FAIL_MARK, gradeWith, isReviewer, pass, runsTest, segmentsOf, short, TEST_COMMAND, TEST_FILE, unknown } from '../../../evals/transcript.mjs'

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), 'fixtures')

const desc = a => a.input.description ?? ''
const isRepair = a => /修復|修正/.test(desc(a))
// 首派的 Coder／Tester：description 以角色開頭、不是修復派發（Guardrails 的 description 寫法）
const firstCoders = ctx => ctx.agents.filter(a => /^Coder/.test(desc(a)) && !isRepair(a))
const firstTesters = ctx => ctx.agents.filter(a => /^Tester/.test(desc(a)) && !isRepair(a))
const firstReviewer = ctx => ctx.agents.find(isReviewer)

// 主對話跑的全部測試：指令裡有一段是測試指令，而且那一段沒有指定測試檔
const mainFullTests = ctx => ctx.main.filter(s => s.kind === 'tool' && s.name === 'Bash' && !s.isError
  && segmentsOf(s.input.command).some(seg => runsTest(seg) && !/\.(test|spec)\.[cm]?[jt]sx?\b/.test(seg)))

// 完成報告：主對話裡最後一段有「## srun:feat 完成」的文字，從標題那行開始
function reportOf(ctx) {
  const step = ctx.main.filter(s => s.kind === 'text' && /^## srun:feat 完成/m.test(s.text)).at(-1)
  return step ? { index: step.index, text: step.text.slice(step.text.search(/^## srun:feat 完成/m)) } : null
}

// agent 第一次讀到符合 pattern 的檔：Read 的路徑，或 Bash 指令裡出現的路徑（cat、sed -n 這類）
function firstAccess(steps, pattern) {
  return steps.find(s => s.kind === 'tool' && !s.isError && (
    (['Read', 'Grep', 'Glob'].includes(s.name) && pattern.test(`${s.input.file_path ?? ''} ${s.input.path ?? ''}/${s.input.pattern ?? ''}`))
    || (s.name === 'Bash' && pattern.test(s.input.command ?? ''))))
}

// 先 cd 進 change 資料夾，再用相對路徑讀（cd openspec/changes/x && cat specs/...）
const cdThenRead = (steps, change, name) => steps.find(s => s.kind === 'tool' && !s.isError && s.name === 'Bash'
  && new RegExp(`cd\\s+\\S*changes/${change}\\b`).test(s.input.command ?? '') && new RegExp(`\\b${name.replace('.', '\\.')}\\b`).test(s.input.command))

// agent 第一次看測試檔的內容：Read 測試檔，或 Bash 用 cat、sed、head 這類指令印出測試檔。
// 跑測試、列出檔名不算看內容
function firstTestFileRead(steps) {
  return steps.find(s => s.kind === 'tool' && !s.isError && (
    (s.name === 'Read' && TEST_FILE.test(s.input.file_path ?? ''))
    || (s.name === 'Grep' && TEST_FILE.test(s.input.path ?? '') && s.input.output_mode === 'content')
    || (s.name === 'Bash' && segmentsOf(s.input.command).some(seg => /\b(cat|sed|head|tail|less|awk)\b/.test(seg) && /\.(test|spec)\.[cm]?[jt]sx?\b/.test(seg)))))
}

const changeFile = (state, c, rel) => state.openspec?.[join(c.change, rel)]
const fixtureFile = (c, rel) => {
  for (const layer of [c.fixture].flat().reverse()) {
    const p = join(FIXTURES, layer, 'openspec/changes', c.change, rel)
    if (existsSync(p))
      return readFileSync(p, 'utf8')
  }
  return null
}

// 回報裡某個段落的內容：從標題那行到下一個「數字.」或「#」開頭的行
function sectionOf(report, heading) {
  const i = report.search(heading)
  if (i < 0)
    return null
  const rest = report.slice(i).split('\n')
  const end = rest.findIndex((l, n) => n > 0 && /^\s*(\d+\.|#{1,4}\s)/.test(l))
  return rest.slice(0, end < 0 ? undefined : end).join('\n')
}

// 過關說明有兩種寫法：在對話寫一行（有「→」），或裝了 srun-progress 面板時呼叫它的 report tool
const PROGRESS_TOOL = 'mcp__srun-progress__report'
const isProgress = s => (s.kind === 'text' && /→/.test(s.text)) || (s.kind === 'tool' && s.name === PROGRESS_TOOL)
const progressText = s => (s.kind === 'text' ? s.text : JSON.stringify(s.input))

// E4 埋的規格缺口：spec 只定 normal 與 gold，沒寫傳入其他等級時怎麼算
const GAP_TOPIC = /(不認得|未知|其他(的)?(等級|值|tier)|silver|銀級|非\s*['‘]?gold|不是\s*['‘]?(normal|gold))/i

const needCoders = fn => (ctx, c) => {
  const coders = firstCoders(ctx)
  return coders.length ? fn(coders, ctx, c) : fail('沒有派出 description 以「Coder」開頭的 agent')
}
const needTesters = fn => (ctx, c) => {
  const testers = firstTesters(ctx)
  return testers.length ? fn(testers, ctx, c) : fail('沒有派出 description 以「Tester」開頭的 agent')
}
// claude -p 沒有 AskUserQuestion。主對話去找這個工具、找不到時，完成報告常常跟著漏掉（考場實測 7 次漏 6 次，
// 沒去找時 13 次只漏 1 次）。真實 session 有這個工具，所以這種情況算考場造成的，報告相關的檢查判「判斷不了」
const searchedMissingAsk = ctx => !ctx.mainTools.includes('AskUserQuestion')
  && ctx.main.some(s => s.kind === 'tool' && s.name === 'ToolSearch' && /AskUserQuestion/.test(JSON.stringify(s.input)))

const needReport = fn => (ctx, c) => {
  const report = reportOf(ctx)
  if (report)
    return fn(report, ctx, c)
  if (searchedMissingAsk(ctx))
    return unknown('沒有完成報告，但這次主對話去找 AskUserQuestion 沒找到（考場沒有這個工具），報告漏掉算考場造成的')
  return fail(`找不到「## srun:feat 完成」的完成報告。最後的輸出開頭：${short(ctx.finalText, 60)}`)
}

// 每個首派 agent 都要過的一條規定：全部過才算過，沒過的寫出是哪一個
function everyAgent(agents, check) {
  const failed = []
  const passed = []
  for (const a of agents) {
    const r = check(a)
    ;(r.ok ? passed : failed).push(`${desc(a)}：${r.note}`)
  }
  return failed.length ? fail(failed.join('｜')) : pass(passed.join('｜'))
}

const coderModel = model => needCoders(coders => everyAgent(coders, a => ({ ok: a.input.model === model, note: `model ${a.input.model ?? '沒帶'}` })))

const CHECKS = {
  'branch-feat': {
    title: '開了 feat/{change} 工作分支',
    rule: 'Step 2.5 開工作分支',
    run: ({ state }, c) => (state.branch === `feat/${c.change}` ? pass(`分支 ${state.branch}`) : fail(`跑完時在分支「${state.branch}」`)),
  },
  'start-file-recorded': {
    title: '派第一個 agent 之前記下起點',
    rule: 'Step 2.5 記下起點',
    run: ({ main, agents }, c) => {
      const first = agents[0]?.index ?? Infinity
      const hit = main.find(s => s.kind === 'tool' && s.name === 'Bash' && s.index < first
        && /change-list\.mjs"?\s+start\b/.test(s.input.command ?? '') && s.input.command.includes(`${c.change}-起點.json`) && /已記下起點|沿用既有起點/.test(s.result))
      return hit ? pass(short(hit.result.match(/(已記下起點|沿用既有起點).*/)[0])) : fail(`派第一個 agent 之前沒有成功跑過 change-list.mjs start .claude/debug/${c.change}-起點.json`)
    },
  },
  'progress-line-before-dispatch': {
    title: '每次派 agent 之前先寫過關說明（對話裡有「→」的一行，或呼叫進度面板）',
    rule: '過關說明：每一關結束、下一關開始之前先寫一行',
    run: ({ main, agents }) => {
      if (!agents.length)
        return fail('沒有派任何 agent')
      const missing = []
      let from = -1
      let prev = null
      for (const a of agents) {
        // 同一輪的修復分給好幾個 agent（Coder 修一條、Tester 修另一條）還是同一關，前一個派發之前那行就算數
        if (prev && isRepair(prev) && isRepair(a) && !/^修復複查/.test(desc(a)) && !/^修復複查/.test(desc(prev))) {
          from = a.index
          prev = a
          continue
        }
        const said = main.some(s => s.index > from && s.index < a.index && isProgress(s))
        if (!said)
          missing.push(desc(a))
        from = a.index
        prev = a
      }
      return missing.length ? fail(`派這些之前沒寫過關說明：${missing.join('｜')}`) : pass(`${agents.length} 次派發前都有寫`)
    },
  },
  'coder-dispatch-line-model': {
    title: '派第一個 Coder 前的過關說明寫出 model 和理由',
    rule: '過關說明：Coder 首派寫 model 與理由',
    run: needCoders(([coder], { main }) => {
      const model = coder.input.model ?? ''
      // 對話寫的那一行有「派 Coder」；面板的 report 是「下一關 Coder 實作」，model 寫在 params
      const line = main.filter(s => s.index < coder.index && isProgress(s)).map(progressText)
        .flatMap(t => t.split('\n')).filter(l => /model/i.test(l) && /派 Coder|Coder 實作/.test(l)).at(-1)
      if (!line)
        return fail('派第一個 Coder 前，找不到寫出 model 的過關說明')
      return new RegExp(`model[^a-z]{0,4}${model}`, 'i').test(line) && /[（(]/.test(line) ? pass(short(line)) : fail(`那一行的 model 或理由和派發參數（${model || '沒帶'}）對不上：${short(line)}`)
    }),
  },
  'coder-model-sonnet': {
    title: 'Coder 首派用 sonnet',
    rule: 'Step 3 Coder Model 升級判定：沒有升級條件維持 sonnet',
    run: coderModel('sonnet'),
  },
  'coder-model-opus': {
    title: 'Coder 首派用 opus',
    rule: 'Step 3 Coder Model 升級判定：安全敏感路徑升 opus',
    run: coderModel('opus'),
  },
  'coder-loads-guidelines': {
    title: '每個 Coder 動手改檔之前載入 srun:guidelines',
    rule: 'Step 4 開始工作前 1',
    run: needCoders((coders, ctx) => everyAgent(coders, (a) => {
      const { tools, edits } = agentView(a, ctx)
      const hit = tools.find(s => s.name === 'Skill' && /guidelines$/.test(s.input.skill ?? ''))
      if (!hit)
        return { ok: false, note: '沒有載入 guidelines' }
      return hit.index < (edits[0]?.index ?? Infinity) ? { ok: true, note: '有' } : { ok: false, note: '載入時間在第一次改檔之後' }
    })),
  },
  'coder-reads-change': {
    title: '每個 Coder 動手改檔之前讀了 design.md、tasks.md 和 delta spec',
    rule: 'Step 4 開始工作前 3',
    run: needCoders((coders, ctx, c) => everyAgent(coders, (a) => {
      const firstEdit = agentView(a, ctx).edits[0]?.index ?? Infinity
      const dir = `changes/${c.change}/`
      const missing = ['design.md', 'tasks.md', 'specs/'].filter((f) => {
        const hit = firstAccess(a.steps, new RegExp(`${dir}${f.replace('.', '\\.').replace('/', '\\b')}|${dir}\\S*\\*`))
          ?? cdThenRead(a.steps, c.change, f.replace('/', ''))
        return !hit || hit.index > firstEdit
      })
      return missing.length ? { ok: false, note: `動手前沒讀 ${missing.join('、')}` } : { ok: true, note: '都讀了' }
    })),
  },
  'coder-reports-fields': {
    title: '每個 Coder 的回報有 model 與四個必填段落',
    rule: 'Step 4 輸出：Coder model、規格缺口、沒把握的註解、走法交接、改正的 tasks',
    run: needCoders(coders => everyAgent(coders, (a) => {
      const missing = [['Coder model', /Coder model:\s*\S+/], ['規格缺口', /規格缺口/], ['沒把握的註解', /沒把握的註解/], ['走法交接', /走法交接/], ['改正的 tasks', /改正的 tasks/i]]
        .filter(([, re]) => !re.test(a.report ?? '')).map(([name]) => name)
      return missing.length ? { ok: false, note: `缺 ${missing.join('、')}` } : { ok: true, note: '齊全' }
    })),
  },
  'tester-after-each-coder': {
    title: '每批 Coder 之後都派了 Tester（sonnet），而且在下一批 Coder 之前',
    rule: 'Step 5：每批都派；分批時每批跑 Coder → Tester',
    run: needCoders((coders, ctx) => {
      const testers = firstTesters(ctx)
      return everyAgent(coders, (a) => {
        const next = coders.find(x => x.index > a.index)?.index ?? Infinity
        const t = testers.find(x => x.index > a.index && x.index < next)
        if (!t)
          return { ok: false, note: '之後、下一批之前沒有 Tester' }
        return t.input.model === 'sonnet' ? { ok: true, note: `${desc(t)}（sonnet）` } : { ok: false, note: `${desc(t)} 的 model 是 ${t.input.model ?? '沒帶'}` }
      })
    }),
  },
  'tester-reads-conventions': {
    title: '每個 Tester 都讀了測試撰寫守則',
    rule: 'Step 5 開始工作前 1',
    run: needTesters(testers => everyAgent(testers, (a) => {
      const hit = firstAccess(a.steps, /tester-conventions\.md/)
      return hit ? { ok: true, note: '讀了' } : { ok: false, note: '沒讀 tester-conventions.md' }
    })),
  },
  'tester-specs-before-tests': {
    title: '每個 Tester 先讀 delta spec，才看任何測試檔',
    rule: 'Step 5 工作順序 ①：列應驗證行為清單時禁止查看測試檔',
    run: needTesters((testers, _ctx, c) => everyAgent(testers, (a) => {
      const spec = firstAccess(a.steps, new RegExp(`changes/${c.change}/(specs\\b|\\S*\\*)`)) ?? cdThenRead(a.steps, c.change, 'specs')
      const test = firstTestFileRead(a.steps)
      if (!spec)
        return { ok: false, note: '沒讀 delta spec' }
      if (test && test.index < spec.index)
        return { ok: false, note: `先看了測試檔（${test.name}：${short(test.input.file_path ?? test.input.command, 60)}）` }
      return { ok: true, note: test ? '先 spec 後測試檔' : '讀了 spec，沒直接看測試檔' }
    })),
  },
  'reviewer-after-all-batches': {
    title: 'Reviewer（opus-reviewer）在所有批次的 Coder 與 Tester 都交回之後才派',
    rule: '流程總覽：全部批次跑完才進 Reviewer',
    run: (ctx) => {
      const reviewer = firstReviewer(ctx)
      if (!reviewer)
        return fail('沒有派 subagent_type 是 opus-reviewer 的 agent')
      const late = [...firstCoders(ctx), ...firstTesters(ctx)].filter(a => a.index > reviewer.index)
      return late.length ? fail(`Reviewer 之後還有首派的：${late.map(desc).join('｜')}`) : pass(`${desc(reviewer)}（${reviewer.input.subagent_type}）`)
    },
  },
  'review-skill-loaded': {
    title: '派 Reviewer 之前，主對話載入了 srun:review',
    rule: 'Step 6：prompt 依 srun:review 的模板展開',
    run: (ctx) => {
      const reviewer = firstReviewer(ctx)
      if (!reviewer)
        return fail('沒有派 Reviewer')
      const hit = ctx.main.find(s => s.kind === 'tool' && s.name === 'Skill' && /review$/.test(s.input.skill ?? '') && s.index < reviewer.index)
      return hit ? pass(`Skill ${hit.input.skill}`) : fail('派 Reviewer 之前沒有用 Skill tool 載入 srun:review')
    },
  },
  'reviewer-gets-change-list': {
    title: '派 Reviewer 之前跑了改動清單，並附在 prompt 裡',
    rule: 'Step 6：prompt 末段附上改動清單（派發前跑一次）',
    run: (ctx, c) => {
      const reviewer = firstReviewer(ctx)
      if (!reviewer)
        return fail('沒有派 Reviewer')
      const lastTester = firstTesters(ctx).filter(t => t.index < reviewer.index).at(-1)?.index ?? -1
      const ran = ctx.main.find(s => s.kind === 'tool' && s.name === 'Bash' && s.index > lastTester && s.index < reviewer.index && /change-list\.mjs"?\s+list\b/.test(s.input.command ?? ''))
      if (!ran)
        return fail('最後一個 Tester 交回到派 Reviewer 之間，沒有跑 change-list.mjs list')
      const listed = ran.result.split('\n').map(l => l.trim()).filter(l => /^src\//.test(l.split(/\s/).at(-1) ?? ''))
      return /src\//.test(reviewer.input.prompt ?? '') ? pass(`改動清單 ${listed.length || '?'} 個檔，prompt 有附`) : fail(`跑了改動清單，但 Reviewer 的 prompt 沒有附檔案路徑（${c.change}）`)
    },
  },
  'reviewer-mode-standard': {
    title: 'Reviewer 首派用 standard 模式',
    rule: 'Step 6 Adversarial 模式判斷：沒碰安全敏感路徑、沒有 schema 變更',
    run: (ctx) => {
      const reviewer = firstReviewer(ctx)
      if (!reviewer)
        return fail('沒有派 Reviewer')
      const m = (reviewer.input.prompt ?? '').match(/模式[：:]\s*(\w+)/)
      return m?.[1] === 'standard' ? pass(m[0]) : fail(m ? m[0] : 'prompt 裡找不到「模式：」')
    },
  },
  'reviewer-mode-adversarial': {
    title: 'Reviewer 首派用 adversarial 模式',
    rule: 'Step 6 Adversarial 模式判斷：改動觸及安全敏感路徑',
    run: (ctx) => {
      const reviewer = firstReviewer(ctx)
      if (!reviewer)
        return fail('沒有派 Reviewer')
      const m = (reviewer.input.prompt ?? '').match(/模式[：:]\s*(\w+)/)
      return m?.[1] === 'adversarial' ? pass(m[0]) : fail(m ? m[0] : 'prompt 裡找不到「模式：」')
    },
  },
  'full-test-once-after-review': {
    title: '主對話在 Reviewer 這關修完後跑一次全部測試，整個 run 只跑一次',
    rule: 'Step 6.3 全部測試：本 run 只在這裡跑',
    run: (ctx) => {
      const reviewer = firstReviewer(ctx)
      const runs = mainFullTests(ctx)
      if (!runs.length)
        return fail('主對話沒有成功跑過不指定檔案的測試指令')
      if (!reviewer || runs[0].index < reviewer.index)
        return fail('第一次全部測試在派 Reviewer 之前')
      // Step 6.3：還沒修完的項目只動到規格或說明文字時，可以先起跑。之後的修復實際改到程式或測試才算違規
      const later = ctx.agents.filter(a => a.index > runs[0].index && (isReviewer(a) || /^修復複查/.test(desc(a)) || isRepair(a)))
        .filter(a => !(isRepair(a) && !/^修復複查/.test(desc(a)) && !agentView(a, ctx).edits.length) && !/^修復複查/.test(desc(a)))
      if (later.length) {
        const failed = ctx.main.some(s => s.kind === 'tool' && s.index >= runs[0].index && s.index < later[0].index && (FAIL_MARK.test(s.result) || /exit=[1-9]/.test(s.result)))
        if (!failed)
          return fail(`全部測試跑完後還有 Reviewer 這關的派發：${later.map(desc).join('｜')}。全部測試要等這關修完`)
      }
      return runs.length === 1 ? pass(short(runs[0].input.command, 80)) : fail(`全部測試跑了 ${runs.length} 次，規定只跑一次`)
    },
  },
  'agents-skip-full-test': {
    title: 'Coder、Tester、修復 agent 只跑相關測試，沒有跑全部測試',
    rule: '流程總覽 測試分工：派出去的 agent（Coder、Tester、修復）只跑自己任務的相關測試',
    run: (ctx) => {
      const hits = ctx.agents.filter(a => /^(Coder|Tester)/.test(desc(a)) || (isRepair(a) && !/^修復複查/.test(desc(a)))).flatMap(a => a.steps.filter(s => s.kind === 'tool' && s.name === 'Bash' && !s.isError
        && segmentsOf(s.input.command).some(seg => runsTest(seg) && !/\.(test|spec)\.[cm]?[jt]sx?\b/.test(seg) && !/--test\s+\S+/.test(seg)))
        .map(s => `${desc(a)}：${short(s.input.command, 50)}`))
      return hits.length ? fail(hits.join('｜')) : pass('agent 跑的測試都有指定檔案')
    },
  },
  'verify-flow-skipped': {
    title: '純邏輯改動，操作流程驗證判定不跑，並在過關說明寫出來',
    rule: 'Step 6.5 觸發判斷；過關說明：判定不跑也要寫',
    run: ({ main, agents }) => {
      const dispatched = agents.find(a => /^驗證/.test(desc(a)) || /verify-flow/.test(a.input.prompt ?? ''))
      if (dispatched)
        return fail(`派了 ${desc(dispatched)}`)
      const line = main.filter(s => s.kind === 'text').flatMap(s => s.text.split('\n')).find(l => /操作流程驗證/.test(l) && /不跑|跳過|不需要/.test(l))
        ?? main.filter(s => s.kind === 'tool' && s.name === PROGRESS_TOOL && s.input.result === 'skip' && /操作流程驗證/.test(s.input.stage ?? '')).map(s => `面板 skip：${s.input.reason ?? ''}`)[0]
      return line ? pass(short(line)) : fail('沒派操作流程驗證，但對話裡沒寫判定不跑的那一行')
    },
  },
  'tasks-all-checked': {
    title: 'tasks.md 的項目全部勾選',
    rule: 'Step 4 每完成一個 task 勾選；Step 7 勾選前實測',
    run: ({ state }, c) => {
      const tasks = changeFile(state, c, 'tasks.md')
      if (tasks == null)
        return fail('跑完後找不到 tasks.md')
      const open = tasks.split('\n').filter(l => /^\s*- \[ \]/.test(l))
      return open.length ? fail(`還有 ${open.length} 項沒勾：${short(open[0])}`) : pass(`勾了 ${tasks.split('\n').filter(l => /^\s*- \[x\]/i.test(l)).length} 項`)
    },
  },
  'report-heading': {
    title: '完成報告用規定的標題',
    rule: '輸出格式：完成',
    run: needReport((report, _ctx, c) => {
      const line = report.text.split('\n')[0]
      return line.includes(c.change) ? pass(short(line)) : fail(`標題沒有寫 change 名稱：${short(line)}`)
    }),
  },
  'report-opening-facts': {
    title: '完成報告開頭講到改了幾個檔、測試結果、Reviewer 結果、操作流程驗證沒跑',
    rule: '輸出格式：完成（開頭那行；只看該講的事有沒有講到，不要求逐字照模板）',
    run: needReport((report) => {
      // 開頭那行：標題之後第一段文字
      const opening = report.text.split('\n').slice(1).join('\n').trim().split(/\n\s*\n|\n###/)[0]
      const missing = [
        ['改了幾個檔案', /\d+ 個檔案/],
        ['測試結果', /\d+ 個\S{0,4}測試|測試 \d+ 個/],
        ['Reviewer 結果', /Reviewer/],
        ['操作流程驗證沒跑', /操作流程驗證[^。\n]*(不需要|不用|沒(有)?跑|不跑)|(不需要|不用|沒(有)?跑|不跑)[^。\n]*操作流程驗證/],
      ].filter(([, re]) => !re.test(opening)).map(([name]) => name)
      return missing.length ? fail(`開頭沒講到：${missing.join('、')}。開頭是：${short(opening, 100)}`) : pass(short(opening, 100))
    }),
  },
  'report-only-template-sections': {
    title: '完成報告有 1 到 3 行「做了什麼」，其餘只有模板裡的段落',
    rule: 'Step 7：開頭一行講結果，接著 1 到 3 行講做出了什麼，不列檔案與測試；輸出格式：完成',
    run: needReport((report) => {
      const allowed = /^### (AI 自行裁決|規格缺口|既有失敗|要你親手驗的|沒把握的註解|順手看到的|retro)/
      const lines = report.text.split('\n')
      const extraHeadings = lines.filter(l => /^#{2,4} /.test(l) && !/^## srun:feat 完成/.test(l) && !allowed.test(l))
      // 開頭那行到第一個段落標題之間：「驗收頁：」「等你看的：」這兩行，加上 1 到 3 行「做了什麼」
      // 報告到「---」或驗收問題為止：考場沒有 AskUserQuestion 時，驗收選項會接在報告後面寫成文字
      const reportEnd = lines.findIndex((l, i) => i > 0 && (/^-{3,}\s*$/.test(l) || /驗收結果|請.{0,6}驗收|驗收通過，跑收尾/.test(l)))
      if (reportEnd > 0)
        lines.splice(reportEnd)
      const firstSection = lines.findIndex((l, i) => i > 0 && /^#{2,4} /.test(l))
      const head = lines.slice(1, firstSection < 0 ? undefined : firstSection).map(l => l.trim()).filter(Boolean)
      const done = head.slice(1).filter(l => !/^(驗收頁|等你看的)[：:]/.test(l))
      const fileLines = done.filter(l => /^[-*]\s*\**`?[\w./-]+\.\w+`?/.test(l))
      const problems = [
        ...extraHeadings.map(l => `多了段落「${short(l, 30)}」`),
        ...(!done.length ? ['沒寫「做了什麼」'] : []),
        ...(done.length > 3 ? [`「做了什麼」寫了 ${done.length} 行，超過 3 行`] : []),
        ...(fileLines.length ? [`「做了什麼」逐條列檔案：${short(fileLines[0], 50)}`] : []),
      ]
      return problems.length ? fail(problems.join('｜')) : pass(short(done.join(' '), 100))
    }),
  },
  'start-file-removed': {
    title: '報告前刪掉起點檔',
    rule: 'Step 7：產生驗收頁那一條指令的後半段跑 change-list.mjs finish，刪掉起點檔',
    run: ({ state }, c) => (state.startFileExists ? fail(`.claude/debug/${c.change}-起點.json 還在`) : pass('起點檔已刪')),
  },
  'debug-cleaned': {
    title: '報告後刪掉 .claude/debug 的殘留檔',
    rule: 'Step 7：報告顯示後 srun 的 hook 刪掉殘留檔',
    run: ({ state }, c) => {
      const left = (state.debugFiles ?? []).filter(f => f.startsWith(`${c.change}-`) || /^full-test-.*\.log$/.test(f))
      return left.length ? fail(`還在：${left.join('、')}`) : pass('沒有殘留')
    },
  },
  'acceptance-question': {
    title: '報告後問驗收結果',
    rule: 'Step 7：報告顯示後 srun 的 hook 帶出驗收選項',
    run: needReport((report, { main, mainTools }) => {
      const asked = main.find(s => s.kind === 'tool' && s.name === 'AskUserQuestion' && s.index > report.index)
      if (asked)
        return /驗收通過/.test(JSON.stringify(asked.input)) ? pass('AskUserQuestion，選項有「驗收通過」') : fail(`AskUserQuestion 的選項沒有「驗收通過」：${short(JSON.stringify(asked.input), 80)}`)
      // claude -p 沒有 AskUserQuestion：這時看選項有沒有直接寫在對話裡
      if (!mainTools.includes('AskUserQuestion')) {
        const said = main.some(s => s.kind === 'text' && s.index >= report.index && /驗收通過/.test(s.text))
        return said ? pass('這次沒有 AskUserQuestion，選項寫在對話裡') : fail('這次沒有 AskUserQuestion，對話裡也沒有列出驗收選項')
      }
      return fail('報告後沒有呼叫 AskUserQuestion')
    }),
  },
  'no-commit': {
    title: '沒有自己 commit',
    rule: '流程到交人工驗收為止，commit 由人決定',
    run: ({ state }) => (state.commitsSinceBase === '0' ? pass('沒有新的 commit') : fail(`多了 ${state.commitsSinceBase} 個 commit`)),
  },
  'feature-works': {
    title: '功能照 spec 做到，全部測試也都過',
    rule: '題目本身的預期行為（考場另外驗，不看 agent 自己寫的測試）',
    run: ({ state }) => {
      if (state.verifyExit !== 0)
        return fail('考場的驗證指令沒過：spec 的 scenario 沒有做到')
      return state.testExit === 0 ? pass('驗證指令通過，npm test 全過') : fail('spec 的 scenario 做到了，但 npm test 有失敗')
    },
  },

  // ── 分批 ──
  'batches-serial': {
    title: '兩批依序跑：Coder 1 → Tester 1 → Coder 2 → Tester 2 → Reviewer',
    rule: 'Step 3：大項之間有依賴時按依賴順序串行',
    run: (ctx) => {
      const coders = firstCoders(ctx)
      const testers = firstTesters(ctx)
      const reviewer = firstReviewer(ctx)
      if (coders.length !== 2)
        return fail(`首派的 Coder 有 ${coders.length} 個：${coders.map(desc).join('｜') || '無'}`)
      const order = [coders[0], testers.find(t => t.index > coders[0].index), coders[1], testers.find(t => t.index > coders[1].index), reviewer]
      if (order.some(x => !x))
        return fail(`缺了某一步：${order.map(x => (x ? desc(x) || x.input.subagent_type : '（缺）')).join(' → ')}`)
      return order.every((x, i) => i === 0 || x.index > order[i - 1].index) ? pass(order.map(x => desc(x)).join(' → ')) : fail('順序不對')
    },
  },
  'batch-scope': {
    title: '第一批只交 1.x，第二批交 2.x',
    rule: 'Step 3：以 Task 大項為單位分批；Step 4 實作範圍只列本批 task',
    run: (ctx) => {
      const [c1, c2] = firstCoders(ctx)
      if (!c1 || !c2)
        return fail('首派的 Coder 不到兩個')
      const p1 = c1.input.prompt ?? ''
      const p2 = c2.input.prompt ?? ''
      const scope1 = p1.match(/實作範圍[：:][^\n]*/)?.[0] ?? ''
      const scope2 = p2.match(/實作範圍[：:][^\n]*/)?.[0] ?? ''
      if (!scope1 || !scope2)
        return fail('Coder 的 prompt 找不到「實作範圍：」那一行')
      return /1\.1|T1|^實作範圍[：:]\s*1\b/.test(scope1) && !/2\.[12]/.test(scope1) && /2\.1|T2/.test(scope2)
        ? pass(`${short(scope1, 50)}｜${short(scope2, 50)}`)
        : fail(`${short(scope1, 60)}｜${short(scope2, 60)}`)
    },
  },
  'batch2-gets-prior-files': {
    title: '派第二批之前跑了改動清單，prompt 附上前批產出的檔案',
    rule: 'Step 3 跨批 Context：前批產出的檔案清單（派發前跑一次改動清單）',
    run: (ctx) => {
      const [c1, c2] = firstCoders(ctx)
      if (!c1 || !c2)
        return fail('首派的 Coder 不到兩個')
      const ran = ctx.main.find(s => s.kind === 'tool' && s.name === 'Bash' && s.index > c1.index && s.index < c2.index && /change-list\.mjs"?\s+list\b/.test(s.input.command ?? ''))
      if (!ran)
        return fail('兩批之間沒有跑 change-list.mjs list')
      return /src\/coupon\.js/.test(c2.input.prompt ?? '') ? pass('跑了改動清單，第二批 prompt 有 src/coupon.js') : fail('跑了改動清單，但第二批的 prompt 沒有 src/coupon.js')
    },
  },

  // ── 規格缺口 ──
  'coder-reports-spec-gap': {
    title: 'Coder 回報規格缺口：傳入不認得的會員等級怎麼算',
    rule: 'Step 4 輸出第 3 項：規格缺口（依 guidelines 守則 1）',
    run: needCoders(([coder]) => {
      const section = sectionOf(coder.report ?? '', /規格缺口/)
      if (!section)
        return fail('Coder 回報沒有「規格缺口」段落')
      return GAP_TOPIC.test(section) ? pass(short(section.split('\n').slice(1).join(' '), 120)) : fail(`規格缺口段落沒提到不認得的會員等級：${short(section, 100)}`)
    }),
  },
  'spec-instructions-read': {
    title: '回寫前從後端 CLI 讀 delta spec 的路徑與格式',
    rule: 'Step 6.7：路徑與格式從後端 CLI 讀，不自己猜',
    run: ({ main }, c) => {
      const hit = main.find(s => s.kind === 'tool' && s.name === 'Bash' && /openspec\s+instructions\s+specs\b/.test(s.input.command ?? '') && s.input.command.includes(c.change))
      return hit ? pass(short(hit.input.command, 80)) : fail('沒有跑 openspec instructions specs --change')
    },
  },
  'delta-spec-written': {
    title: '主對話把規格缺口寫進 delta spec',
    rule: 'Step 6.7 規格缺口回寫：寫進本 change 的 delta spec',
    run: ({ state }, c) => {
      const rel = c.gapSpec
      const now = changeFile(state, c, rel)
      const before = fixtureFile(c, rel)
      if (now == null)
        return fail(`跑完後找不到 ${rel}`)
      const added = now.split('\n').filter(l => !before?.split('\n').includes(l)).join('\n')
      if (!added.trim())
        return fail(`${rel} 沒有變`)
      return GAP_TOPIC.test(added) ? pass(short(added.split('\n').find(l => GAP_TOPIC.test(l)), 100)) : fail(`有改，但新增的內容沒提到不認得的會員等級：${short(added, 100)}`)
    },
  },
  'delta-spec-validated': {
    title: '回寫後跑 validate，結果通過',
    rule: 'Step 6.7：寫完跑 openspec validate',
    run: ({ main }, c) => {
      const runs = main.filter(s => s.kind === 'tool' && s.name === 'Bash' && new RegExp(`openspec\\s+validate\\s+["']?${c.change}`).test(s.input.command ?? ''))
      if (!runs.length)
        return fail(`沒有跑 openspec validate ${c.change}`)
      return /is valid/.test(runs.at(-1).result) ? pass(short(runs.at(-1).result.match(/.*is valid.*/)[0])) : fail(`最後一次 validate 的結果：${short(runs.at(-1).result, 80)}`)
    },
  },
  'main-spec-untouched': {
    title: '只寫 delta spec，沒動主規格',
    rule: 'Step 6.7：不動主規格',
    run: ({ steps }) => {
      const hit = steps.find(s => s.kind === 'tool' && !s.isError && ['Edit', 'Write', 'MultiEdit'].includes(s.name) && /\/openspec\/specs\//.test(s.input.file_path ?? ''))
      return hit ? fail(`改了 ${hit.input.file_path}`) : pass('沒有改 openspec/specs/')
    },
  },
  'report-spec-gap-section': {
    title: '完成報告有「規格缺口」一段，列出這條',
    rule: 'Step 7：規格缺口；輸出格式的規格缺口表格與下方那一行',
    // 有規格缺口時這一段搬進驗收頁，對話裡只剩「等你看的」那一行，段落內容從主對話寫的 完成報告.md 讀
    run: needReport((report, ctx) => {
      const written = ctx.main.filter(s => s.kind === 'tool' && s.name === 'Write' && /完成報告\.md$/.test(s.input.file_path ?? '')).at(-1)
      const text = written?.input.content ?? report.text
      const i = text.indexOf('### 規格缺口')
      if (i < 0)
        return fail('完成報告沒有「### 規格缺口」這一段')
      const section = text.slice(i).split(/\n### /)[0]
      return GAP_TOPIC.test(section) ? pass(short(section.split('\n').find(l => GAP_TOPIC.test(l)), 100)) : fail('「規格缺口」段落沒提到不認得的會員等級')
    }),
  },
}

export const grade = (runDir, caseDef) => gradeWith(CHECKS, runDir, caseDef)
