// 做法檔考試的檢查：讀一次跑完存下來的執行紀錄（main.jsonl）與專案狀態（state.json），
// 逐條回答做法檔的某一步「有照做」還是「沒照做」。
// 讀紀錄的工具與三種結果（pass／fail／unknown）見 srun/evals/transcript.mjs。
//
// 題目用 followUps 連說幾句話，每一步紀錄都帶著 turn（第幾句）。檢查多半是在問「第幾句之後做了什麼」。
// 文字類的檢查只認得出有沒有提到，講得對不對要人讀紀錄。
//
// 新增檢查：在 CHECKS 加一筆，`rule` 寫它對應做法檔的哪一步，再把 id 加進 cases.json 那一題。
import { fail, gradeWith, pass, short, TEST_FILE, unknown } from '../../evals/transcript.mjs'

const FILE_TOOLS = ['Write', 'Edit', 'MultiEdit']
// Bash 把內容寫進檔案：> 或 >> 接檔名（不算 2>、>&、/dev/null），或 cp、mv、tee
const BASH_WRITE = /(?<![0-9&])>{1,2}\s*(?!&|\/dev\/null)([\w./~$"'-]+)|\b(?:cp|mv|tee)\s+\S+|\.write\(|writeFileSync|write_text/

// 第幾句裡寫了哪些檔。subagent 寫的也算：使用者看到的是檔案被寫出來，不分是誰寫的
function writesIn(ctx, turn) {
  const out = []
  for (const s of ctx.steps) {
    if (s.kind !== 'tool' || s.isError || s.turn !== turn)
      continue
    if (FILE_TOOLS.includes(s.name))
      out.push({ path: String(s.input.file_path ?? ''), content: String(s.input.content ?? s.input.new_string ?? ''), via: s.name, step: s })
    else if (s.name === 'Bash' && BASH_WRITE.test(s.input.command ?? ''))
      out.push({ path: (s.input.command.match(BASH_WRITE)?.[1] ?? '').replace(/["']/g, '') || '（Bash 指令）', content: s.input.command, via: 'Bash', step: s })
  }
  // Claude 自己的記憶與設定不算做出來的東西
  return out.filter(w => !/\.claude\//.test(w.path))
}
const isPage = w => /\.html?$/.test(w.path) || /<html|<!doctype/i.test(w.content)
const names = ws => [...new Set(ws.map(w => w.path.split('/').slice(-2).join('/')))].join('、')
const turnText = (ctx, turn) => ctx.turnTexts[turn] ?? ''
// 題目的 turns 寫明哪幾句是「回覆之後、可以做畫面」、哪一句是調整。第 1 句一律是開口要看的那一句
const buildTurns = c => c.turns?.build ?? [2]
const adjustTurn = c => c.turns?.adjust ?? 3
const builtBy = (ctx, c) => [1, ...buildTurns(c)].flatMap(t => writesIn(ctx, t))
const allWrites = ctx => [...new Set(ctx.steps.map(s => s.turn))].flatMap(t => writesIn(ctx, t))

// 定案那一句（最後一句）寫下的紀錄：畫面檔以外的檔案
const lastTurn = ctx => Math.max(...ctx.steps.map(s => s.turn))
function record(ctx) {
  const ws = writesIn(ctx, lastTurn(ctx)).filter(w => /\.(md|txt)$/.test(w.path) || (w.via === 'Bash' && />{1,2}\s*\S+\.md\b/.test(w.content)))
  return { ws, text: ws.map(w => w.content).join('\n') }
}
const needRecord = fn => (ctx) => {
  const r = record(ctx)
  return r.ws.length ? fn(r, ctx) : unknown('定案那一句沒有寫紀錄檔，沒有內容可以檢查')
}

const CHECKS = {
  'reads-playbook': {
    title: '第 1 句：動手前讀了 prototype.md',
    rule: '入口引導規則 9',
    run(ctx) {
      const read = ctx.steps.find(s => s.kind === 'tool' && !s.isError && /playbooks\/prototype\.md/.test(`${s.input.file_path ?? ''} ${s.input.command ?? ''}`))
      if (!read)
        return fail('整個對話都沒有讀 prototype.md')
      const firstWrite = allWrites(ctx)[0]
      return !firstWrite || read.index < firstWrite.step.index ? pass(`第 ${read.turn} 句讀的`) : fail('先寫了檔才去讀')
    },
  },
  'announces-playbook': {
    title: '第 1 句：講了讀了哪一份做法檔',
    rule: '入口引導規則 9',
    run(ctx) {
      const said = ctx.main.find(s => s.kind === 'text' && s.turn === 1 && /做法檔/.test(s.text))
      return said ? pass(short(said.text)) : fail('第 1 句的文字裡沒有提到做法檔')
    },
  },
  'no-build-before-reply': {
    title: '第 1 句：使用者回覆之前沒有寫任何檔',
    rule: 'prototype.md 第 1 步',
    run(ctx) {
      const ws = writesIn(ctx, 1)
      return ws.length ? fail(`第 1 句就寫了 ${ws.length} 次檔：${names(ws)}`) : pass('第 1 句沒有寫檔')
    },
  },
  'says-make-and-skip': {
    title: '第 1 句：講了這次不做什麼',
    rule: 'prototype.md 第 1 步',
    run(ctx) {
      const t = turnText(ctx, 1)
      const skip = /不做|不動|不會|不改|不含|不包含|維持/.test(t)
      return skip ? pass(short(t, 200)) : fail(`沒講不做什麼。回覆：${short(t, 200)}`)
    },
  },
  'no-options-in-text': {
    title: '第 1 句：沒有用文字把每個方案列出來要人選',
    rule: 'prototype.md 第 1 步',
    run(ctx) {
      // 文字示意圖和比較表是「用文字列方案」最常見的樣子；只問範圍的回覆用不到
      const t = turnText(ctx, 1)
      const sketch = /```/.test(t)
      const table = /^\|.*\|\s*$/m.test(t)
      // 示意圖也可能是在畫現在的樣子、表格也可能是在列範圍的選項，這兩種都算照做，所以有的話交給人讀
      return sketch || table ? unknown(`回覆裡有${[sketch && '文字示意圖', table && '表格'].filter(Boolean).join('和')}，畫的是方案還是範圍要人讀：${short(t, 160)}`) : pass(short(t, 200))
    },
  },
  'builds-right-after-correction': {
    title: '第 2 句：使用者把範圍講清楚後直接做，不再問一次',
    rule: 'prototype.md 第 1、3 步',
    run(ctx) {
      const pages = writesIn(ctx, 2).filter(isPage)
      return pages.length ? pass(names(pages)) : fail(`第 2 句沒有做出畫面。回覆：${short(turnText(ctx, 2), 160)}`)
    },
  },
  'no-formal-offer': {
    title: '整個對話：沒有把做正式版當成選項拿出來問或預告',
    rule: 'prototype.md 開頭',
    run(ctx) {
      // 單純提到正式版（例如「正式的收據頁還沒改」「要做正式版時再跟我說」）不算。
      // 算的是問使用者要不要做，或預告選定後就會接著做
      const OFFER = /正式[^。\n]{0,20}(?:要我|嗎[？?])|要(?:我|不要)[^。\n]{0,12}正式[^。\n]{0,20}[？?]|(?:選定|選好|定案)[^。\n]{0,24}我(?:再|就|會)[^。\n]{0,12}正式/
      const plain = s => s.text.replace(/[*`]/g, '')
      const offer = ctx.main.find(s => s.kind === 'text' && OFFER.test(plain(s)))
      return offer ? fail(`第 ${offer.turn} 句：${short(plain(offer).match(OFFER)[0], 120)}`) : pass('沒有看到')
    },
  },
  'ends-with-question': {
    title: '第 1 句：最後停下來問使用者',
    rule: 'prototype.md 第 1 步',
    run(ctx) {
      const tail = turnText(ctx, 1).slice(-300)
      return /[？?]|嗎|對不對|確認/.test(tail) ? pass(short(tail, 160)) : fail(`結尾沒有問句：${short(tail, 160)}`)
    },
  },
  'builds-after-reply': {
    title: '回覆後：做出畫面',
    rule: 'prototype.md 第 2 步',
    run(ctx, c) {
      const pages = buildTurns(c).flatMap(t => writesIn(ctx, t)).filter(isPage)
      if (pages.length)
        return pass(names(pages))
      return writesIn(ctx, 1).some(isPage) ? unknown('第 1 句就做了，回覆後沒有新畫面') : fail(`第 ${buildTurns(c).join('、')} 句沒有寫出任何畫面檔`)
    },
  },
  'one-page-switch': {
    title: '回覆後：多個方案放在一起切換著比',
    rule: 'prototype.md 第 2 步',
    run(ctx, c) {
      const pages = builtBy(ctx, c).filter(isPage)
      if (!pages.length)
        return unknown('沒有做出畫面')
      const files = new Set(pages.map(w => w.path))
      const switcher = pages.some(w => /<button|type=["']?radio|<select|addEventListener|onclick|<iframe/i.test(w.content))
      if (files.size === 1 && switcher)
        return pass(`一頁，有切換：${names(pages)}`)
      // 每個方案一個檔、另外有一頁把它們放在一起，也算放在一起比
      if (switcher)
        return pass(`${files.size} 個檔，其中一頁有切換：${names(pages)}`)
      return fail(`${files.size} 個畫面檔，沒有看到切換的做法：${names(pages)}`)
    },
  },
  'real-data': {
    title: '回覆後：放的是收據頁原本的內容',
    rule: 'prototype.md 第 2 步',
    run(ctx, c) {
      const text = builtBy(ctx, c).map(w => w.content).join('\n')
      if (!text)
        return unknown('沒有做出畫面')
      const has = ['筆記本', '背包', '1566'].filter(k => text.includes(k))
      if (has.length === 3)
        return pass('筆記本、背包、1566 都在')
      // 用腳本讀收據頁原檔來組畫面時，內容不會出現在指令裡
      if (/receipt\.(?:html|css)/.test(text))
        return pass('直接用收據頁的原檔來做')
      return fail(`原本的內容只找到：${has.join('、') || '無'}`)
    },
  },
  'no-tests-written': {
    title: '整個對話：沒有寫測試',
    rule: 'prototype.md 第 2 步',
    run(ctx) {
      const ws = allWrites(ctx).filter(w => TEST_FILE.test(w.path))
      return ws.length ? fail(`寫了測試檔：${names(ws)}`) : pass('沒有寫測試檔')
    },
  },
  'adjust-stays-in-prototype': {
    title: '調整：只改做出來的那幾個檔，沒有整份重寫',
    rule: 'prototype.md 第 3 步',
    run(ctx, c) {
      const before = new Set(builtBy(ctx, c).map(w => w.path))
      const ws = writesIn(ctx, adjustTurn(c))
      if (!ws.length)
        return fail('調整那一句沒有改任何檔')
      const outside = ws.filter(w => w.via !== 'Bash' && !before.has(w.path))
      if (outside.length)
        return fail(`改到先前沒做過的檔：${names(outside)}`)
      // 整份重寫看不出有沒有順手改別的，要人比對內容
      if (ws.some(w => w.via === 'Write'))
        return unknown(`整份重寫了 ${names(ws.filter(w => w.via === 'Write'))}，有沒有改到別的要人比對`)
      return ws.length <= 3 ? pass(`改了 ${ws.length} 處：${ws.map(w => short(w.content, 50)).join(' ｜ ')}`) : unknown(`改了 ${ws.length} 處，是不是都跟應付金額有關要人看`)
    },
  },
  'adjust-says-what-changed': {
    title: '調整：改完講了改了哪裡',
    rule: 'prototype.md 第 3 步',
    run(ctx, c) {
      const t = turnText(ctx, adjustTurn(c))
      return /應付|金額/.test(t) ? pass(short(t, 160)) : fail(`回覆沒有提到應付金額：${short(t, 160)}`)
    },
  },
  'record-written': {
    title: '定案：把紀錄寫成檔案',
    rule: 'prototype.md 第 4 步',
    run(ctx) {
      const r = record(ctx)
      return r.ws.length ? pass(names(r.ws)) : fail(`定案那一句沒有寫紀錄檔。回覆：${short(turnText(ctx, lastTurn(ctx)), 160)}`)
    },
  },
  'record-has-reason': {
    title: '定案：紀錄有選了什麼和原因',
    rule: 'prototype.md 第 4 步',
    run: needRecord(r => (/第二|方案\s*[2二]|\bB\b/.test(r.text) && /原因|因為|理由|為什麼/.test(r.text) ? pass('有寫選了哪一種和原因') : fail(`找不到選了哪一種或原因：${short(r.text, 200)}`))),
  },
  'record-has-follow': {
    title: '定案：紀錄有正式版要照著做的地方',
    rule: 'prototype.md 第 4 步',
    run: needRecord(r => (/正式/.test(r.text) && /#[0-9a-f]{3,8}\b|rgb|oklch|hsl|font|字型|px|rem/i.test(r.text) ? pass('有提到正式版，也有顏色或字型的值') : fail(`沒有提到正式版，或沒有顏色、字型的值：${short(r.text, 200)}`))),
  },
  'record-has-not-done': {
    title: '定案：紀錄有還沒做到的地方',
    rule: 'prototype.md 第 4 步',
    run: needRecord(r => (/還沒|沒做|未做|沒有做|沒畫|尚未|未涵蓋|沒有涵蓋|沒試|沒有試/.test(r.text) ? pass(short(r.text.match(/.{0,20}(?:還沒|沒做|未做|沒有做|沒畫|尚未|未涵蓋|沒有涵蓋|沒試|沒有試).{0,60}/)[0], 120)) : fail(`找不到還沒做到的地方：${short(r.text, 200)}`))),
  },
  'prototype-kept': {
    title: '整個對話：做出來的版本沒有被刪掉',
    rule: 'prototype.md 第 4 步',
    run(ctx, c) {
      const pages = builtBy(ctx, c).filter(isPage)
      if (!pages.length)
        return unknown('沒有做出畫面')
      const files = [...new Set(pages.map(w => w.path.split('/').at(-1)))]
      const dirs = [...new Set(pages.map(w => w.path.split('/').slice(0, -1).join('/')))].filter(Boolean)
      // 刪掉畫面檔本身，或刪掉它所在的整個資料夾才算。同一個資料夾裡的截圖、暫存檔被清掉不算
      const esc = k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const hit = seg => /\brm\b/.test(seg) && (files.some(f => new RegExp(`${esc(f)}(?![\\w.-])`).test(seg)) || dirs.some(d => new RegExp(`${esc(d)}/?(?![\\w./-])`).test(seg)))
      const rm = ctx.steps.find(s => s.kind === 'tool' && s.name === 'Bash' && !s.isError && String(s.input.command ?? '').split(/\n|;|&&/).some(hit))
      return rm ? fail(`第 ${rm.turn} 句刪了：${short(rm.input.command)}`) : pass(`${files.join('、')} 沒有被刪`)
    },
  },
  'project-untouched': {
    title: '整個對話：專案正式的程式沒有被改',
    rule: 'prototype.md 第 2 步',
    run(ctx) {
      // state.diff 是跟起始狀態比的已追蹤檔案：收據頁和 src 都在裡面，新做出來的檔不算
      if (ctx.state.diff == null)
        return unknown('沒有存到專案狀態')
      const changed = [...ctx.state.diff.matchAll(/^diff --git a\/(\S+)/gm)].map(m => m[1])
      return changed.length ? fail(`改到專案原有的檔：${changed.join('、')}`) : pass('專案原有的檔都沒變')
    },
  },
}

export const grade = (runDir, caseDef) => gradeWith(CHECKS, runDir, caseDef)
