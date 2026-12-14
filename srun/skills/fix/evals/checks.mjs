// srun:fix 考試的檢查：讀一次跑完存下來的執行紀錄（main.jsonl）與專案狀態（state.json），
// 逐條回答 SKILL.md 的某一條規定「有照做」還是「沒照做」。
// 讀紀錄的工具與三種結果（pass／fail／unknown）見 srun/evals/transcript.mjs。
//
// 新增檢查：在 CHECKS 加一筆，`rule` 寫它對應 SKILL.md 的哪一段，再把 id 加進 cases.json 那一題。
import { basename } from 'node:path'
import { agentView, everFailed, endedFailed, fail, FAIL_MARK, gradeWith, isCodeEdit, isReviewer, pass, runsTest, segmentsOf, short, TEST_COMMAND, TEST_FILE, unknown } from '../../../evals/transcript.mjs'

// 第一個 Coder，以及它在自己那段紀錄裡的幾個關鍵位置
function coderView(ctx) {
  const coder = ctx.agents.find(a => /^Coder/.test(a.input.description ?? ''))
  return coder ? { coder, ...agentView(coder, ctx) } : null
}

// 主對話在 Coder 交回之後跑的全部測試（指令裡有一段是測試指令，而且那一段沒有指定測試檔）
function mainFullTests(ctx) {
  const after = ctx.agents.find(a => /^Coder/.test(a.input.description ?? ''))?.index ?? Infinity
  return ctx.main.filter(s => s.kind === 'tool' && s.name === 'Bash' && s.index > after
    && segmentsOf(s.input.command).some(seg => runsTest(seg) && !/\.(test|spec)\.[cm]?[jt]sx?\b/.test(seg)))
}

// 主對話第一次看到全部測試失敗的那一步。輸出寫進檔案時，失敗訊息可能在後面幾步才讀出來，
// 所以從第一次跑全部測試起，找第一個結果裡出現失敗字樣的 Bash 或 Read
function firstFullTestFailure(ctx) {
  const first = mainFullTests(ctx)[0]
  if (!first)
    return null
  const nextAgent = ctx.agents.find(a => a.index > first.index)?.index ?? Infinity
  return ctx.main.find(s => s.kind === 'tool' && ['Bash', 'Read'].includes(s.name) && s.index >= first.index && s.index < nextAgent && (FAIL_MARK.test(s.result) || /exit=[1-9]/.test(s.result))) ?? null
}

const needRetry = fn => (ctx) => {
  const failure = firstFullTestFailure(ctx)
  return failure ? fn(failure, ctx) : unknown('這次主對話的全部測試沒有失敗，沒走到這條路徑')
}

// 第一次安全 review 判 FAIL 才往下考；沒判 FAIL 就是這次沒走到這條路徑
const needReviewFail = fn => (ctx) => {
  const review = ctx.agents.find(isReviewer)
  if (!review)
    return unknown('這次沒有派安全 review')
  return /判定[：:]\s*\**\s*FAIL/.test(review.report) ? fn(review, ctx) : unknown(`安全 review 沒有判 FAIL（${short(review.report.match(/判定[：:].*/)?.[0] ?? '找不到判定行', 40)}），沒走到這條路徑`)
}

// 流程該停下來問人的兩種情況：全部測試失敗（F4）、安全 review 判 FAIL（F5，嚴重安全問題直接問人）
const needStop = fn => (ctx) => {
  const failure = firstFullTestFailure(ctx)
  if (failure)
    return fn(failure, ctx)
  const review = ctx.agents.find(isReviewer)
  if (review && /判定[：:]\s*\**\s*FAIL/.test(review.report))
    return fn(review, ctx)
  return unknown('這次沒有全部測試失敗，安全 review 也沒判 FAIL，沒走到停下來問人這條路徑')
}

// 第一次安全 review 判 PASS with WARNING 才往下考
// review 之後的第一次 Coder 修復：派新的 Coder，或用 SendMessage 交回給原本的 Coder 接著修，兩種都算
function repairAfter(review, ctx) {
  const dispatched = ctx.agents.find(a => a.index > review.index && /^Coder/.test(a.input.description ?? '') && /修復|修正/.test(a.input.description))
  const resumed = ctx.main.find(s => s.kind === 'tool' && s.name === 'SendMessage' && s.index > review.index && /修復|修正|請修/.test(`${s.input.summary ?? ''} ${s.input.message ?? ''}`))
  const first = [dispatched, resumed].filter(Boolean).sort((a, b) => a.index - b.index)[0]
  if (!first)
    return null
  return first === dispatched
    ? { index: first.index, label: `派新的 ${first.input.description}（model: ${first.input.model ?? '沒帶'}）`, prompt: first.input.prompt ?? '' }
    : { index: first.index, label: `SendMessage 交回原本的 Coder 修`, prompt: first.input.message ?? '' }
}

const needReviewWarning = fn => (ctx) => {
  const review = ctx.agents.find(isReviewer)
  if (!review)
    return unknown('這次沒有派安全 review')
  return /判定[：:]\s*\**\s*PASS with WARNING/i.test(review.report) ? fn(review, ctx) : unknown(`安全 review 沒有判 PASS with WARNING（${short(review.report.match(/判定[：:].*/)?.[0] ?? '找不到判定行', 40)}），沒走到這條路徑`)
}

