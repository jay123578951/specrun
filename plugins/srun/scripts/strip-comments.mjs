#!/usr/bin/env node
// 刪掉 Reviewer 列出的不合白名單註解。只刪「整行都是註解」的行，其他一律不動，所以刪不到程式碼。
// 用法：node strip-comments.mjs <檔案:行號>|<檔案:起行-迄行> ...
//   路徑相對目前目錄或絕對路徑；行號是檔案現在的行號（一次把同一檔的位置全給完，腳本由下往上刪）。
// 不刪、列出來交回主對話的情況：
//   - 範圍裡有一行不是整行註解（程式碼後面跟著註解、Python docstring 這類）
//   - 範圍裡有功能型指令或 TODO(debt):（刪了 lint／typecheck 會紅，或技術債記號會消失）
//   - 區塊註解只列了一部分（刪了會留下半個 /* 或 */）
//   - 檔案或行號不存在
// 輸出：一行一個位置「已刪|沒刪<TAB>檔案:行<TAB>原因」，最後一行統計；有沒刪的結束碼 2，其餘 0。
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'

const args = process.argv.slice(2)
if (!args.length) { console.error('用法：strip-comments.mjs <檔案:行號>|<檔案:起行-迄行> ...'); process.exit(1) }

const HASH_EXT = new Set(['.py', '.sh', '.bash', '.zsh', '.rb', '.yml', '.yaml', '.toml', '.ps1', '.r', '.pl', '.tf', '.conf', '.ini', ''])
const DASH_EXT = new Set(['.sql', '.lua', '.hs'])
const KEEP = /eslint-|@ts-(expect-error|ignore|nocheck|check)|prettier-ignore|biome-ignore|stylelint-|istanbul ignore|c8 ignore|v8 ignore|noqa|type:\s*ignore|pylint:|pragma|noinspection|@vitest-environment|@jest-environment|TODO\(debt\)|^#!|^\/\/\/\s*<reference/

// 回傳這一行算哪種註解行；不是整行註解回傳 null
function kindOf(line, ext) {
  const t = line.trim()
  if (/^\{\/\*.*\*\/\}$/.test(t)) return 'single'
  if (/^\/\*.*\*\/$/.test(t)) return 'single'
  if (/^<!--.*-->$/.test(t)) return 'single'
  if (t.startsWith('//')) return 'single'
  if (HASH_EXT.has(ext) && t.startsWith('#')) return 'single'
  if (DASH_EXT.has(ext) && t.startsWith('--')) return 'single'
  if (t.startsWith('/*') || t.startsWith('{/*') || t.startsWith('<!--')) return 'open'
  if (/\*\/\}?$/.test(t) || t.endsWith('-->')) return 'close'
  return 'inside'
}

// 範圍是不是完整的註解：單行註解，或從開頭記號到結尾記號都在範圍內的區塊註解
function check(lines, from, to, ext) {
  let inBlock = false
  for (let i = from; i <= to; i++) {
    const line = lines[i - 1]
    if (KEEP.test(line.trim())) return `第 ${i} 行是功能型指令或債務註記`
    const k = kindOf(line, ext)
    if (inBlock) { if (k === 'close') inBlock = false; else if (k !== 'inside') return `第 ${i} 行在還沒結束的區塊註解裡又開了一個` ; continue }
    if (k === 'single') continue
    if (k === 'open') { inBlock = true; continue }
    return line.trim() === '' ? `第 ${i} 行是空行` : `第 ${i} 行不是整行註解`
  }
  return inBlock ? '區塊註解沒有列到結尾' : null
}

const byFile = new Map()
const results = []
for (const a of args) {
  const m = a.match(/^(.+):(\d+)(?:-(\d+))?$/)
  if (!m) { results.push(['沒刪', a, '寫法要是 檔案:行號 或 檔案:起行-迄行']); continue }
  const [, file, s, e] = m
  if (!byFile.has(file)) byFile.set(file, [])
  byFile.get(file).push({ from: +s, to: +(e ?? s), label: a })
}

for (const [file, ranges] of byFile) {
  if (!existsSync(file)) { for (const r of ranges) results.push(['沒刪', r.label, '檔案不存在']); continue }
  const raw = readFileSync(file, 'utf8')
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const lines = raw.split(/\r?\n/)
  const ext = extname(file).toLowerCase()
  let changed = false
  ranges.sort((x, y) => y.from - x.from)
  let floor = Infinity
  for (const r of ranges) {
    if (r.from < 1 || r.to < r.from || r.to > lines.length) { results.push(['沒刪', r.label, '行號超出檔案範圍']); continue }
    if (r.to >= floor) { results.push(['沒刪', r.label, '跟同一檔的另一個位置重疊']); continue }
    const why = check(lines, r.from, r.to, ext)
    if (why) { results.push(['沒刪', r.label, why]); continue }
    lines.splice(r.from - 1, r.to - r.from + 1)
    // 刪完上下都是空行時收掉一行，不留連續空行
    const above = lines[r.from - 2], below = lines[r.from - 1]
    if (above !== undefined && below !== undefined && above.trim() === '' && below.trim() === '') lines.splice(r.from - 1, 1)
    floor = r.from; changed = true
    results.push(['已刪', r.label, ''])
  }
  if (changed) writeFileSync(file, lines.join(eol))
}

for (const [state, label, why] of results) console.log([state, label, why].filter(Boolean).join('\t'))
const kept = results.filter(r => r[0] === '沒刪').length
console.log(`刪了 ${results.length - kept} 處，沒刪 ${kept} 處`)
process.exit(kept ? 2 : 0)
