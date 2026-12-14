// fix 與 feat 考試共用的考場：把整條流程實際跑一次，存下執行紀錄，再交給該 skill 的 checks.mjs 檢查。
// 各 skill 的 evals/run.mjs 只呼叫 runExam，告訴它題目在哪、起點檔叫什麼、用哪份檢查。
//
// 用法（在各 skill 的 evals 資料夾跑）：
//   node run.mjs [--runs N] [--kit <版本>]... [--parallel N] [--model <model>] [題號 ...]
//     --kit work        工作目錄現在的 plugin（預設，測得到還沒 commit 的改動）
//     --kit <git 版本>   那個 commit 的 plugin，例：--kit HEAD~1
//     同一題要比較改動前後，就給兩個 --kit：node run.mjs --kit HEAD~1 --kit work F1
//     --model <model>   主對話用的 model。不給就用 claude 目前的預設，換過 /model 成績會跟著變，比較前後版本時要固定
//   node run.mjs --grade <結果資料夾>
//     不重跑，只對已經存下來的執行紀錄重新檢查（改了 checks.mjs 之後用）
//
// 每一次跑：
//   1. 把 fixture 複製到暫存資料夾，git init 並 commit 成一個乾淨的專案
//      fixture 先找該 skill 的 evals/fixtures，找不到再找這裡的 fixtures（兩邊共用的）
//      openspec/ 不 commit：真實專案的規格文件也不進版控
//   2. claude -p 載入指定版本的 plugin，把題目那句話交給它跑完
//   3. 存下主對話與每個 subagent 的執行紀錄、跑完後的專案狀態
//   4. 用 checks.mjs 逐條檢查，印出 有／沒有
//
// 幾個刻意的決定：
// - 不隔離使用者裝的其他 plugin 與設定，理由同 roadmap/evals/run.sh：真實環境就是這樣。
//   --settings 只關掉已安裝的 srun，避免和 --plugin-dir 這份重複載入。
// - retro 自動記錄打開時，流程會往 ~/.claude/specrun-feedback/runs.jsonl 寫一筆。
//   考試的紀錄不是真實開發，跑完後把 project 是這次暫存資料夾的那幾行刪掉。
// - 權限用 auto 模式：沒有人可以按同意，而 acceptEdits 會擋下流程自己對 .claude/debug/ 的寫入與刪除
//   （實測起點檔刪不掉、全部測試的輸出寫不進檔，加 allow 規則也放行不了），量到的就不是真實流程。
//   auto 模式下權限檢查照常運作，只是由它自己判斷放不放行。不用 bypassPermissions。
// - claude 會讀 stdin，stdin 一律接 ignore，不然會卡住等輸入。
import { execFileSync, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { cpSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PLUGIN = resolve(HERE, '..')
const REPO = resolve(PLUGIN, '..')
const RETRO_INBOX = join(homedir(), '.claude/specrun-feedback/runs.jsonl')

// 資料夾底下所有檔案的內容，key 是相對路徑
function snapshot(dir) {
  const out = {}
  if (!existsSync(dir))
    return out
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name)
      if (statSync(p).isDirectory())
        walk(p)
      else
        out[relative(dir, p)] = readFileSync(p, 'utf8')
    }
  }
  walk(dir)
  return out
}

/**
 * @param {object} o
 * @param {string} o.dir            該 skill 的 evals 資料夾
 * @param {(runDir: string, caseDef: object) => object[]} o.grade
 * @param {(caseDef: object) => string} o.startFile  起點檔在專案裡的路徑
 * @param {number} [o.timeoutMinutes]
 */