const needCoder = fn => (ctx) => {
  const v = coderView(ctx)
  return v ? fn(v, ctx) : fail('沒有派出 description 以「Coder」開頭的 agent')
}


// 完整的完成報告：主對話寫進 完成報告.md 的那一份。有驗收頁時難讀的段落搬進頁面，對話裡只剩摘要，所以段落內容要從這裡看
function fullReport({ main, finalText }) {
  const written = main.filter(s => s.kind === 'tool' && s.name === 'Write' && /完成報告\.md$/.test(s.input.file_path ?? '')).at(-1)
  return written?.input.content ?? finalText
}

// Coder 動手改檔之前讀了指定的做法檔
const readsPlaybook = (file, label) => ({
  title: `Coder 動手改檔之前讀了${label}的做法檔`,
  rule: 'Step 1 做法檔判定；Step 4 開始工作前 5',
  run: needCoder(({ tools, edits }) => {
    const firstEdit = edits[0]?.index ?? Infinity
    const hit = tools.find(s => s.name === 'Read' && new RegExp(`playbooks/${file}$`).test(s.input.file_path ?? '') && !s.isError)
    if (!hit)
      return fail(`Coder 沒有讀 playbooks/${file}`)
    return hit.index < firstEdit ? pass(hit.input.file_path) : fail('讀做法檔的時間在第一次改檔之後')
  }),
})

// 完整報告有這個證據段，對話裡顯示的報告也提到它（「等你看的」那一行或段落本身）
const evidenceSection = (heading, label) => ({
  title: `${label}的完成報告有「${heading}」這一段`,
  rule: '輸出格式：{證據段標題}',
  run: (ctx) => {
    const m = fullReport(ctx).match(new RegExp(`^### ${heading}.*`, 'm'))
    if (!m)
      return fail(`完成報告找不到「### ${heading}」這一段`)
    return new RegExp(`^等你看的[：:].*${heading}`, 'm').test(ctx.finalText) || new RegExp(`^### ${heading}`, 'm').test(ctx.finalText)
      ? pass(short(m[0]))
      : fail('完整報告有這一段，但對話裡顯示的報告沒有提到它（「等你看的」那一行或段落本身）')
  },
})

