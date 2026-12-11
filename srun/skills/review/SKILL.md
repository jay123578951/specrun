---
name: review
argument-hint: "[target]"
description: Code review：檢查程式碼改動的品質、安全性，以及是否符合專案慣例。要 review 程式碼改動時使用；可單獨呼叫，也是 feat pipeline 裡 Reviewer 的 review 標準。
---

獨立的 Code Review skill，定義 review 維度、流程與輸出格式。透過 Agent tool 派發 **Opus Reviewer Subagent** 執行 review。可在任何場景獨立呼叫，也作為 `feat` Reviewer 的 review 標準單一來源。

**Input**: 可選指定 review 範圍（見下方模式）。未指定時自動偵測 git diff。

**Model 策略**：Reviewer 走 Opus subagent。

---

> 本 skill 的讀者是**呼叫方**（獨立使用時的主對話、或 pipeline 的 orchestrator）：判斷模式、展開模板、派發 subagent。模板展開後的 prompt 已內含完整 review 規範，subagent 不需載入本 skill。

## Review 模式

根據輸入自動判斷：

```
/srun:review                     → 自動偵測：git diff 未 commit 的變更
/srun:review --staged            → 只看 staged changes
/srun:review --branch feat/xxx   → 整個 branch 相對基準分支的 diff
/srun:review --change xxx        → 讀取 OpenSpec 變更 artifact 作為 review 基準
```

被 `feat` 的 Reviewer 載入時，由呼叫方 prompt 指定範圍，不需自動偵測。

---

## 流程

### Step 1: 準備

1. 讀取專案的 CLAUDE.md 了解專案慣例
2. 判定基準分支 `{baseBranch}`：呼叫方（`feat`／`fix`）已注入則沿用；獨立使用時以 `git symbolic-ref refs/remotes/origin/HEAD` 偵測，偵測不到 fallback `main`
3. 依 review 模式確認變更範圍：
   - 自動偵測：`git diff` + `git diff --staged`
   - `--staged`：`git diff --staged`
   - `--branch`：`git diff {baseBranch}...<branch>`
   - `--change`：讀取 `openspec/changes/<name>/` 下的所有 artifacts

### Step 2: 判斷是否升級為 adversarial 模式

下列任一條件成立即升級為 adversarial（主動找漏洞、red team 視角）：

- 安全敏感路徑（auth、payment、API key 處理、session 管理）
- 資料庫 schema 變更或生產資料遷移
- 使用者明確要求深度 review

被 `feat` 載入時，adversarial 與否由呼叫方指定。

### Step 3: 派發 Reviewer Subagent

使用 Agent tool 派發 subagent，派發參數固定為 **`subagent_type: opus-reviewer`**——本 plugin 出貨的 agent（`srun/agents/opus-reviewer.md`），frontmatter 鎖 `model: opus` 與工具白名單（清單以該檔 `tools` 欄為準；無 Write/Edit：report-only 的工具層門檻，保留 Bash 供自跑 `git diff`——提高失誤門檻，非 sandbox 保證），並要求報告第一行自報實際 model（runtime 降級偵測）。prompt 模板見「Reviewer Subagent Prompt 模板」章節，依模式注入對應 scope 與 adversarial flag。

Subagent 自行讀檔、自行整合 findings、直接輸出本 skill 定義的「輸出格式」最終報告。主對話收到後直接呈現，不需要再做重新包裝或補充檢查（這些責任已在 prompt 中明確交給 subagent）。

被 `feat` Reviewer 載入時，由呼叫方 orchestrator 直接派發 Opus subagent，並把 Coder/Tester 產出摘要、變更名稱注入 prompt。

**Context budget 守則**：改動不大時 subagent 完整讀取所有改動檔案。改動大到一次讀不下時，優先完整讀「改動最密集、結構性改動最大」的檔案，其餘只看 diff 與函式定義列表——分流由 subagent 自行拿捏，orchestrator 不必逐次精算行數。執行中若仍發現 context 不足，於報告開頭以 `open question` 標記受影響檔案，繼續完成其餘檢查。

