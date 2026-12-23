#!/usr/bin/env node
// 做法檔的考試：主對話照做法檔走的那幾份（目前只有 prototype.md），用同一個對話連說幾句話，
// 再檢查每一句之後它做了什麼。用法與考場的做法見 srun/evals/exam.mjs 開頭。
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runExam } from '../../evals/exam.mjs'
import { grade } from './checks.mjs'

await runExam({
  dir: dirname(fileURLToPath(import.meta.url)),
  grade,
  // 做法檔的考試不走 fix／feat，沒有起點檔；考場只拿這個路徑記錄「檔案在不在」
  startFile: () => '.claude/debug/沒有起點檔',
  timeoutMinutes: 20,
})
