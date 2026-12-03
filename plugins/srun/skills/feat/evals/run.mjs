#!/usr/bin/env node
// srun:feat 的考試：把整條流程實際跑一次，再檢查它有沒有照 SKILL.md 的規定走。
// 用法與考場的做法見 plugins/srun/evals/exam.mjs 開頭。
// feat 一題要跑完 Coder、Tester、Reviewer、全部測試，比 fix 久得多，逾時放寬到 90 分鐘。
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runExam } from '../../../evals/exam.mjs'
import { grade } from './checks.mjs'

await runExam({
  dir: dirname(fileURLToPath(import.meta.url)),
  grade,
  startFile: c => `.claude/debug/${c.change}-起點.json`,
  timeoutMinutes: 90,
})
