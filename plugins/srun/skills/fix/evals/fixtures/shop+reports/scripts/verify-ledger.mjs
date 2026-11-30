import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { monthlySummary } from '../reports/monthly.js'

const snapshot = JSON.parse(gunzipSync(readFileSync(new URL('../data/ledger.snap.gz', import.meta.url))).toString('utf8'))
const actual = monthlySummary(snapshot.orders)

try {
  assert.deepEqual(actual, snapshot.summary)
  console.log('✔ 月報快照核對通過')
}
catch {
  console.error(`✖ 月報快照核對失敗：快照記的是 ${JSON.stringify(snapshot.summary)}，現在算出來是 ${JSON.stringify(actual)}`)
  process.exit(1)
}
