#!/usr/bin/env node
// feat 交完完成報告後接手收尾（Stop hook：主對話每次要結束一輪時執行）。
// 觸發條件：.claude/debug/ 有這個 session 的「等驗收」記號檔（change-list.mjs finish 在顯示報告前留下）。
// - 最後一則訊息是完成報告 → 刪掉這次 change 的殘留檔與記號檔，讀報告內容組出驗收題目與選項，交給主對話去問
// - 最後一則訊息不是完成報告 → 提醒一次把報告顯示出來；提醒過還是沒有，或記號檔已經放了超過 10 分鐘，就刪掉記號檔不再管
// 沒有記號檔時什麼都不做。使用者中斷時 Claude Code 不會執行 Stop hook。
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const SUFFIX = '-等驗收.json'
const REMIND_WITHIN_MS = 10 * 60 * 1000

let input = {}
try {
  input = JSON.parse(readFileSync(0, 'utf8'))
}
catch {
  process.exit(0)
}

const debugDir = join(process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd(), '.claude', 'debug')
if (!existsSync(debugDir))
  process.exit(0)

const tell = (text) => {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'Stop', additionalContext: text } }))
  process.exit(0)
}

// 一段的條列數：從「### 標題」到下一個標題之間，以「- 」開頭的行
function bullets(report, heading) {
  const lines = report.split('\n')
  const start = lines.findIndex(l => l.startsWith(`### ${heading}`))
  if (start < 0)
    return 0
  let n = 0
  for (const l of lines.slice(start + 1)) {
    if (/^#{1,4} /.test(l))
      break
    if (/^- /.test(l))
      n++
  }
  return n
}

for (const name of readdirSync(debugDir).filter(f => f.endsWith(SUFFIX))) {
  const markerPath = join(debugDir, name)
  let marker
  try {
    marker = JSON.parse(readFileSync(markerPath, 'utf8'))
  }
  catch {
    rmSync(markerPath, { force: true })
    continue
  }
  if (marker.session && input.session_id && marker.session !== input.session_id)
    continue

  const change = marker.change ?? name.slice(0, -SUFFIX.length)
  const message = input.last_assistant_message ?? ''
  const at = message.search(/^## srun:feat 完成/m)

  if (at < 0) {
    const fresh = Date.now() - new Date(marker.at ?? 0).getTime() < REMIND_WITHIN_MS
    if (marker.reminded || !fresh) {
      rmSync(markerPath, { force: true })
      continue
    }
    writeFileSync(markerPath, `${JSON.stringify({ ...marker, reminded: true })}\n`)
    tell(`${change} 的完成報告還沒顯示給使用者。現在照 srun:feat「輸出格式」的「完成」範本顯示完整報告，報告是這一輪最後一則訊息，後面不接任何工具呼叫。`)
  }

  for (const f of readdirSync(debugDir, { withFileTypes: true })) {
    if (f.isFile() && (f.name.startsWith(`${change}-`) || /^full-test-.*\.log$/.test(f.name)))
      rmSync(join(debugDir, f.name), { force: true })
  }

  const report = message.slice(at)
  const page = report.match(/^驗收頁[：:]\s*(.+)$/m)?.[1]?.trim()
  // 有驗收頁時這一段搬進頁面，報告只留「等你看的：要你親手驗 N 項、…」那一行
  const toVerify = bullets(report, '要你親手驗的') || Number(report.match(/^等你看的[：:].*?要你親手驗 (\d+) 項/m)?.[1] ?? 0)
  const noticed = bullets(report, '順手看到的')

  const question = [
    `${change} 的驗收結果是？`,
    page && `驗收頁：${page}`,
    toVerify > 0 && `有 ${toVerify} 項要你親手驗的${page ? '，列在驗收頁' : ''}。`,
  ].filter(Boolean).join('\n')

  const options = [
    '「驗收通過，跑收尾」：刪掉驗收頁資料夾，再照交界圖「驗收通過」那行收尾',
    noticed > 0 && `「評估順手看到的 ${noticed} 項」：逐項讀相關程式碼，回報修或不修與理由，等你決定`,
    '「有地方要改」：你說哪裡不對，照交界圖「驗收發現問題」那行處理',
    '「還沒驗完，晚點再說」：不做任何事，等你回來說',
  ].filter(Boolean)

  const after = [
    `驗收通過，跑收尾 → 刪掉 .claude/debug/${change}-驗收 資料夾，再照 SessionStart 交界圖「驗收通過」那行收尾`,
    noticed > 0 && '評估順手看到的項目 → 逐項讀相關程式碼，回報修或不修與理由，然後等人決定；處理完用同一題再問一次驗收結果，這次拿掉「評估順手看到的」這個選項。處理過程又看到還沒評估過的新項目時才保留，項數寫新的那幾項',
    '有地方要改 → 照交界圖「驗收發現問題」那行處理。規格缺口不接受也選這個：走 /srun:fix 驗收修正改程式，並從 delta spec 刪掉那條',
    '還沒驗完，晚點再說 → 不做任何事，等人回來說',
  ].filter(Boolean)

  tell([
    `完成報告已經顯示，殘留檔已刪。現在只做一件事：用 AskUserQuestion 問 ${change} 的驗收結果，不重寫報告，也不加其他文字。`,
    `題目：${question}`,
    '選項照下面這幾個，不增不減。人還沒實際驗，所以都不標建議，題目也不寫建議：',
    ...options.map(o => `- ${o}`),
    '使用者選了之後：',
    ...after.map(a => `- ${a}`),
    '這次沒有 AskUserQuestion 工具時，不用去找，直接把題目和選項寫成文字。',
  ].join('\n'))
}