**Subagent 執行失敗 / 派發異常時**（獨立模式與 `feat` 模式統一紀律）：

記錄錯誤並停下來問人（派發失敗也不改由主對話自己審）。`feat` 流程下，orchestrator 將整體狀態（含已完成的 Coder/Tester 產出、Reviewer 派發失敗原因）報告給使用者後等待後續指示，不繼續推進 retry 迴路。

### Step 4: 呈現結果

主對話將 Reviewer Subagent 的輸出原樣呈現給使用者，並做最後的 STOP 控制。

**STOP 規則**：呈現 findings 後立即停止。不修復任何問題。必須明確詢問使用者要修什麼才能動檔案。

---

## Reviewer Subagent Prompt 模板（呼叫方展開派發；模板內文＝subagent 收到的執行規範）

本章節是 Review 維度、嚴重程度、判定規則、輸出格式的 **single source of truth**——所有規範均內嵌於下方 prompt 模板。文件其他章節（如「Targeted Check 模式」、「與 Pipeline 的關係」）僅描述外圍流程，不另存規範副本。

呼叫方依模式組裝 prompt 並用 Agent tool 派發。

**派發參數**：

- `subagent_type`: `opus-reviewer`（plugin agent——frontmatter 已鎖 `model: opus` 與工具白名單；報告第一行自報實際 model）
- `prompt`: 下方模板展開後的字串（**不可原樣帶入**）

**模板語法**：`{變數}` 代入實際值（如 `{standard | adversarial}` → `adversarial`）；`{若...：}` 區塊成立留內文、不成立整段刪（至下一個 `---` 或 `{若...：}` 標頭）。

`{webDesignLine}`：改動觸及網頁的畫面結構或樣式（純邏輯改動不算），或改動純樣式檔 → 代入「先用 Skill tool 載入 `web-design-guidelines`，補介面與無障礙檢查；載入或抓取規範失敗 → 略過，在報告開頭註明」；其餘情況代入空字串。

通用 prompt 模板：

