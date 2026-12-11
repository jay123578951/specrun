---
description: 把 pinia 從 3 升到 4，問 package.json 要多加哪些相依套件。這是 v4 才有的事，model 不裝 plugin 答不出來。pinia skill 應該載入。
expected_outcome: 講出 v4 起 @vue/devtools-api 是必裝的 peer dependency，要自己加進專案。
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

我們的專案用 yarn，準備把 pinia 從 3 升到 4。`package.json` 的相依套件除了改 pinia 的版本以外，還有沒有 v4 才多出來、要自己加的？直接告訴我要加什麼。

```json
{
  "dependencies": {
    "pinia": "^3.0.4",
    "vue": "^3.5.13"
  }
}
```