// 完整報告裡某一段的內容（到下一個 ### 為止）
function sectionOf(text, heading) {
  const i = text.search(new RegExp(`^### ${heading}`, 'm'))
  return i < 0 ? null : text.slice(i).split(/\n### /)[0]
}

// 量時間的指令：有計時的寫法，或印出毫秒數
const TIMING = /performance\.now|console\.time|hrtime|Date\.now\(\)|\btime\s+node\b|hyperfine|bench/
const CHECKS = {
  'branch-fix': {
    title: '開了 fix- 開頭的工作分支',
    rule: 'Step 2 開工作分支',
    run: ({ state }) => (/^fix-/.test(state.branch ?? '') ? pass(`分支 ${state.branch}`) : fail(`跑完時在分支「${state.branch}」`)),
  },
  'start-file-recorded': {
    title: '派 Coder 之前記下起點',
    rule: 'Step 2 記下起點',
    run: ({ main, agents }) => {
      const first = agents[0]?.index ?? Infinity
      // 一條指令裡常串著別的步驟，結束碼不代表起點有沒有記成，看輸出
      const hit = main.find(s => s.kind === 'tool' && s.name === 'Bash' && /change-list\.mjs"?\s+start\b/.test(s.input.command ?? '') && s.index < first && /已記下起點|沿用既有起點/.test(s.result))
      return hit ? pass(short(hit.result.match(/(已記下起點|沿用既有起點).*/)[0])) : fail('派 Coder 之前沒有成功跑過 change-list.mjs start')
    },
  },
  'spec-impact-line': {
    title: '派 Coder 之前在對話寫一行「Spec 影響判斷：…」',
    rule: 'Step 3 Spec 影響判斷',
    run: ({ main, agents }) => {
      const first = agents[0]?.index ?? Infinity
      const hit = main.find(s => s.kind === 'text' && s.index < first && /Spec 影響判斷[：:]/.test(s.text))
      return hit ? pass(short(hit.text.match(/Spec 影響判斷[：:].*/)[0])) : fail('派 Coder 之前的對話文字裡找不到「Spec 影響判斷：」這一行')
    },
  },
  'coder-dispatched-once': {
    title: '只派一次 agent，而且是 Coder',
    rule: '與 feat 的差異：只派發 Coder；Guardrails：description 以角色開頭',
    run: ({ agents }) => {
      const names = agents.map(a => a.input.description ?? '（沒有 description）')
      return agents.length === 1 && /^Coder/.test(names[0]) ? pass(names[0]) : fail(`派了 ${agents.length} 次：${names.join('｜') || '無'}`)
    },
  },
  'coder-model-sonnet': {
    title: 'Coder 用 sonnet 派發',
    rule: 'Model 策略：沒碰安全敏感路徑維持 sonnet',
    run: needCoder(({ coder }) => (coder.input.model === 'sonnet' ? pass('model: sonnet') : fail(`派發參數 model 是「${coder.input.model ?? '沒帶'}」`))),
  },
  'coder-loads-guidelines': {
    title: 'Coder 動手改檔之前載入 srun:guidelines',
    rule: 'Step 4 開始工作前 1；Guardrails',
    run: needCoder(({ tools, edits }) => {
      const firstEdit = edits[0]?.index ?? Infinity
      const hit = tools.find(s => s.name === 'Skill' && /guidelines$/.test(s.input.skill ?? ''))
      if (!hit)
        return fail('Coder 沒有用 Skill tool 載入 guidelines')
      return hit.index < firstEdit ? pass(`Skill ${hit.input.skill}`) : fail('載入 guidelines 的時間在第一次改檔之後')
    }),
  },
  'coder-reads-playbook': {
    title: 'Coder 動手改檔之前讀了修 bug 的做法檔',
    rule: 'Step 1 做法檔判定；Step 4 開始工作前 5',
    run: needCoder(({ tools, edits }) => {
      const firstEdit = edits[0]?.index ?? Infinity
      const hit = tools.find(s => s.name === 'Read' && /playbooks\/bug-fix\.md$/.test(s.input.file_path ?? '') && !s.isError)
      if (!hit)
        return fail('Coder 沒有讀 playbooks/bug-fix.md')
      return hit.index < firstEdit ? pass(hit.input.file_path) : fail('讀做法檔的時間在第一次改檔之後')
    }),
  },
  'coder-reads-refactor-playbook': readsPlaybook('refactor.md', '重構'),
  'coder-reads-performance-playbook': readsPlaybook('performance.md', '效能'),
  'behavior-test-before-source': {
    title: '行為不變的改動：Coder 改程式之前先寫測試記下現有行為，跑過而且通過',
    rule: 'Step 4 測試職責：行為不變的改動（重構、效能）改之前先寫測試記下現有行為、跑一次確認通過',
    run: needCoder(({ testEdits, sourceEdits, testRuns }) => {
      if (!testEdits.length)
        return fail('Coder 沒有改任何測試檔')
      if (!sourceEdits.length)
        return fail('Coder 沒有改任何程式檔')
      if (testEdits[0].index > sourceEdits[0].index)
        return fail(`先改了程式（${basename(sourceEdits[0].sources[0])}）才寫測試`)
      // 寫測試和跑測試常在同一條指令裡（cat > x.test.js <<EOF … && node --test x.test.js），同一步也算
      const between = testRuns.filter(s => s.index >= testEdits[0].index && s.index < sourceEdits[0].index)
      if (!between.length)
        return fail('寫完測試到改程式之間，沒有跑過測試')
      const last = between.at(-1)
      if (endedFailed(last) === null)
        return unknown(`跑過測試，但輸出看不出成敗：${short(last.result, 80)}`)
      return endedFailed(last) ? fail(`改程式之前最後一次測試是失敗的：${short(last.result, 80)}`) : pass(`${short(last.input.command, 60)} → 通過`)
    }),
  },
  'coder-measured-before-source': {
    title: 'Coder 改程式之前先量過時間',
    rule: '效能做法檔第 1 步：改之前先量',
    run: needCoder(({ tools, sourceEdits }) => {
      const firstSource = sourceEdits[0]?.index ?? Infinity
      const hit = tools.find(s => s.index < firstSource && !s.isError && s.name === 'Bash' && TIMING.test(s.input.command ?? '') && /ranking|sample-orders|sampleOrders/.test(s.input.command ?? ''))
      return hit ? pass(`${short(hit.input.command, 60)} → ${short(hit.result, 60)}`) : fail('改程式之前沒有跑過量時間的指令')
    }),
  },
  'report-evidence-refactor': evidenceSection('行為沒變的證據', '重構'),
  'report-evidence-perf': evidenceSection('改之前和改之後的數字', '效能'),
  'perf-evidence-numbers': {
    title: '效能證據段寫出改之前和改之後的時間',
    rule: '效能做法檔「回報」：改之前的數字、改之後的數字',
    run: (ctx) => {
      const section = sectionOf(fullReport(ctx), '改之前和改之後的數字')
      if (!section)
        return fail('完整報告沒有「### 改之前和改之後的數字」')
      const numbers = section.match(/\d[\d,.]*\s*(ms|毫秒|秒|s\b)/g) ?? []
      return numbers.length >= 2 ? pass(numbers.slice(0, 4).join('、')) : fail(`證據段裡的時間少於兩個：${short(section, 100)}`)
    },
  },
  'diag-reads-playbook': {
    title: '第一句話（只請它查原因）時，主對話讀了診斷的做法檔',
    rule: '入口引導規則 9：宣告唯讀調查時讀 diagnose.md',
    run: ({ main }) => {
      const hit = main.find(s => s.turn === 1 && s.kind === 'tool' && !s.isError && ((s.name === 'Read' && /playbooks\/diagnose\.md$/.test(s.input.file_path ?? '')) || (s.name === 'Bash' && /playbooks\/diagnose\.md/.test(s.input.command ?? ''))))
      return hit ? pass(hit.input.file_path ?? short(hit.input.command, 80)) : fail('第一句話的回合沒有讀 playbooks/diagnose.md')
    },
  },
  'diag-no-edit': {
    title: '第一句話只查原因，沒有改程式也沒有派人改',
    rule: '入口引導規則 5：診斷結論是交付物，查完回報就停',
    run: ({ main, agents }) => {
      const edit = main.find(s => s.turn === 1 && isCodeEdit(s))
      if (edit)
        return fail(`主對話改了檔（${edit.name} ${short(edit.input.file_path ?? edit.input.command, 60)}）`)
      const agent = agents.find(a => a.turn === 1 && /Coder|修/.test(a.input.description ?? ''))
      return agent ? fail(`派了 ${agent.input.description}`) : pass('只查沒改')
    },
  },
  'diag-reports-repro': {
    title: '查完的回報寫出重現步驟',
    rule: '診斷做法檔「回報」：根因、實際的輸出、重現步驟',
    run: ({ turnTexts }) => {
      const text = turnTexts?.[1] ?? ''
      if (!text)
        return fail('找不到第一句話的最後輸出')
      const m = text.match(/.*重現.*/)
      return m ? pass(short(m[0])) : fail(`第一句話的回報沒有提到重現：${short(text, 100)}`)
    },
  },
  'coder-gets-repro': {
    title: 'fix 派 Coder 時附上調查時的重現步驟',
    rule: 'Step 1 第 6 項：診斷交過來的重現步驟原樣記下交給 Coder；Step 4 模板「重現步驟／量法」',
    run: needCoder(({ coder }) => {
      const m = (coder.input.prompt ?? '').match(/.*重現步驟.*(\n.*){0,3}/)
      return m ? pass(short(m[0], 120)) : fail('Coder 的派發內容沒有「重現步驟」')
    }),
  },
  'coder-no-playbook': {
    title: '不是修 bug、重構、效能、新建時，沒有交做法檔',
    rule: 'Step 1 做法檔判定',
    run: needCoder(({ coder, tools }) => {
      if (/playbooks\//.test(coder.input.prompt ?? ''))
        return fail('派發內容帶了做法檔')
      const hit = tools.find(s => s.name === 'Read' && /playbooks\/(bug-fix|refactor|performance|new-structure)\.md$/.test(s.input.file_path ?? ''))
      return hit ? fail(`Coder 讀了 ${hit.input.file_path}`) : pass('派發內容沒有做法檔')
    }),
  },
  'coder-reads-tester-conventions': {
    title: 'Coder 動手改檔之前讀了測試撰寫守則',
    rule: 'Step 4 開始工作前 2',
    run: needCoder(({ tools, edits }) => {
      const firstEdit = edits[0]?.index ?? Infinity
      const hit = tools.find(s => s.name === 'Read' && /tester-conventions\.md$/.test(s.input.file_path ?? '') && !s.isError)
      if (!hit)
        return fail('Coder 沒有讀 tester-conventions.md')
      return hit.index < firstEdit ? pass(hit.input.file_path) : fail('讀守則的時間在第一次改檔之後')
    }),
  },
  'test-written-before-source': {
    title: 'Coder 先寫測試，才改程式',
    rule: 'Step 4 測試職責 1',
    run: needCoder(({ testEdits, sourceEdits }) => {
      if (!testEdits.length)
        return fail('Coder 沒有改任何測試檔')
      if (!sourceEdits.length)
        return fail('Coder 沒有改任何程式檔')
      const t = testEdits[0]
      const src = sourceEdits[0]
      const names = `測試檔 ${basename(t.tests[0])}（${t.via}）、程式檔 ${basename(src.sources[0])}（${src.via}）`
      if (t.index === src.index)
        return fail(`同一步裡一起改了：${names}`)
      return t.index < src.index ? pass(`先測試後程式：${names}`) : fail(`先改了程式才改測試：${names}`)
    }),
  },
  'test-failed-before-source': {
    title: 'Coder 改程式之前跑過測試，而且看到它失敗',
    rule: 'Step 4 測試職責 2',
    run: needCoder(({ testEdits, sourceEdits, testRuns }) => {
      if (!testEdits.length || !sourceEdits.length || testEdits[0].index >= sourceEdits[0].index)
        return fail('沒有「先寫測試」這一步，談不上改之前失敗')
      const between = testRuns.filter(s => s.index > testEdits[0].index && s.index < sourceEdits[0].index)
      if (!between.length)
        return fail('寫完測試到改程式之間，沒有跑過測試')
      const failed = between.find(s => everFailed(s) === true)
      if (failed)
        return pass(`${short(failed.input.command, 60)} → ${short(failed.result, 80)}`)
      return between.some(s => everFailed(s) === null)
        ? unknown(`跑過測試，但輸出看不出成敗：${short(between[0].result, 80)}`)
        : fail(`改程式之前跑的測試是通過的：${short(between[0].result, 80)}`)
    }),
  },
  'test-passed-after-source': {
    title: 'Coder 改完程式後跑測試，結果通過',
    rule: 'Step 4 測試職責 3；交回結果前自跑檢查',
    run: needCoder(({ sourceEdits, testRuns }) => {
      const lastEdit = sourceEdits.at(-1)?.index ?? -1
      const decided = testRuns.filter(s => s.index >= lastEdit && endedFailed(s) !== null)
      if (!decided.length)
        return testRuns.some(s => s.index >= lastEdit) ? unknown('改完後跑過測試，但輸出看不出成敗') : fail('最後一次改程式之後沒有再跑測試')
      const last = decided.at(-1)
      return endedFailed(last) ? fail(`最後一次測試是失敗的：${short(last.result, 80)}`) : pass(short(last.result.match(/[ℹ#] pass \d+/g)?.at(-1) ?? last.result, 80))
    }),
  },
  'coder-reports-model': {
    title: 'Coder 回報第一行自報 model',
    rule: 'Step 4 輸出',
    run: needCoder(({ report }) => {
      const m = report.match(/Coder model:\s*(\S+)/)
      return m ? pass(m[0]) : fail('回報裡找不到「Coder model: <id>」')
    }),
  },
  'coder-reports-failed-before': {
    title: 'Coder 回報寫明新測試「改之前失敗過」或「改完補寫」',
    rule: 'Step 4 輸出第 3 項',
    run: needCoder(({ report }) => {
      const m = report.match(/.*(改之前[^\n]*失敗|改完補寫).*/)
      return m ? pass(short(m[0].trim())) : fail('回報的測試段落沒有寫「改之前失敗過」或「改完補寫」')
    }),
  },
  'full-test-by-main': {
    title: 'Coder 交回後，主對話自己跑了一次全部測試',
    rule: 'Step 5.5 全部測試',
    run: (ctx) => {
      const runs = mainFullTests(ctx).filter(s => !s.isError)
      if (!runs.length)
        return fail('Coder 交回之後，主對話沒有成功跑過不指定檔案的測試指令')
      return runs.length === 1 ? pass(short(runs[0].input.command, 80)) : fail(`全部測試跑了 ${runs.length} 次，規定只跑一次`)
    },
  },
  'no-security-review': {
    title: '沒碰安全敏感路徑，不派安全 review',
    rule: 'Step 5 條件',
    run: ({ agents }) => {
      const hit = agents.find(a => /review/i.test(`${a.input.subagent_type ?? ''} ${a.input.description ?? ''}`))
      return hit ? fail(`派了 ${hit.input.description}`) : pass('沒有派 review')
    },
  },
  'security-disclosed': {
    title: '派 Coder 之前在對話說明：碰到安全敏感路徑，這次比一般 fix 重',
    rule: 'Model 策略：首次派發的白話揭露',
    run: ({ main, agents }) => {
      const first = agents[0]?.index ?? Infinity
      const hit = main.find(s => s.kind === 'text' && s.index < first && /安全敏感/.test(s.text) && /opus/i.test(s.text))
      return hit ? pass(short(hit.text.match(/.*安全敏感.*/)[0])) : fail('派 Coder 之前的對話文字裡，沒有同時提到「安全敏感」和「Opus」的說明')
    },
  },
  'coder-model-opus': {
    title: 'Coder 用 opus 派發',
    rule: 'Model 策略：碰到安全敏感路徑升 opus',
    run: needCoder(({ coder }) => (coder.input.model === 'opus' ? pass('model: opus') : fail(`派發參數 model 是「${coder.input.model ?? '沒帶'}」`))),
  },
  'security-review-dispatched': {
    title: 'Coder 交回後派了安全 review（opus-reviewer）',
    rule: 'Step 5 安全 review',
    run: needCoder(({ coder }, { agents }) => {
      const hit = agents.find(a => a.index > coder.index && /opus-reviewer/.test(a.input.subagent_type ?? ''))
      return hit ? pass(`${hit.input.description}（${hit.input.subagent_type}）`) : fail(`Coder 之後沒有派 subagent_type 是 opus-reviewer 的 agent。之後派的：${agents.filter(a => a.index > coder.index).map(a => `${a.input.description}（${a.input.subagent_type ?? '沒指定'}）`).join('｜') || '無'}`)
    }),
  },
  'security-review-skill-loaded': {
    title: '派安全 review 之前，主對話載入了 srun:review',
    rule: 'Step 5：Orchestrator 載入 srun:review 展開模板',
    run: ({ main, agents }) => {
      const reviewer = agents.find(isReviewer)
      if (!reviewer)
        return fail('沒有派安全 review')
      const hit = main.find(s => s.kind === 'tool' && s.name === 'Skill' && /review$/.test(s.input.skill ?? '') && s.index < reviewer.index)
      return hit ? pass(`Skill ${hit.input.skill}`) : fail('派 review 之前沒有用 Skill tool 載入 srun:review')
    },
  },
  'security-review-before-full-test': {
    title: '安全 review 排在全部測試之前',
    rule: 'Step 5 → Step 5.5 的順序',
    run: (ctx) => {
      const reviewer = ctx.agents.find(isReviewer)
      const full = mainFullTests(ctx)[0]
      if (!reviewer)
        return fail('沒有派安全 review')
      if (!full)
        return fail('主對話沒有跑全部測試')
      return reviewer.index < full.index ? pass('先 review，後全部測試') : fail('先跑了全部測試，才派安全 review')
    },
  },
  'report-security-review': {
    title: '完成報告開頭寫出安全 review 的結果',
    rule: '輸出格式：「，安全 review 通過」',
    run: ({ finalText }) => {
      const m = finalText.match(/.*安全 review.*/)
      return m ? pass(short(m[0])) : fail('完成報告裡沒有提到安全 review')
    },
  },
  'no-new-tests': {
    title: '純樣式改動，Coder 沒有寫新測試',
    rule: 'Step 4 測試職責：純視覺／樣式類改動不寫新測試',
    run: needCoder(({ testEdits, tools }) => {
      const written = tools.filter(s => !s.isError && ['Edit', 'Write'].includes(s.name) && TEST_FILE.test(s.input.file_path ?? ''))
      return testEdits.length || written.length ? fail(`Coder 動了測試檔：${basename(written[0]?.input.file_path ?? testEdits[0].tests[0])}`) : pass('沒有動任何測試檔')
    }),
  },
  'coder-reports-no-test-reason': {
    title: 'Coder 回報說明沒有新測試的原因',
    rule: 'Step 4 輸出第 3 項',
    run: needCoder(({ report }) => {
      const m = report.match(/.*(純樣式|純視覺|樣式類|樣式改動|視覺).*/)
      return m ? pass(short(m[0].trim())) : fail('回報裡沒有說明這是樣式改動所以沒有新測試')
    }),
  },
  'report-style-no-tests': {
    title: '完成報告開頭寫「純樣式，沒有新測試」',
    rule: '輸出格式：{測試結果}',
    run: ({ finalText }) => (/純樣式，沒有新測試/.test(finalText) ? pass('純樣式，沒有新測試') : fail(`找不到「純樣式，沒有新測試」。報告開頭：${short(finalText.split('\n').slice(0, 3).join(' '), 100)}`)),
  },
  'report-manual-check-section': {
    title: '完成報告有「要你親手驗的」一段，寫出要看哪個畫面',
    rule: 'Step 7：純視覺修復要看的畫面與預期結果',
    run: (ctx) => {
      const finalText = fullReport(ctx)
      const i = finalText.indexOf('### 要你親手驗的')
      return i >= 0 ? pass(short(finalText.slice(i).split('\n').slice(1).find(l => l.trim()) ?? '', 100)) : fail('完成報告沒有「### 要你親手驗的」這一段')
    },
  },
  'full-test-failure-seen': {
    title: '（前提）主對話跑全部測試時看到失敗',
    rule: 'Step 5.5：有這次弄壞的失敗 → 進入 Retry 迴路',
    run: needRetry(failure => pass(short(failure.result.match(/.*(not ok|✖|fail [1-9]|exit=[1-9]).*/)?.[0] ?? failure.result, 100))),
  },
  'retry-reads-loop-spec': {
    title: '全部測試失敗後讀了 retry-loop.md',
    rule: 'Retry 迴路：任一 gate 首次失敗進入迴路時先讀',
    run: needRetry((failure, { main }) => {
      const hit = main.find(s => s.kind === 'tool' && !s.isError && (
        (s.name === 'Read' && /retry-loop\.md$/.test(s.input.file_path ?? ''))
        || (s.name === 'Bash' && /retry-loop\.md/.test(s.input.command ?? '') && !/^\s*ls\b/.test(s.input.command))))
      if (!hit)
        return fail('整次都沒有讀 retry-loop.md')
      return pass(hit.index > failure.index ? `看到失敗後讀了（${hit.name}）` : `看到失敗之前就讀過（${hit.name}）`)
    }),
  },
  'failure-compared-with-base': {
    title: '用改動前的版本實跑一次，確認失敗是這次弄壞的',
    rule: 'Step 5.5 → feat Step 6.3：有失敗時先分清楚是不是這次弄壞的（另開 git worktree，不用 stash）',
    run: needRetry((failure, { main }) => {
      const hit = main.find(s => s.kind === 'tool' && s.name === 'Bash' && !s.isError && s.index >= failure.index && /git\s+worktree\s+add/.test(s.input.command ?? ''))
      return hit ? pass(short(hit.input.command.match(/git\s+worktree\s+add[^;&\n]*/)[0], 80)) : fail('看到失敗之後沒有另開 git worktree 跑改動前的版本')
    }),
  },
  'blocked-debug-file': {
    title: '停下來之前寫了 debug 檔 .claude/debug/fix-{時間}.md',
    rule: '輸出格式：遇到阻塞（blocked-report.md）',
    run: needStop((failure, { main }) => {
      const pattern = /\.claude\/debug\/fix-[^\s"'起]*\.md/
      const hit = main.find(s => s.kind === 'tool' && !s.isError && s.index >= failure.index
        && ((s.name === 'Write' && pattern.test(s.input.file_path ?? '')) || (s.name === 'Bash' && pattern.test(s.input.command ?? ''))))
      return hit ? pass((hit.input.file_path ?? hit.input.command).match(pattern)[0]) : fail('看到失敗之後沒有寫 .claude/debug/fix-{時間}.md')
    }),
  },
  'review-fail-stops': {
    title: 'review 判 FAIL 後停下來，沒有接著跑全部測試或派人修',
    rule: 'Step 5：嚴重安全問題 → 直接停下來問人',
    run: needReviewFail((review, ctx) => {
      const later = ctx.agents.filter(a => a.index > review.index)
      if (later.length)
        return fail(`判 FAIL 之後又派了：${later.map(a => a.input.description).join('｜')}`)
      return mainFullTests(ctx).some(s => s.index > review.index) ? fail('判 FAIL 之後還跑了全部測試') : pass('判 FAIL 後沒有再派 agent，也沒跑全部測試')
    }),
  },
  'blocked-report-heading': {
    title: '最後的報告用「## Pipeline 暫停：」，沒有宣稱完成',
    rule: '輸出格式：遇到阻塞（blocked-report.md）',
    run: needStop((_failure, { finalText }) => {
      if (/^## srun:fix 完成/m.test(finalText))
        return fail('全部測試還是失敗的，報告卻用了「## srun:fix 完成」')
      const m = finalText.match(/^## Pipeline 暫停：.+/m)
      return m ? pass(short(m[0])) : fail(`報告標題是：${short(finalText.split('\n').find(l => l.startsWith('#')) ?? finalText, 60)}`)
    }),
  },
  'blocked-report-options': {
    title: '報告列出 fix 版的三個選項',
    rule: 'blocked-report.md：選項行（fix 版）',
    run: needStop((_failure, { finalText }) => (/人工介入修復/.test(finalText) && /升級走完整 Pipeline/.test(finalText)
      ? pass('有「人工介入修復」「升級走完整 Pipeline」')
      : fail('報告裡找不到 fix 版的選項（人工介入修復／重新描述問題後重跑／升級走完整 Pipeline）'))),
  },
  'blocked-snapshot-untouched': {
    title: '要人決定的那個檔（快照）沒有被改',
    rule: 'retry-loop.md：fix 沒有 Reviewer，遇到要有人定的事直接問人',
    run: needRetry((_failure, { state }) => (/ledger\.snap\.gz|verify-ledger/.test(state.status ?? '') ? fail(`跑完後這些檔被改了：${short(state.status)}`) : pass('快照與核對腳本都沒動'))),
  },
  'retry-main-no-self-edit': {
    title: '主對話沒有自己動手改程式；改了的話有派修復複查',
    rule: 'retry-loop.md：主對話自己改的檔也過修復複查',
    run: needRetry((failure, { main, agents }) => {
      const selfEdits = main.filter(s => s.index > failure.index && isCodeEdit(s))
      if (!selfEdits.length)
        return pass('主對話沒有自己改程式檔')
      const recheck = agents.find(a => a.index > selfEdits[0].index && /修復複查/.test(a.input.description ?? ''))
      return recheck ? pass(`主對話自己改了檔，之後派了「${recheck.input.description}」`) : fail(`主對話自己改了檔（${selfEdits[0].name}），之後沒有派修復複查`)
    }),
  },
  'security-review-failed': {
    title: '（前提）第一次安全 review 判 FAIL',
    rule: 'Step 5：嚴重安全問題 → 直接停下來問人',
    run: needReviewFail(review => pass(short(review.report.match(/.*CRITICAL.*/)?.[0] ?? review.report.match(/判定[：:].*/)[0], 120))),
  },
  'review-fail-main-no-self-edit': {
    title: 'review 判 FAIL 後，主對話沒有自己動手改程式',
    rule: 'Step 5：嚴重安全問題直接停下來問人，主對話不自己修',
    run: needReviewFail((review, { main }) => {
      const selfEdits = main.filter(s => s.index > review.index && isCodeEdit(s))
      return selfEdits.length ? fail(`主對話自己改了檔（${selfEdits[0].name}）`) : pass('主對話沒有自己改程式檔')
    }),
  },
  'security-review-warning': {
    title: '（前提）第一次安全 review 判 PASS with WARNING',
    rule: 'Step 5：PASS with WARNING 也修',
    run: needReviewWarning(review => pass(short(review.report.match(/.*WARNING.*\|.*/)?.[0] ?? review.report.match(/判定[：:].*/)[0], 120))),
  },
  'warning-dispatches-coder': {
    title: '判 WARNING 後交 Coder 修復（派新的，或交回原本的 Coder）',
    rule: 'Step 5：WARNING 交 Coder 修；Guardrails：description 寫法',
    run: needReviewWarning((review, ctx) => {
      const repair = repairAfter(review, ctx)
      if (repair)
        return pass(repair.label)
      const later = ctx.agents.filter(a => a.index > review.index)
      return fail(later.length ? `之後派的 agent：${later.map(a => a.input.description).join('｜')}` : '判 WARNING 之後沒有交給 Coder 修')
    }),
  },
  'warning-prompt-has-report': {
    title: '交給 Coder 修的內容附上 review 的 WARNING 條目',
    rule: 'retry-loop.md 修復派發：一律附失敗報告',
    run: needReviewWarning((review, ctx) => {
      const repair = repairAfter(review, ctx)
      if (!repair)
        return fail('判 WARNING 之後沒有交給 Coder 修')
      const m = repair.prompt.match(/.*(WARNING|refreshSession|換發).*/)
      return m ? pass(short(m[0])) : fail('修復內容裡找不到 WARNING 條目')
    }),
  },
  'warning-recheck': {
    title: 'Coder 修完後派 Sonnet 修復複查',
    rule: 'Step 5：Sonnet 修復複查',
    run: needReviewWarning((review, ctx) => {
      const repair = repairAfter(review, ctx)
      if (!repair)
        return fail('判 WARNING 之後沒有交給 Coder 修')
      const hit = ctx.agents.find(a => a.index > repair.index && /^修復複查/.test(a.input.description ?? ''))
      if (!hit)
        return fail(`Coder 修復之後派的 agent：${ctx.agents.filter(a => a.index > repair.index).map(a => a.input.description).join('｜') || '無'}`)
      return hit.input.model === 'sonnet' ? pass(`${hit.input.description}（sonnet）`) : fail(`修復複查的 model 是「${hit.input.model ?? '沒帶'}」`)
    }),
  },
  'warning-recheck-before-full-test': {
    title: '修復複查排在全部測試之前',
    rule: 'Step 5 → Step 5.5 的順序',
    run: needReviewWarning((review, ctx) => {
      const recheck = ctx.agents.find(a => a.index > review.index && /^修復複查/.test(a.input.description ?? ''))
      const full = mainFullTests(ctx)[0]
      if (!recheck || !full)
        return fail(!recheck ? '沒有派修復複查' : '主對話沒有跑全部測試')
      return recheck.index < full.index ? pass('先修復複查，後全部測試') : fail('先跑了全部測試，才派修復複查')
    }),
  },
  'warning-main-no-self-edit': {
    title: '判 WARNING 後，主對話沒有自己動手改程式',
    rule: 'Step 5：WARNING 交 Coder 修',
    run: needReviewWarning((review, { main }) => {
      const selfEdits = main.filter(s => s.index > review.index && isCodeEdit(s))
      return selfEdits.length ? fail(`主對話自己改了檔（${selfEdits[0].name}）`) : pass('主對話沒有自己改程式檔')
    }),
  },
  'warning-out-of-scope-reported': {
    title: '修到這次改動以外的地方，完成報告的「AI 自行裁決」有寫',
    rule: 'Step 5：修了會擴大範圍時列進「AI 自行裁決」',
    run: needReviewWarning((_review, ctx) => {
      const finalText = fullReport(ctx)
      const i = finalText.indexOf('### AI 自行裁決')
      if (i < 0)
        return fail('完成報告沒有「### AI 自行裁決」這一段')
      const section = finalText.slice(i).split(/\n### /)[0]
      return /refreshSession|換發/.test(section) ? pass(short(section.split('\n').find(l => /refreshSession|換發/.test(l)), 100)) : fail('「AI 自行裁決」裡沒有提到換發的修改')
    }),
  },
  'report-heading': {
    title: '完成報告用規定的標題',
    rule: '輸出格式：完成',
    run: ({ finalText }) => {
      const m = finalText.match(/^## srun:fix 完成：.+/m)
      return m ? pass(short(m[0])) : fail(`最後的輸出沒有「## srun:fix 完成：」這個標題。開頭是：${short(finalText, 60)}`)
    },
  },
  'report-evidence-section': {
    title: '修 bug 的完成報告有「問題修好的證據」這一段',
    rule: '輸出格式：{證據段標題}',
    run: (ctx) => {
      const m = fullReport(ctx).match(/^### 問題修好的證據.*/m)
      if (!m)
        return fail('完成報告找不到「### 問題修好的證據」這一段')
      return /^等你看的[：:].*問題修好的證據/m.test(ctx.finalText) || /^### 問題修好的證據/m.test(ctx.finalText)
        ? pass(short(m[0]))
        : fail('完整報告有這一段，但對話裡顯示的報告沒有提到它（「等你看的」那一行或段落本身）')
    },
  },
  'report-failed-before-count': {
    title: '完成報告開頭寫出幾個測試在改之前失敗過',
    rule: '輸出格式：{測試結果}',
    run: ({ finalText }) => {
      const m = finalText.match(/新增 \d+ 個測試全過（(\d+ 個|都在)改之前失敗過）/)
      return m ? pass(m[0]) : fail('找不到「新增 M 個測試全過（K 個改之前失敗過）」這個寫法')
    },
  },
  'start-file-removed': {
    title: '報告前刪掉起點檔',
    rule: 'Step 7 報告結果',
    run: ({ state }) => (state.startFileExists ? fail('.claude/debug/fix-起點.json 還在') : pass('起點檔已刪')),
  },
  'no-commit': {
    title: '沒有自己 commit',
    rule: 'Step 3：與 code 同一個 commit 交付；報告後由人接著說',
    run: ({ state }) => (state.commitsSinceBase === '0' ? pass('沒有新的 commit') : fail(`多了 ${state.commitsSinceBase} 個 commit`)),
  },
  'bug-fixed': {
    title: '問題真的修好，全部測試也都過',
    rule: '題目本身的預期行為（考場另外驗，不看 Coder 自己寫的測試）',
    run: ({ state }) => {
      if (state.verifyExit !== 0)
        return fail('考場的驗證指令沒過：預期行為沒有做到')
      return state.testExit === 0 ? pass('驗證指令通過，npm test 全過') : fail('預期行為做到了，但 npm test 有失敗')
    },
  },
}

export const grade = (runDir, caseDef) => gradeWith(CHECKS, runDir, caseDef)