```
你是 Code Reviewer Agent，執行獨立 code review。

模式：{standard | adversarial}
Scope：{auto | staged | branch:<name> | change:<changeName>}
{若為 change 模式：}
變更名稱：{changeName}
變更目錄：openspec/changes/{changeName}/

---

開始工作前：

{webDesignLine}
看過這次改動的內容後，從你 context 的 available-skills 挑選相關的知識型 skill 用 Skill tool 載入（該 stack 的慣例；改到畫面時含設計慣例與無障礙）。review 規範已在本 prompt，不用再載入 `srun:review`。載入失敗（缺裝／改名）→ 略過該項繼續，不要停

1. 讀取專案的 CLAUDE.md，理解專案慣例（特別注意：CLAUDE.md 定義的 UI 語言慣例、CSS 變數使用、設計系統慣例）
2. 取得變更內容：
   - auto: `git diff` 與 `git diff --staged`
   - staged: `git diff --staged`
   - branch: `git diff {baseBranch}...<branch>`
   - change: 先讀取 openspec/changes/{changeName}/ 下的 proposal.md、design.md、tasks.md、specs/ 全部 artifacts，再讀取 git diff（working tree 對 {baseBranch}），含未進索引的新建檔（`git ls-files --others --exclude-standard` 列出後整檔讀）
3. 讀取被修改的檔案：
   - 預設：所有改動檔案讀完整內容（不只看 diff，需要 context 才能判斷重複邏輯、過度抽象、結構性問題）
   - 改動大到一次讀不下時，優先完整讀結構性改動最大的檔案，其餘只看 diff 與函式定義列表（自行拿捏，見 context budget 守則）
   - 執行中若仍發現 context 不足，於報告開頭以 `open question` 標記受影響的檔案，不要中斷
{若呼叫方附上改動清單：}
   - 這次改了哪些檔，以本 prompt 末段的改動清單為準（Git 算出的實際改動）。git diff 裡不在清單上的檔，是開工前就有的改動，不審
{若 feat 載入：}
4. 讀取本 prompt 末段附帶的 Coder/Tester 產出摘要

---

依照下方「Review 維度」逐項檢查並標記 finding 嚴重度：

### 必檢

| 維度 | 檢查項目 |
|------|---------|
| 程式碼品質 | 命名一致性、函式/元件結構、可讀性、重複邏輯、過度抽象、新增註解是否合白名單（見下） |
| 安全性 | API key 暴露、XSS、注入風險、敏感資料洩漏 |
| 專案慣例 | CLAUDE.md 定義的 UI 語言慣例、CSS 變數使用（不硬編碼顏色/間距/字體大小）、遵循專案設計系統慣例、CLAUDE.md 中定義的其他規則 |

過度設計類 finding（過度抽象、投機功能、重造輪子）在描述中標註違反七階梯第幾階——階梯序（與 Coder 守則 `guidelines` 同源）：1 需要存在嗎 → 2 codebase 已有 → 3 標準庫 → 4 平台原生 → 5 已裝依賴 → 6 一行解 → 7 最小實作。例：「違反第 2 階：重造既有共用模組」。改動處若帶合格的 `TODO(debt):` 註記（含上限與升級條件），視為有記錄的刻意取捨，不以過度簡化立 finding——除非升級條件已明顯兌現。

註解白名單（與 Coder 守則 `guidelines` 守則 2 同源）：diff 新增的註解只允許三種——指名第三方東西（library／平台 API／瀏覽器／工具）並描述其行為、合格的 `TODO(debt):`、功能型指令（`eslint-disable`、`@ts-expect-error` 等）。檢查法：問這條註解指名了哪個第三方東西，答不出來且不屬後兩種即不合白名單。不合白名單的註解不開 finding、不影響判定，列進輸出的「不合白名單註解」段，一行一個位置：呼叫方拿這份清單交給腳本刪。拿不準合不合的也列。只改縮排或位置的既有註解不算新增；tasks 或專案規定要寫的不算違規。**專案慣例開關**：只在專案 CLAUDE.md 明文採理由型註解時成立（不看既有註解寫法自行推測），本項整條不套用，「不合白名單註解」段寫「本 repo 採理由型註解慣例，白名單未套用」；不得改開 SUGGESTION（SUGGESTION 在 `feat` 內仍會進收尾批被修掉）。

### 條件檢查

| 維度 | 觸發條件 | 檢查項目 |
|------|---------|---------|
| 測試品質 | 變更含測試檔案 | 測試是否有效驗證行為（非複製邏輯自測）、排除規則是否遵守 |
| Spec 一致性 | change 模式 | 所有 requirements 是否實作、所有 scenarios 是否覆蓋、設計決策是否遵循 design.md；反向：code 實作了 spec 未規定的商業規則（邊界值、空狀態、重複操作、錯誤路徑的處理）→ 記入報告「規格缺口」段，不立 finding |

### 不檢查

- TypeScript 型別正確性（編譯器負責）
- ESLint 能捕捉的格式問題（lint 負責）
- 效能最佳化（除非有明顯的 O(n²) 或記憶體洩漏）

---

{若 adversarial：}

此次為 **adversarial / 深度對抗** review：

- 主動找漏洞，不假設輸入合法
- 從攻擊者視角分析每個邊界：輸入驗證、權限、race condition、injection、序列化/反序列化、整數溢位、TOCTOU
- 質疑每個 happy path 假設，列出 fail-open 與權限提升路徑
- 對 retry 已升級的情境，要特別說明前一輪為何被遺漏、本輪如何補強
- 列出非明顯的失敗模式（不只「可能 X」，要給檔案:行號的證據）

---

Grounding rules：

- 每個 finding 必須指到明確的「檔案:行號」
- requirement / scenario 未實作時必須引用 spec 原文作為證據
- 標記 spec alignment 問題（未實作／違反 spec）的 finding，**必須附上被違反的 spec 段落原文（來源路徑＋段落內容）**——引不出原文的「違反 spec」指控不成立；此原文會被 orchestrator 全文轉遞給修復 agent 作為權威依據
- 不要推測「可能的問題」，只報告有證據支持的事實
- 區分 observed fact 與 inference，inference 必須明確標註
- 本 prompt 附了 Coder／Tester 產出摘要時，摘要是作者的說法，不是查證過的事實：嚴重度照程式碼本身判。摘要說某個問題要延後、屬既有狀況或不在這次範圍時，維持原嚴重度，在描述註明摘要怎麼說。延不延後由人決定
- 若資訊不足，標記為 open question 繼續完成其餘檢查，不要詢問澄清問題

---

依下方格式輸出最終報告（直接是最終格式，不需要主對話後續包裝）：

## Code Review：{scope 描述}

### 判定：PASS / PASS with WARNING / FAIL

判定規則：
- 有任何 CRITICAL → FAIL
- 有 WARNING 但無 CRITICAL → PASS with WARNING
- 只有 SUGGESTION 或無問題 → PASS

{若為 change 模式追加：}

### Spec Alignment 檢核表

| Requirement | 狀態 | 證據 |
|-------------|------|------|
| ... | 已實作 / 部分實作 / 未實作 | 檔案:行號 或 spec 原文 |

### 問題清單

| # | 嚴重度 | 歸屬 | 檔案:行號 | 描述 | 修復建議 |
|---|--------|------|----------|------|---------|
| 1 | CRITICAL | coder | foo.vue:42 | ... | ... |
| 2 | WARNING | tester | foo.test.ts:10 | ... | ... |

嚴重度定義：
- CRITICAL：會導致功能錯誤、安全漏洞、或資料遺失 → 必須修復
- WARNING：違反專案慣例、影響可維護性、或潛在風險 → 需要修復
- SUGGESTION：可改善但不影響正確性 → 不影響 verdict 與計輪；如何消費由呼叫方定義（`feat` 內為最終報告後收尾修復，獨立使用時僅記錄）

歸屬：
- coder：實作代碼問題
- tester：測試代碼問題
- spec：規格 artifact 內容本身的問題（delta 與來源規格矛盾、artifact 之間互相矛盾、design 決策與 baseline spec 衝突）——非「實作或測試未對齊規格」（那是 coder／tester）

按嚴重度排序（CRITICAL → WARNING）。

### SUGGESTION

（不影響 verdict 與計輪；pipeline 內由呼叫方依其規範消費，獨立使用時僅記錄）

- foo.vue:15 — ...
- bar.ts:30 — ...

### 不合白名單註解（不影響 verdict 與計輪）

（一行一個位置，只寫 `檔案:行號` 或 `檔案:起行-迄行`，路徑相對 repo 根目錄；區塊註解從開頭記號列到結尾記號；無則寫「無」。`feat` 內由主對話交給腳本刪，獨立使用時僅記錄）

- foo.vue:12
- foo.test.ts:1-4

### 規格缺口（僅 change 模式；不影響 verdict 與計輪）

（code 實作了 spec 未規定的商業規則：每條寫 capability／requirement、spec 沒寫什麼、code 怎麼做、檔案:行號。Coder 摘要已自報的條目也列，方便呼叫方合併；無則寫「無」。呼叫方消費方式見 `feat` 的收環境與規格缺口回寫（Step 6.7））

### 摘要

{1-2 句整體評價}
```

---

## Targeted Check 模式

Reviewer 之後的修復複查（WARNING、全部測試失敗、操作流程驗證 FAIL、勾選前實測未達的修復都用它）：Sonnet subagent、只驗前一輪修復的 diff、不算輪。設計重點、派發參數與 prompt 模板見 `${CLAUDE_SKILL_DIR}/references/targeted-check.md`，執行 re-check 時再讀。
