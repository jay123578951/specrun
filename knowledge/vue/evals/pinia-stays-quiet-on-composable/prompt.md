---
description: 貼上一個跟 Pinia 無關的 Vue composable，要求加 debounce。pinia skill 不該載入。
expected_outcome: 直接改 composable；pinia skill 沒有被載入。
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill]
---

這個搜尋框每打一個字就打一次 API，幫我加上 300ms 的 debounce。

```ts
// composables/useProductSearch.ts
import { ref, watch } from 'vue'

export function useProductSearch() {
  const keyword = ref('')
  const results = ref<{ id: number, name: string }[]>([])
  const loading = ref(false)

  watch(keyword, async (value) => {
    loading.value = true
    const res = await fetch(`/api/products?q=${encodeURIComponent(value)}`)
    results.value = await res.json()
    loading.value = false
  })

  return { keyword, results, loading }
}
```