export async function runExam({ dir, grade, startFile, timeoutMinutes = 40 }) {
  const argv = process.argv.slice(2)
  const opts = { runs: 1, kits: [], parallel: 3, filter: [], grade: null, model: null }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--runs')
      opts.runs = Number(argv[++i])
    else if (a === '--kit')
      opts.kits.push(argv[++i])
    else if (a === '--parallel')
      opts.parallel = Number(argv[++i])
    else if (a === '--model')
      opts.model = argv[++i]
    else if (a === '--grade')
      opts.grade = resolve(argv[++i])
    else opts.filter.push(a)
  }
  if (!opts.kits.length)
    opts.kits.push('work')

  const cases = JSON.parse(readFileSync(join(dir, 'cases.json'), 'utf8')).cases
  const caseById = Object.fromEntries(cases.map(c => [c.id, c]))

  function printRun(label, results) {
    const failed = results.filter(r => r.verdict === 'fail').length
    const unknownCount = results.filter(r => r.verdict === 'unknown').length
    console.log(`\n${label}　${results.length - failed - unknownCount}/${results.length} 條過${unknownCount ? `，${unknownCount} 條判斷不了` : ''}`)
    for (const r of results) {
      const mark = { pass: '✔', fail: '✘', unknown: '？' }[r.verdict]
      console.log(`  ${mark} ${r.id}　${r.title}${r.verdict === 'pass' ? '' : `\n      ${r.evidence}`}`)
    }
  }

  function printSummary(all) {
    // 每條檢查在每個 kit 版本過了幾次，排成一張表：改動前後差在哪幾條一眼看得到
    const kits = [...new Set(all.map(r => r.kit))]
    const byCase = {}
    for (const run of all)
      (byCase[run.caseId] ??= []).push(run)
    for (const [caseId, runs] of Object.entries(byCase)) {
      console.log(`\n═══ ${caseId} ${caseById[caseId].path ?? ''} 總表（過的次數／跑的次數）═══`)
      console.log(['檢查'.padEnd(34), ...kits.map(k => k.padEnd(12))].join(' '))
      for (const checkId of caseById[caseId].checks) {
        const cells = kits.map((kit) => {
          const rs = runs.filter(r => r.kit === kit).map(r => r.results.find(x => x.id === checkId)).filter(Boolean)
          const passed = rs.filter(r => r.verdict === 'pass').length
          const unknownCount = rs.filter(r => r.verdict === 'unknown').length
          return `${passed}/${rs.length}${unknownCount ? `（？${unknownCount}）` : ''}`.padEnd(12)
        })
        console.log([checkId.padEnd(34), ...cells].join(' '))
      }
    }
  }

  if (opts.grade) {
    const all = []
    for (const name of readdirSync(opts.grade).sort()) {
      const runDir = join(opts.grade, name)
      if (!existsSync(join(runDir, 'meta.json')))
        continue
      const meta = JSON.parse(readFileSync(join(runDir, 'meta.json'), 'utf8'))
      const results = grade(runDir, caseById[meta.caseId])
      writeFileSync(join(runDir, 'grade.json'), JSON.stringify(results, null, 2))
      printRun(name, results)
      all.push({ ...meta, results })
    }
    printSummary(all)
    process.exit(all.some(r => r.results.some(x => x.verdict === 'fail')) ? 1 : 0)
  }

  const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { encoding: 'utf8' })
  const tryGit = (cwd, ...args) => {
    try {
      return git(cwd, ...args)
    }
    catch (e) {
      return `（git 失敗：${e.message.split('\n')[0]}）`
    }
  }

  const cleanups = []
  function pluginDirOf(kit) {
    if (kit === 'work')
      return PLUGIN
    // 用 git archive 取出那個版本的 plugin，不動 repo 本身的狀態（不開 worktree、不切分支）
    const kitDir = mkdtempSync(join(tmpdir(), 'srun-exam-kit-'))
    cleanups.push(kitDir)
    // 0.45.0 與更早的版本 plugin 放在 plugins/srun，之後放在 srun
    const sub = execFileSync('git', ['-C', REPO, 'ls-tree', '-d', '--name-only', kit, 'srun'], { encoding: 'utf8' }).trim() ? 'srun' : 'plugins/srun'
    const tar = execFileSync('git', ['-C', REPO, 'archive', kit, sub], { maxBuffer: 256 * 1024 * 1024 })
    execFileSync('tar', ['-x', '-C', kitDir], { input: tar })
    return join(kitDir, sub)
  }

  function fixtureDir(layer) {
    const own = join(dir, 'fixtures', layer)
    return existsSync(own) ? own : join(HERE, 'fixtures', layer)
  }

  function findSessionDirs(sessionId) {
    const root = join(homedir(), '.claude/projects')
    const found = []
    for (const project of readdirSync(root)) {
      for (const name of [sessionId, `${sessionId}.jsonl`]) {
        const p = join(root, project, name)
        if (existsSync(p))
          found.push(p)
      }
    }
    return found
  }

  function dropRetroLines(marker) {
    if (!existsSync(RETRO_INBOX))
      return 0
    const lines = readFileSync(RETRO_INBOX, 'utf8').split('\n')
    const kept = lines.filter(l => !l.includes(marker))
    if (kept.length !== lines.length)
      writeFileSync(RETRO_INBOX, kept.join('\n'))
    return lines.length - kept.length
  }

  async function runOnce({ kit, pluginDir, c, n, outRoot }) {
    const label = `${c.id}-${kit.replace(/[^\w.-]/g, '_')}-run${n}`
    const out = join(outRoot, label)
    mkdirSync(out, { recursive: true })

    const work = mkdtempSync(join(tmpdir(), 'srun-exam-'))
    for (const layer of [c.fixture].flat())
      cpSync(fixtureDir(layer), work, { recursive: true })
    git(work, 'init', '-q', '-b', 'main')
    git(work, 'config', 'user.name', 'exam')
    git(work, 'config', 'user.email', 'exam@example.invalid')
    git(work, 'add', '-A', '--', '.', ':(exclude)openspec')
    git(work, 'commit', '-q', '-m', 'chore: 考試用專案的起始狀態')
    const baseCommit = git(work, 'rev-parse', 'HEAD').trim()

    const sessionId = randomUUID()
    const started = Date.now()
    // followUps：同一個對話接著說的話（例如先請它查原因，再叫 fix）。每一句用 --resume 接回同一個 session，
    // 輸出接在同一份 main.jsonl 後面
    const say = (prompt, first) => new Promise((done) => {
      const child = spawn('claude', [
        '-p', prompt,
        '--plugin-dir', pluginDir,
        '--settings', '{"enabledPlugins":{"srun@specrun":false}}',
        '--output-format', 'stream-json', '--verbose',
        ...(first ? ['--session-id', sessionId] : ['--resume', sessionId]),
        '--permission-mode', 'auto',
        ...(opts.model ? ['--model', opts.model] : []),
      ], { cwd: work, stdio: ['ignore', 'pipe', 'pipe'] })
      child.stdout.pipe(createWriteStream(join(out, 'main.jsonl'), { flags: 'a' }))
      child.stderr.pipe(createWriteStream(join(out, 'stderr.txt'), { flags: 'a' }))
      const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMinutes * 60 * 1000)
      child.on('close', (code, signal) => {
        clearTimeout(timer)
        done(signal ? `signal:${signal}` : code)
      })
    })
    let exit = await say(c.prompt, true)
    for (const prompt of c.followUps ?? []) {
      if (exit !== 0)
        break
      exit = await say(prompt, false)
    }

    // 跑完後的專案狀態：分支、commit、改了哪些檔、起點檔還在不在、測試現在過不過
    let testExit = 0
    let testOutput = ''
    try {
      testOutput = execFileSync('npm', ['test'], { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    }
    catch (e) {
      testExit = e.status ?? 1
      testOutput = `${e.stdout ?? ''}${e.stderr ?? ''}`
    }
    let verifyExit = null
    if (c.verify) {
      try {
        execFileSync('sh', ['-c', c.verify], { cwd: work, stdio: 'ignore' })
        verifyExit = 0
      }
      catch (e) {
        verifyExit = e.status ?? 1
      }
    }
    const debugDir = join(work, '.claude/debug')
    const state = {
      verifyExit,
      branch: tryGit(work, 'branch', '--show-current').trim(),
      branches: tryGit(work, 'branch', '--format=%(refname:short)').trim().split('\n'),
      commitsSinceBase: tryGit(work, 'rev-list', '--all', '--count', `^${baseCommit}`).trim(),
      status: tryGit(work, 'status', '--porcelain', '--untracked-files=all'),
      diff: tryGit(work, 'diff', baseCommit),
      startFileExists: existsSync(join(work, startFile(c))),
      debugFiles: existsSync(debugDir) ? readdirSync(debugDir) : [],
      openspec: snapshot(join(work, 'openspec/changes')),
      testExit,
      testOutput: testOutput.slice(-4000),
    }
    writeFileSync(join(out, 'state.json'), JSON.stringify(state, null, 2))
    for (const p of findSessionDirs(sessionId))
      cpSync(p, join(out, 'session', basename(p)), { recursive: true })

    const retroDropped = dropRetroLines(basename(work))
    // 每說一句話有一行 result，花費要加總
    let costUsd = null
    for (const line of readFileSync(join(out, 'main.jsonl'), 'utf8').split('\n')) {
      try {
        const e = JSON.parse(line)
        if (e.type === 'result' && e.total_cost_usd != null)
          costUsd = (costUsd ?? 0) + e.total_cost_usd
      }
      catch {}
    }
    // Claude Code 會自己更新，挑 skill 與派 agent 的行為跟著變：隔一段時間重跑的成績要對得上當時的版本
    let model = null
    let claudeCodeVersion = null
    try {
      const init = JSON.parse(readFileSync(join(out, 'main.jsonl'), 'utf8').split('\n').find(l => l.includes('"subtype":"init"')))
      model = init.model ?? null
      claudeCodeVersion = init.claude_code_version ?? null
    }
    catch {}
    const meta = { caseId: c.id, kit, model, claudeCodeVersion, run: n, sessionId, exit, minutes: Math.round((Date.now() - started) / 6000) / 10, costUsd, work, retroDropped }
    writeFileSync(join(out, 'meta.json'), JSON.stringify(meta, null, 2))
    rmSync(work, { recursive: true, force: true })

    const results = grade(out, c)
    writeFileSync(join(out, 'grade.json'), JSON.stringify(results, null, 2))
    printRun(`${label}（${model ?? 'model 不明'}，Claude Code ${claudeCodeVersion ?? '版本不明'}，${meta.minutes} 分鐘，${costUsd == null ? '花費不明' : `${costUsd.toFixed(2)} 美元`}，結束碼 ${exit}）`, results)
    return { ...meta, results }
  }

  const outRoot = process.env.EVAL_OUT ?? join(dir, 'results', new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19))
  mkdirSync(outRoot, { recursive: true })
  const jobs = []
  for (const kit of opts.kits) {
    const pluginDir = pluginDirOf(kit)
    for (const c of cases) {
      if (opts.filter.length && !opts.filter.includes(c.id))
        continue
      for (let n = 1; n <= opts.runs; n++)
        jobs.push({ kit, pluginDir, c, n, outRoot })
    }
  }
  console.log(`共 ${jobs.length} 次，同時跑 ${Math.min(opts.parallel, jobs.length)} 次。結果存在 ${outRoot}`)

  const all = []
  const queue = [...jobs]
  await Promise.all(Array.from({ length: Math.min(opts.parallel, jobs.length) }, async () => {
    while (queue.length)
      all.push(await runOnce(queue.shift()))
  }))
  for (const d of cleanups)
    rmSync(d, { recursive: true, force: true })

  printSummary(all)
  console.log(`\n執行紀錄：${outRoot}`)
  process.exit(all.some(r => r.results.some(x => x.verdict === 'fail')) ? 1 : 0)
}
