#!/usr/bin/env node
// srun:fix 的考試：把整條流程實際跑一次，再檢查它有沒有照 SKILL.md 的規定走。
// 用法與考場的做法見 plugins/srun/evals/exam.mjs 開頭。
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runExam } from '../../../evals/exam.mjs'
import { grade } from './checks.mjs'

await runExam({
  dir: dirname(fileURLToPath(import.meta.url)),
  grade,
  startFile: () => '.claude/debug/fix-起點.json',
})
