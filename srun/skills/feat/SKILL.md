---
name: feat
argument-hint: "[change-name]"
description: 完整 Pipeline：實作完整功能、改變模組邊界的重構（抽出共用介面、調整依賴方向）、架構變更，或需要 spec 記錄的變更時使用；需 spec 記錄＝新增 API/元件（介面契約本身即規格，與行為簡繁無關）、行為值得規格化、決策收斂成本高（分支彼此相依，一題的答案會改變另一題的選項）、需拆批。決策已在對話收斂且不動模組邊界的小改動改用 fix。
---

完整版 Agent Pipeline，適用於需要設計決策的完整功能（新功能、改變模組邊界的重構、架構變更）。透過 OpenSpec 變更 artifact 驅動，派發三個專職 agent 分工執行。

小改動請改用 `/srun:fix`（輕量版）。

**Input**: 可選指定變更名稱（e.g., `/srun:feat add-auth`）。未指定時從對話推斷或提示選擇。

---

## 流程總覽

各關的觸發條件與參數判定寫在各關內文，這裡只列順序與去向。本檔提到某一關時寫「名字（Step N）」，名字以下表為準。

```
Step 1      選擇變更
Step 2      確認規格文件
Step 2.5    開工作分支
Step 3      分批與判定 Coder model
Step 4      Coder 實作（sonnet／opus）
Step 5      Tester 補測試（sonnet）                  失敗 → Retry 迴路
            分批時每批跑 Coder 實作 → Tester 補測試，全部批次跑完才進 Reviewer
Step 6      Reviewer（opus-reviewer）               有待修項 → Retry 迴路，直到這關修完
Step 6.3    全部測試（主對話自跑，只跑一次）          失敗 → Retry 迴路
Step 6.5    操作流程驗證（sonnet，觸及 UI/流程才跑）  FAIL → Retry 迴路
Step 6.7    收環境與規格缺口回寫（主對話自做）
Step 7      實測與報告：勾選前實測、retro 記錄、報告 → 交人工驗收
            實測發現實作未達 → Retry 迴路
```

**測試分工**：派出去的 agent（Coder、Tester、修復）只跑自己任務的相關測試。全部測試一個 run 只跑一次，由主對話在 Reviewer 這關修完後跑（Step 6.3）。之後任何一關改了 code，修復 agent 只跑相關測試，再從操作流程驗證往後重走，見 Retry 迴路的「從操作流程驗證往後重走」。

### 過關說明（每過一關寫一行）

從派第一個 Coder 起，每一關結束、下一關開始之前，先在對話寫一行這關的結果和下一關，再動手。下一關要派 agent 時，派發參數接在同一行後面，寫完再呼叫 Agent tool。長流程跑到一半，要能從這些行找回現在在哪一關。

- 格式：`✓ 這關結果 → 下一關`，失敗用 `✗`。下一關照這關內文的「下一步」寫，關卡用本檔的名字
- 派發參數只寫靠條件判斷決定的，每個附理由，理由要對應本檔的條件原文：
  - Coder 首派：model 與理由；本批 task 範圍；有交做法檔時寫哪一份與理由
  - Reviewer：adversarial 與理由；是否載入 `web-design-guidelines` 與理由
  - 操作流程驗證：跑或不跑與理由（含強制例外）；帶哪些走法交接檔。判定不跑也要寫
  - 修復派發：開發中寫這件事第幾次交到 Reviewer（Coder 與 Tester 之間的來回寫「不算次數」），開發完寫完整審查第幾輪，與因此決定的 model；誰修、修哪幾項；同型位置清單有無
  - Reviewer 裁決：裁哪件事、這件事第幾次交到 Reviewer
  - Tester 首派、修復複查 的參數固定，不寫
- 進修復時，第一行底下再寫一行「修完重走：…」，列出修完要依序走的關卡：先是 Retry 表格裡這關的「修完重驗什麼」，再照正常順序走到實測與報告。之後每過一關改寫成「剩：…」，走完為止
- 範例：
  - `→ 派 Coder｜model：sonnet（無架構變更、無安全敏感路徑、design 已定案）｜批 1：T1`
  - `✓ Tester 補測試 PASS → 派 Reviewer｜adversarial：否（沒碰安全敏感路徑、無 schema 變更）｜web-design-guidelines：載入（改了表單頁）`
  - `✗ Tester 補測試（批 4）：種子案 39 存不了 → 派 Coder 修復｜不算次數 → sonnet｜修種子案 39｜同型位置：種子案 38`
  - `✗ Tester 補測試（批 4）：種子案 39 修了還是存不了 → 派 Reviewer 裁決｜這件事第 1 次交到 Reviewer`
  - `✗ Reviewer PASS with WARNING（W1、W3）→ 派 Coder 修復｜WARNING 不算輪 → sonnet｜修 W1、W3｜同型位置：無`
    `  修完重走：修復複查 → 全部測試 → 操作流程驗證 → 收環境與規格缺口回寫 → 實測與報告`
  - `✓ 修復複查 PASS → 全部測試｜剩：操作流程驗證 → 收環境與規格缺口回寫 → 實測與報告`
  - `✓ 全部測試全綠 → 派操作流程驗證｜跑（改了表單頁）｜交接檔：.claude/debug/add-auth-交接.md`
  - `✗ 操作流程驗證 FAIL（送出後沒跳轉）→ 派 Coder 修復｜開發完第 1 輪 → sonnet｜修送出後跳轉｜同型位置：無`
    `  修完重走：修復複查 → 操作流程驗證（只重走受影響流程）→ 收環境與規格缺口回寫 → 實測與報告`

使用者不會盯著跑的過程，回來時只需要知道做到哪。所以派出 agent 後這一輪結束時，在過關說明之外，用使用者看得懂的話寫兩行：現在做到哪、還剩哪幾關。要使用者驗收、判斷的內容留給完成報告。

---

## 流程

### Step 1: 選擇變更

1. 若有提供名稱，直接使用
2. 否則從對話推斷，或讀取 `openspec/changes/` 目錄列出進行中的變更讓使用者選擇
3. 宣告：「Using change: <name>」

### Step 2: 確認規格文件

確認變更目錄 `openspec/changes/<name>/` 存在，且 `tasks.md` 已產出：

- 變更目錄不存在或缺少 `tasks.md` → 提示先用規格後端產出規格文件（如 `/openspec-propose` 或 `/spectra-propose`）
- `tasks.md` 必須存在才能繼續

**起跑髒檢查（advisory，不硬擋）**：檢查 working tree——若 `openspec/` **以外**存在與本次變更無關的未 commit 修改，提醒使用者確認後再續跑（無關髒變更會混進 Coder 的 diff 與後續 gate 的檢查範圍）。`openspec/` artifacts 刻意不 commit，排除在判準外。

**`.claude/debug/` lazy cleanup（備援）**：掃 `.claude/debug/` 目錄，凡對應的 `openspec/changes/<name>/` 已不存在者（change 已歸檔或放棄）刪除其殘留檔與驗收頁資料夾；change 仍在者不刪——那可能是上次中斷要接手的線索。

### Step 2.5: 開工作分支

`{baseBranch}` ＝ 開工作分支前所在的分支（main、dev、個人長期分支皆同；接手既有 `feat/{changeName}` 時以其分岔來源為準），供 Reviewer 的 diff 基準與髒檢查用。不用 origin/HEAD 推：遠端主幹可能落後所在分支許多不相關 commit。

一律從所在分支開 `feat/{changeName}`；唯一不另開的情況是當下已在本 change 自己的 `feat/{changeName}` 上（中斷接手）。

**記下起點**：分支就位後跑 `node "${CLAUDE_SKILL_DIR}/../../scripts/change-list.mjs" start .claude/debug/{changeName}-起點.json`。之後要「這次改了哪些檔」時，一律跑同一支腳本的 `list .claude/debug/{changeName}-起點.json --reported <路徑>...` 取得改動清單，不直接用 agent 自己報的檔案清單：agent 會漏報、會報沒改成的檔。

- `--reported` 接本 run 到目前為止所有 Coder、Tester 回報改過的檔案路徑（含各批、各修復輪）。Git 看得到的檔以 Git 為準；被 gitignore、Git 看不到的檔才採信回報，清單上標「Coder 回報」
- 腳本以 Git 算出起點之後的改動，開工前就有的改動不列；被 gitignore 的敏感檔（`.env`、私鑰）內容變了也列；`openspec/`、`.claude/debug/`、`.playwright-mcp/` 不列
- 起點檔已存在就沿用（中斷接手時起點不變），所以不用先判斷是不是接手
- `list` 結束碼 2 表示切過分支或改寫過歷史，清單算不準 → 停下來問人
- 起點檔存在期間，srun 的 git hook 連主對話也會擋下會丟掉未 commit 改動的 git 指令（`git stash`、`git checkout -- .` 這類）。要看開工前的版本，照全部測試（Step 6.3）的做法另開 git worktree
- 起點檔存在期間，subagent 的 `rm`、`find -delete` 要刪到 Git 救不回來、又不是這次 run 建的東西（被 gitignore 的檔、開工前就在的未追蹤檔或未 commit 改動）時，hook 會擋下。`.claude/debug/` 的檔案由主對話在收環境時清理，其餘由 srun 的 hook 在報告後清理

### Step 3: 分批與判定 Coder model

讀取 tasks.md，以 **Task 大項（T1、T2、T3…）** 為單位評估：

- **單一大項**：整批派發給一個 Coder Agent
- **多個大項**：每個大項為一批，獨立走 Coder → Tester 流程，全部完成後再跑一次完整 Reviewer
- **大項之間有依賴關係時**（如 T2 使用 T1 產出的模組），按依賴順序串行執行
- **大項之間無依賴時**，可平行派發

依賴判斷優先從 task 描述推斷。**若無法明確判斷，預設為串行執行（保守策略）。** 只有在 orchestrator 確信無依賴時才平行派發。

不以 checkbox 數量切分，避免把同一模組的邏輯拆散到不同 agent。

**跨批 Context 注意事項**

串行執行時，後續批次的 Coder prompt 須額外包含：
- 前批產出的檔案清單：派發前跑一次改動清單（見開工作分支（Step 2.5））
- 前批 Coder 的關鍵設計決策摘要（Coder 實作輸出的第 2 項）
- 前批 Coder 回報的規格缺口（後批遇到同一情境沿用同一選擇，不各批各選）
- 前批 Tester 抓到的 Coder 錯誤類型，一行一型，沒有就不帶。只給 Coder：Tester 要獨立從 spec 推導

目的：確保後批 agent 沿用前批建立的介面與慣例，而非僅靠讀取原始碼推斷。

Retry 修復時，若修改涉及跨批共用的介面（如共用模組的回傳結構），orchestrator 應重跑受影響批次的測試。

**驗證型 task 對應到 gate**

tasks.md 中的驗證型 task（畫面走查、完整性複查、review 類項目）**不派給 Coder 實作**，它們已由 pipeline 的 gate 覆蓋：

- 對應方式：畫面走查 → 操作流程驗證；完整性／review 類 → Reviewer；測試類 → Tester
- 該 gate 綠燈後，由 orchestrator 代為勾選，並在該行註記「由 gate 覆蓋」
- 對應不到任何 gate 的驗證型 task，列入實測與報告（Step 7）的「要你親手驗的」
- 驗證型 task 就是驗收頁的驗收項目，記下編號並分兩種：對應到操作流程驗證的是「看畫面的」，其餘是「跑指令的」。驗收頁見 `srun:verify-flow` 的「驗收頁」

**做法檔判定**

每一批派 Coder 前各判一次：這一批符合下列哪幾種，都不符合就不交做法檔，符合不只一種就都交。只給 Coder，Tester、Reviewer、操作流程驗證照舊。

- 重構：行為不變，只改結構
- 效能：行為不變，要變快
- 新建：要設計新的資料結構或新的模組

有符合的就把 `${CLAUDE_SKILL_DIR}/../../playbooks/` 下對應的檔案（重構 `refactor.md`／效能 `performance.md`／新建 `new-structure.md`）的**絕對路徑**代入該批 Coder prompt 的 `{playbookPath}`，不只一份就逐一列出。同一個 change 裡各批可以不同，例如第一批抽出共用的部分（重構）、第二批只改既有頁面的文字（不交）。

**Coder Model 升級判定**

**首次**派發 Coder（Step 4）前判定 `{coderModel}`。下列任一成立、事先就可預期需要深度推理時升 `opus`，其餘維持 `sonnet`，判定保守：

- 跨模組邊界的架構變更／大型重構
- 安全敏感路徑：auth、payment、API key 處理、session 管理（與 Reviewer（Step 6）的 adversarial 判定共用這份清單）
- design.md 把較多實作方式留給 Coder 自行決定

判定結果連同理由記進實測與報告（Step 7）的 retro 條目（`guards.coderStart`）：固定詞彙 `architecture`／`security`／`design-open`，維持 `sonnet` 記 `null`。這是前置判定成效的唯一分母，記錄口徑見 `srun:retro`。

本判定只管首次派發；修復派發的 model 由「Retry 迴路」的升級規則決定。

### Step 4: Coder 實作

派發前準備：

- `{commandConventionsPath}`：代入 `${CLAUDE_SKILL_DIR}/references/command-conventions.md` 的**絕對路徑**
- `{handoffPath}`：代入 `.claude/debug/{changeName}-交接.md`
  - 串行各批共用這一個檔
  - 平行各批在檔名後加批次代號（如 `-交接-T1.md`），以免互相覆蓋
- 本 run 第一次派發前，刪掉上次 run 的交接檔：`find .claude/debug -maxdepth 1 -name '{changeName}-交接*.md' -delete`。那是上次 run 依當時程式碼寫的，不能沿用。上次 run 的驗收頁同理，一併刪：`rm -rf .claude/debug/{changeName}-驗收`

使用 Agent tool 派發 subagent（model: {coderModel}）：

```
你是 Coder Agent。

變更名稱：{changeName}
變更目錄：openspec/changes/{changeName}/
實作範圍：{taskList}（若為分批模式，僅列本批 task）

開始工作前：
1. 用 Skill tool 先載入 `srun:guidelines`（寫 code 的行為守則，務必先讀再動手）
2. 讀取專案的 CLAUDE.md 了解專案慣例
3. 讀取變更目錄下的 design.md、tasks.md 和 specs/ 下的 delta spec 檔案
4. 知道這批要改什麼之後，看你 context 的 available-skills 有沒有用得上的知識型 skill（該 stack 的開發慣例、程式碼風格、元件拆分守則等），有就用 Skill tool 載入；載入失敗（缺裝／改名）→ 略過該項繼續，不要停

{若這一批有做法檔：}
5. Read 這類任務的做法：{playbookPath}（每一份都讀、照它做，各自的「回報」一節寫進輸出第 9 項；讀不到 → 停下回報）

動手前先照 guidelines「動手前先走一遍」讀這批 task 會碰到的程式碼、對照 tasks 寫的現況，再依照指定的 task 逐項實作：
- 遵循專案設計系統與慣例
- 善用既有的共用模組與 utils
- 每完成一個 task，更新 tasks.md 的 checkbox：`- [ ]` → `- [x]`
- 允許順手撰寫自證用的測試（不強制）；正式的測試設計與稽核由 Tester 負責
- 要跑測試時只跑相關測試（這次失敗的測試，加上改動檔對應的測試），不跑全部測試：全部測試由主對話跑

完成後依序執行 lint 與 typecheck（指令選用一律依 {commandConventionsPath}；錯誤自行修復，不計 retry）

輸出（第一行自報你實際使用的 model，格式：`Coder model: <id>`；缺這行視為報告不完整）：
1. 列出你建立/修改/刪除的所有檔案路徑
2. 簡述每個 task 的關鍵設計決策（供 retry 時參考）
3. 規格缺口（必填）：依 guidelines 守則 1 回報 spec 沒交代、你自行拍板的商業規則，每條寫「所屬 capability／requirement、spec 沒寫什麼、你選了什麼、code 位置」；確認沒有就寫「無」，不可省略
4. 沒把握的註解（必填）：依 guidelines 守則 2 回報你寫了但沒把握的註解，每條寫「檔案:行號、註解原文、沒把握的原因」；確認沒有就寫「無」，不可省略
5. 走法交接（必填）：本次改到畫面時寫進 `{handoffPath}`，這裡只寫檔案位置；沒改畫面寫「無（本次未改畫面）」，不建檔。檔案已存在（前批寫的）就先讀，改寫成涵蓋所有批的整份。內容是給操作流程驗證 agent 的提示，說明怎麼走到每個驗收情況的起點，用你實作時讀過、改過的程式碼推出來：
   - 每個改到的畫面一段：從哪個畫面點進來、用什麼身分、身分在哪裡切
   - 需要特定資料的 scenario 在段落下點名用哪筆；現成資料沒有符合的，寫怎麼在畫面上做出那個狀態；連怎麼做都不知道，寫「不確定」加原因
   - 哪些操作會讓前面做好的狀態消失（身分、登入、已建立的資料都算）
6. 若有順手寫測試，列出測試檔路徑（供 Tester 稽核）
7. 順手觀察（選填）：依 guidelines 規範回報路過看到的無關死碼／可疑處，一行一項；無則省略
8. 改正的 tasks（必填）：依 guidelines 守則 1「記載與現況不符」回報你改正的 tasks 文字，每條寫「原文 → 改成什麼、依據哪段程式碼、動手前或途中發現」；確認沒有就寫「無」，不可省略
{若這一批有做法檔：}
9. 做法證據（必填）：照做法檔「回報」一節逐項寫；沒驗到的寫明原因，不可省略
```

模板語法：`{變數}` 代入實際值；`{若...：}` 區塊成立留內文、不成立整段刪。**做法證據的消費者（報告段）**：Coder 輸出第 9 項原樣寫進完成報告的證據段，不拆進「AI 自行裁決」或「規格缺口」。有交做法檔而 Coder 沒回第 9 項 → 視為報告不完整，退回補。

### Step 5: Tester 補測試

每批都派，包含只改文件、流程劇本或種子資料的批次：這時 Tester 對照 spec 查內容寫得對不對。

使用 Agent tool 派發 subagent（model: sonnet）。派發前把 `${CLAUDE_SKILL_DIR}/references/tester-conventions.md` 的**絕對路徑**代入 `{testerConventionsPath}`：

```
你是 Tester Agent，角色是**獨立稽核者**——你的價值不是「跑一遍看綠紅」，而是從 spec 獨立推導應驗證的行為，抓出這種情況：Coder 的誤解同時寫進 code 和測試，結果測試全綠，實作其實是錯的。

變更名稱：{changeName}
變更目錄：openspec/changes/{changeName}/

Coder 產出的檔案：
{coderOutputFiles}

Coder 順手寫的測試檔（第 ② 步之前禁止查看）：
{coderTestFiles，無則寫「無」}

開始工作前：
1. Read 測試撰寫守則：{testerConventionsPath}（撰寫規範、測試環境判定、排除規則、執行指令、輸出必含皆在其中；讀不到 → 停下回報）
2. 讀取專案的 CLAUDE.md，找測試慣例：測到哪一層、元件測試用哪個 helper、已知測不到的東西；專案有寫的照專案的，守則檔只管專案沒寫的
3. 讀取變更目錄下的 specs/ 目錄（了解預期行為的 scenarios）
4. 讀取變更目錄下的 design.md（了解設計意圖，使測試貼近實作決策而非僅驗表面行為）
5. 讀取上方列出的 Coder 產出/修改檔案
6. 知道這次要測什麼之後，看你 context 的 available-skills 有沒有用得上的知識型 skill（測試框架用法、該 stack 的測試慣例等），有就用 Skill tool 載入；載入失敗（缺裝／改名）→ 略過該項繼續，不要停

工作順序（依序執行，順序是為了避免被既有測試的寫法帶著走）：
① 先讀 specs/ 的 scenarios，**獨立列出應驗證行為清單**——此階段**禁止查看任何測試檔**（含 Coder 順手寫的）
② 對照既有測試（含 Coder 本輪所寫）找缺口與錯誤斷言
③ 補寫缺少的測試、修正錯誤的斷言——針對可經真實 import／掛載驗證的 scenario 撰寫，驗不到的列入無法測試清單（不硬產出，降級規則見守則檔排除規則），撰寫與執行依守則檔
④ 依守則檔跑相關測試、lint 與 typecheck 到全綠，並輸出報告。不跑全部測試：全部測試由主對話在 Reviewer 通過後統一跑

輸出：
1. 應驗證行為清單（①的產出）：每條標明對應的測試名稱，或已列入無法測試清單，不可留空
2. 守則檔「輸出必含」列出的各項
```

**下一步**：

- 測試通過 → 分批時還有下一批，回 Coder 實作（Step 4）派下一批；全部批次跑完 → Reviewer（Step 6）
- 測試失敗 → 進入 Retry 迴路（見下方）

### Step 6: Reviewer（Opus subagent）

**Adversarial 模式判斷**

**首次**派發 Reviewer 前，下列任一條件成立則設 `{adversarial}` 為 `true`，否則為 `false`：

- 改動觸及安全敏感路徑（清單同分批與判定 Coder model（Step 3）的升級判定）
- 改動含資料庫 schema 變更或生產資料遷移

之後重派 Reviewer（含裁決）沿用首派的判定。

使用 Agent tool 派發 subagent，派發參數固定為 **`subagent_type: opus-reviewer`**（本 plugin 出貨的 agent：frontmatter 鎖 `model: opus` 與工具白名單——有 Bash 供自跑 `git diff`、無 Write/Edit 的 report-only 門檻；報告第一行自報實際 model 作 runtime 降級偵測）。

prompt 由 orchestrator 依 `srun:review` 的「Reviewer Subagent Prompt 模板」展開（展開規則與 context budget 守則皆見該 skill）——展開後的 prompt 已內含完整 review 標準與輸出格式，subagent 不需另行載入 `srun:review`：

- Scope 代入 `change:{changeName}` 模式；`{adversarial}` 依上方判定代入；`{webDesignLine}` 依 `srun:review` 模板語法段的條件代入
- 「{若 feat 載入：}」條件區塊成立：prompt 末段附上改動清單（派發前跑一次，見開工作分支（Step 2.5））、Coder 產出摘要（設計決策＋規格缺口）與 Tester 產出摘要（測試檔案＋測試結果）

Subagent 直接輸出最終格式的 review 報告，orchestrator 不再做後續包裝或補檢；只負責呈現給使用者並依判定進入 retry 迴路或下一步。

**Subagent 派發失敗時**：記錄錯誤並停下來問人。派發失敗也不改由主對話自己審。

**刪不合白名單的註解**（主對話跑腳本，不派 agent）：Reviewer 或修復複查的報告「不合白名單註解」段有位置時，先跑 `node "${CLAUDE_SKILL_DIR}/../../scripts/strip-comments.mjs" <位置>...`，同一檔的位置一次給完，再做其他事。腳本只刪整行都是註解的行，所以刪掉的部分不派修復複查；對被刪到的檔跑一次 scoped lint，紅了由主對話改。腳本印「沒刪」的位置由主對話自己處理：是功能型指令或債務註記就留著，其餘改掉，照 Retry 迴路「主對話自己改的檔也過修復複查」走。註解不進修復派發。刪了幾處記下來，完成報告要用。

**下一步**：

- PASS 且沒有任何 WARNING／SUGGESTION → 全部測試（Step 6.3）
- FAIL，或 PASS 但有 WARNING／SUGGESTION → 進入 Retry 迴路（見下方），這關修完後同樣進全部測試

### Step 6.3: 全部測試（主對話自跑，不派 agent）

Reviewer 這關修完後，主對話自己跑一次全部測試。本 run 只在這裡跑全部測試：前面的 agent 只跑相關測試，跨模組的回歸在這裡才抓得到；之後的修改只跑相關測試，例外見 Retry 迴路的「從操作流程驗證往後重走」。

什麼時候起跑，看的是全部測試的結果會不會建立在最終的程式上：

- Reviewer 這關還沒修完的項目，指到的檔案只有規格文件或說明文字，而且沒有測試把這些檔當文字讀（找法見測試守則檔「相關測試怎麼挑」）→ 可以先在背景起跑，不用等修復與修復複查回來
- 還沒修完的項目會動到程式、測試或設定檔 → 等這關修完再跑
- 先起跑之後才交回的修復，實際改到的檔超出上面的範圍 → 照 Retry 共用檔的「全部測試只跑一次」判斷要不要再跑

- 指令選用依 `${CLAUDE_SKILL_DIR}/references/command-conventions.md`
- 用 Bash 的背景執行跑，輸出和 exit code 都寫進 `.claude/debug/full-test-{timestamp}.log`（指令結尾接 `; echo "exit=$?" >> 該檔`）：全部測試可能跑超過單次指令的等待上限，背景跑完會自動通知
- 跑完只從檔案讀需要的部分：綠燈讀結尾摘要，紅燈抓失敗的測試名稱和錯誤訊息，不把整份結果帶進對話
- 判斷全綠看 exit code：用例全過但 exit code 不是 0，也算失敗

**下一步**：

- 全綠，或失敗全部判定為不穩定、預期內或既有失敗 → 依操作流程驗證（Step 6.5）的觸發判斷：要跑 → 操作流程驗證；不跑 → 收環境與規格缺口回寫（Step 6.7）
- 有這次弄壞的失敗 → 進入 Retry 迴路（見下方）

**有失敗時，先分清楚是不是這次弄壞的**（主對話自做，不動目前的工作目錄，不用 stash）：

1. 失敗的測試檔在目前分支單獨重跑一次。過了的標為不穩定，不往下比對
2. 這次 change 的 tasks 逐條寫明「這次一定會紅」的測試，算預期內，不往下比對
3. 其餘的測試檔，用 `git worktree` 另開臨時目錄跑一次，版本是 `git merge-base {baseBranch} HEAD`。已有同版本的目錄就沿用，依賴沒裝就裝；跑完刪掉自己開的臨時目錄
4. 逐條比對測試名稱與失敗原因：

| 基準版本的結果 | 判定 |
|---------------|------|
| 同一條失敗，原因也相同 | 既有失敗：不修，列進完成報告的「既有失敗」 |
| 通過 | 這次弄壞的：進 Retry 迴路 |
| 同一條失敗，原因不同 | 無法確定跟這次無關：進 Retry 迴路 |

判定要有實跑結果。基準版本跑不起來 → 停下來問人。

### Step 6.5: 操作流程驗證（Sonnet subagent，觸及 UI/流程時才跑）

**觸發判斷**：

- 改動觸及使用者流程（畫面結構、頁面／路由、互動）→ 派發
- 純後端、純邏輯、純樣式改動 → 跳過（樣式驗不出流程斷裂，UI/UX 面向由 Reviewer 把關）
- **強制例外**：Tester 的「無法測試的模組清單」有模組被頁面使用時，即使是純邏輯改動也**強制派發**，並把受影響頁面清單注入 prompt 做 targeted 驗證，讓 Tester 的警訊有人接（怎麼確認模組被哪些頁面使用，自行判斷）

**先後順序**：本步驟永遠最後才跑，驗的必須是最終 code。

- 本步驟要等 Reviewer 這關修完（含 WARNING 修復批、SUGGESTION 收尾批與其 修復複查 通過）、全部測試這關過了（全綠，或這次弄壞的失敗已修好）才派發
- 本步驟 FAIL 的修復，以及本步驟 PASS 之後又改了 code，都照 Retry 迴路的「從操作流程驗證往後重走」重驗；之前的 PASS 不算數

**前置（固定流程）**：

1. orchestrator 自己起一個驗證專用 dev server：
   - 不接手使用者既有的實例：長跑中的舊實例會報假 PASS
   - 起法每個專案固定一套、跨 run 沿用，記在 `openspec/config.yaml`：port、啟動指令、要帶的環境變數、接哪個資料來源、怎麼登入。port 要固定是因為 playwright 記住的登入狀態跟著網址走，換 port 登入就掉
   - 檔案裡沒記、或照著起卻失敗：起成功之後把實際用的起法寫回去
   - 起完以啟動 log 或 lsof 確認實際監聽的 port：get-port 類工具在 port 被占時會靜默改聽別的 port
   - 記下 PID
   - 這次要留驗收證據時，把實際網址記一筆，驗收頁會列在最上面給人複測用：`node "${CLAUDE_SKILL_DIR}/../../scripts/evidence-page.mjs" env .claude/debug/{changeName}-驗收 --url '<實際網址>'`
2. 用 playwright 開入口頁看落點：browser_navigate 到入口路徑、browser_snapshot。落在登入頁即有登入牆。
3. 有登入牆時停下來只說一句「已開好登入頁，請在這個 playwright 視窗登入，好了跟我說」，不索取帳密；使用者回覆後再開一次入口頁確認已進到 app 內部。登入本身是被測流程時才需要測試帳號。
4. 派發 subagent，注入實際 URL。server 留到收環境與規格缺口回寫（Step 6.7）進場才收，FAIL 修復後的 re-run 直接沿用；瀏覽器閒置 10 分鐘會自己關，下次操作自動重開。

使用 Agent tool 派發 subagent，固定 **`subagent_type: general-purpose` + `model: sonnet`**。載入 `srun:verify-flow` skill，由其 subagent prompt 模板驅動。orchestrator 注入：

- 變更名稱
- app URL／啟動方式
- 驗收依據：`openspec/changes/{changeName}/specs/`
- 已知的重點元件／位置
- 走法交接：Coder 回報的所有交接檔位置；都是「無」就不給
- 驗收證據：證據資料夾 `.claude/debug/{changeName}-驗收`、驗收頁腳本 `${CLAUDE_SKILL_DIR}/../../scripts/evidence-page.mjs` 的絕對路徑、看畫面的驗收項目（編號與 tasks.md 原文，沒有寫「無」）。重走時只給要重走的那幾項
- 必要時的已驗證入口或測試帳密

判準、輸出格式、preflight、登入牆與反 rabbit-hole 規則皆見 `verify-flow` skill，此處不重複。

**verdict 分支**：

- **PASS** → 驗證報告有「沒驗到的情境」就先照下方接手；沒有或接手完 → 收環境與規格缺口回寫（Step 6.7）
- **FAIL**（流程斷 / console error / spec 明文元件或位置不成立；判 FAIL 前 agent 已依 `verify-flow` 做過重現確認）→ 進 Retry 迴路回 Coder 修（見下方）
- **BLOCKED**（不計 retry）：
  - **工具未就緒**（playwright MCP server 沒起 / 瀏覽器工具載不到）→ **跳過本步、退回純人工驗收**：報告開頭那行寫「操作流程驗證沒跑（瀏覽器工具沒就緒）」，「要你親手驗的」寫「整個流程沒有自動點過，請從頭點一遍」。**不當 FAIL**（別打回 Coder）、**不靜默放行**，不阻斷交付
  - **環境**（dev server / seed data / 連不上）或 **登入牆**（缺測試帳號 / 第三方 OAuth / SSO / CAPTCHA / 2FA / 魔術連結）→ 停下來問人

不論 verdict，驗證報告的下列兩段都不打回 Coder、不計 retry，原樣帶進實測與報告（Step 7）的「要你親手驗的」：

- **flaky**：一次性錯誤、重現不出
- **待人確認**：走到了也看到了，但算不算壞判斷不了

**沒驗到的情境照原因接手**：能在流程裡驗到的，不留給人。接手都不算次數；verdict 是 FAIL 時，跟 FAIL 的修復併在同一次派發。

| 原因 | 誰接手 | 之後 |
|------|--------|------|
| 示範資料缺情境 | 驗證 dev server 接的示範資料放在這個 repo 裡 → 派 Coder 補資料（修復派發，附這幾條情境與驗證報告寫的缺什麼）。資料在 repo 外（真實後端、外部資料庫）→ 不派，列進「要你親手驗的」 | 修復複查通過後，操作流程驗證只重走這幾條。補過一次還是走不到 → 列進「要你親手驗的」 |
| 錯誤路徑做不出、工具能力不足 | 派 Tester（修復派發，附這幾條情境）：既有測試驗到的回報測試名稱，沒驗到的補寫，測試也驗不到的列入無法測試清單 | 修復複查通過即可，畫面沒變不重走操作流程驗證。Tester 列入無法測試清單的 → 列進「要你親手驗的」 |

**Subagent 派發失敗時**：判為 BLOCKED（工具未就緒），跳過本步、退回人工驗收。派發失敗也不改由主對話自己驗。

### Step 6.7: 收環境與規格缺口回寫（主對話自做，不派 agent）

**進場先收驗證環境**，照這個順序：先用 playwright 的 browser_close 關掉驗證瀏覽器，再用操作流程驗證前置記下的 PID 關掉自己起的 dev server（不比對程序名），最後刪除 playwright 的輸出資料夾 `.claude/debug/playwright-mcp/`（截圖、console log、頁面快照都在這裡）；此後沒有步驟再驗畫面。

**規格缺口回寫**：彙整本次 run 所有批次 Coder 回報的「規格缺口」與 Reviewer 報告「規格缺口」段的條目（同一情境只留一份），寫進本 change 的 delta spec。

- 缺口為零 → 跳過，報告不列這段
- 路徑與格式從後端 CLI 讀（openspec 與 spectra 同名：`<cli> instructions specs --change {changeName} --json`），不自己猜；寫完跑 `<cli> validate {changeName}`
- 只寫 delta spec，不動主規格：合併由驗收通過後的收尾指令照舊處理

### Step 7: 實測與報告

**勾選前實測**：報告前，逐條實測 tasks.md 與 design.md 裡的判準，對照後才勾。

- 要實測的判準：
  - 量化判準（條目數、指標數）
  - 「全綠」「無 diff」類判準
  - 分批與判定 Coder model（Step 3）對應到 gate、由 orchestrator 代勾的項目
- 實測與判準對不上時：
  - 判準本身寫錯，且正確值唯一明確 → 對正 artifact 後勾
  - 判準沒錯，實作未達 → orchestrator 判斷要補什麼、派 Coder 修，修完照 Retry 迴路的「從操作流程驗證往後重走」走回這裡重新實測
  - 落差會改變驗收語意 → 問人
- 實作中途調整作法、判準沒跟著改的情況，也由這裡攔截
- 跑指令的驗收項目，實測後各記一筆：`node "${CLAUDE_SKILL_DIR}/../../scripts/evidence-page.mjs" cmd .claude/debug/{changeName}-驗收 --items <編號> --cmd "<實際跑的指令>" --result "<結果那一行>"`
- 有事列進「要你親手驗的」的驗收項目，各記一筆：`node "${CLAUDE_SKILL_DIR}/../../scripts/evidence-page.mjs" human .claude/debug/{changeName}-驗收 --items <編號> --check '<要人驗什麼、怎麼補驗>' --why '<為什麼自動檢查接不住>'`。頁面把這兩句印在那一項的區塊裡，人不用回頭翻完成報告

**retro 記錄**：先看開關檔 `~/.claude/specrun-feedback/enabled` 在不在（`test -f`）。不在就跳過這整段：不載入 `srun:retro`，報告不出現「retro」節。在才載入 `srun:retro` skill，依其記錄模式記錄本次 run。

- 記錄內容：防錯規則開關（`guards` 七欄，分別是起跑 model 與理由、首派 Reviewer 的 adversarial、升級在哪裡開與升級後過沒過、修復複查 次數與 FAIL 數、停下問人時人的裁決、Coder／Reviewer 自報的 model id）、事件與統計，append 進全域收件匣
- 開關取值回頭看本 run 的實際派發參數與 gate 結果，不憑記憶
- `usage` 欄跑該 skill 指定的統計腳本取得（傳選擇變更（Step 1）宣告的時間作 `--since`）
- 報告的「retro」節照該 skill「從 feat／fix 呼叫」的回顯規則：只有歸檔提醒或記錄失敗時出現。開關表、事件表、條目格式、回顯與提醒以該 skill 為單一來源，此處不複製
- append 失敗不阻斷報告

**寫完整報告**：用 Write 把完整的完成報告寫到 `.claude/debug/{changeName}-驗收/完成報告.md`（格式見「輸出格式」）。使用者驗收時看的就是這一份：難讀的段落由下一步的腳本排進驗收頁，對話只留摘要。開頭一行講結果，接著 1 到 3 行講這次做出了什麼，其餘各段有內容才出現，沒有就整段省略、不寫「無」。各段的來源：

- **做了什麼**：一定要寫。人驗收前要先知道這次做出了什麼，才知道要驗什麼。用使用者看得到的行為寫，對應 spec 的 requirement，例如「結帳時可以輸入折價券代碼，應付金額先打九折再扣折價券」。不列檔案、測試與實作過程：檔案在改動清單，測試結果在開頭那行，Coder 自己定的結構在證據段
- **AI 自行裁決**：AI 自己下的、使用者知道後可能會要它改回來的判斷。照規範該做的事、內部排程、做了沒差別的事不算。例如：
  - 任何階段改了使用者定的規格或驗收條件，包含上方勾選前實測時判準寫錯、自行對正 artifact 的項目
  - 各批、各修復輪 Coder 回報的「改正的 tasks」（原文 → 改成什麼）
  - 審查或複查看到、這次決定不修的問題，包含 Coder 回報不修的 SUGGESTION 與理由
  - 測試異議受理，改的是測試不是程式（附依據來源路徑）
  - Reviewer 裁決的事：開發中的裁決、異議的裁決（裁了什麼、依據哪段 spec／design）
  - Tester 缺套件、沒寫測試的模組（寫出套件名，問要不要裝）
- **規格缺口**：收環境與規格缺口回寫（Step 6.7）寫進 delta spec 的條目。畫面上看不出差別的條目不進表格，收成表格下方一行（寫法見「輸出格式」）
- **證據段**：有批次交了做法檔就一定要有，使用者驗收時要看。該批 Coder 輸出第 9 項，原樣列入；標題依做法檔而定（見「輸出格式」）。裡面寫明沒驗到的項目，同時列進「要你親手驗的」
- **要你親手驗的**：只收自動檢查接不住的事，每條寫明驗什麼、為什麼自動檢查接不住、試過什麼
  - 操作流程驗證（Step 6.5）帶來的 flaky、待人確認，以及接手後仍沒驗到的情境；工具未就緒時的整段退回
  - 分批與判定 Coder model（Step 3）對應不到任何 gate 的驗證型 task
- **沒把握的註解**：各批、各修復輪 Coder 回報的條目；後來修復時已刪掉的不列
- **順手看到的**：Coder 回報的順手觀察，原樣列入。它是情報不是待辦，不觸發任何 retry 或派發

一般修復輪的過程（哪關擋下、怎麼修好）不列，只在開頭那行寫退回修過幾輪：修復是讓程式照規格做，修的時候補上的規則已經進規格缺口，經過由 retro 記錄。

**產生驗收頁、顯示完成報告**：跑下面這一條。它把完整報告排成驗收頁、刪掉起點檔並留下記號，印出來的就是要顯示在對話裡的完成報告。

```
node "${CLAUDE_SKILL_DIR}/../../scripts/change-list.mjs" list .claude/debug/{changeName}-起點.json --reported <路徑>... \
  | node "${CLAUDE_SKILL_DIR}/../../scripts/evidence-page.mjs" build .claude/debug/{changeName}-驗收 --title {changeName} \
      --report .claude/debug/{changeName}-驗收/完成報告.md --changed-from - \
      {這次有跑操作流程驗證才加：}--tasks openspec/changes/{changeName}/tasks.md --items <全部驗收項目編號> --human <有事列進「要你親手驗的」的編號> \
  && node "${CLAUDE_SKILL_DIR}/../../scripts/change-list.mjs" finish .claude/debug/{changeName}-起點.json --session ${CLAUDE_SESSION_ID} --reported <路徑>... > /dev/null
```

- 報告裡的 `{N}` 由腳本換成改動清單的行數
- 有規格缺口、有證據段、或有驗收項目時，腳本產生頁面，印出的報告只留結果、做了什麼、頁面位置、各類有幾項、順手看到的與 retro。三者都沒有時不產生頁面，印出完整報告
- 只驗到一部分的項目也放進 `--human`，頁面會標成部分要人驗
- 腳本列出要補的東西、沒印報告時，照它列的補：缺紀錄的補驗或確認已列進「要你親手驗的」；列進 `--human` 卻沒記原因的用 `human` 補記；沒記網址的用 `env` 補記；截圖比最後一次改程式還早的，操作流程驗證只重走那幾項。補完再跑同一條
- 腳本因其他原因失敗時，跑後半段的 `finish`，把 `完成報告.md` 的內容直接顯示在對話

把腳本印出來的內容原樣顯示，不增不減。它是這一輪最後一則訊息，顯示完就結束，後面不接任何動作。srun 的 hook 看到上面留下的記號，會在報告顯示後刪掉 `.claude/debug/` 的殘留檔，並讀報告內容組出驗收題目與選項，交回主對話去問。

---

## Retry 迴路

通用規格（什麼時候停下來問人、次數怎麼算、Reviewer 裁決、升級、修復派發）見 `${CLAUDE_SKILL_DIR}/references/retry-loop.md`：任一 gate 首次失敗、或 Coder／Tester 停下回報要有人定的事時先讀。

### 修復派發 prompt 規則

- **修復派發 prompt**：spec alignment 類 finding 已依 `review` 規範附上被違反的 spec 段落原文——orchestrator **全文轉遞**，修復 agent 不必重讀 spec 檔
- **派給 Coder 的修復 prompt 一律載明**：
  - 先載入 `srun:guidelines` 行為守則再動手（同首派）
  - 不得修改測試檔（修復階段測試修改一律由 Tester 派發）
  - 判斷失敗屬測試問題 → 依「測試異議」回報並引驗收依據原文，不要自行改斷言
- **修復 prompt 一律附測試守則檔的絕對路徑**（`{testerConventionsPath}`，同 Tester 首派），Coder 與 Tester 都附。派給 Tester 的修復 prompt 另載明先 Read 它再動手（同首派）
- **修復 agent 交回前的三項檢查，測試只跑相關測試**（挑法見測試守則檔「相關測試怎麼挑」），不跑全部測試：全部測試由主對話跑。修復 prompt 一律載明這點
- **派給 Coder 的修復 prompt 附走法交接**：前一輪輸出摘要附上所有交接檔位置；回報必填一行「交接變動：無」或「交接變動：已重寫 {位置}」。修復改到走到起點的路（入口、身分、要用的資料）才算有變，有變就整份重寫該檔

### 各 gate 失敗誰修、重驗什麼

| Gate 失敗 | 誰修 | 修完重驗什麼 |
|----------|------|-------------|
| Tester 補測試（Step 5） | Coder（判斷屬測試問題 → 提出測試異議） | 三項檢查全綠即修完，**不重派 Tester**：修復後防的是機械回歸，Tester 的獨立價值在首輪設計測試。不派 修復複查：Reviewer 接著會審到這次修改 |
| Reviewer FAIL（有 CRITICAL） | 依歸屬：實作代碼 → Coder、測試代碼 → Tester；嚴重安全問題 → 直接停下來問人（認為 finding 不成立 → 提出 review 異議） | 重派 Opus Reviewer |
| Reviewer PASS with WARNING | WARNING 視為需修復；依歸屬修，**同一歸屬的所有 WARNING 合併為一個修復任務一次改完**（SUGGESTION 併入方式見下方處置；認為 finding 不成立 → 提出 review 異議） | Sonnet 修復複查（執行 `review` 的 Targeted Check 模式：只審修復 diff、驗證修復正確且未引入新問題；**不升級為 Opus 完整 review**） |
| 全部測試（Step 6.3） | Coder（判斷屬測試問題 → 提出測試異議） | 三項檢查 → Sonnet 修復複查 → 從操作流程驗證往後重走（見下方） |
| 操作流程驗證 FAIL（Step 6.5） | Coder（判 FAIL 前 agent 已依 `verify-flow` 做過重現確認） | 三項檢查 → Sonnet 修復複查 → 從操作流程驗證往後重走（見下方） |
| 實測與報告（Step 7）實測未達 | Coder（orchestrator 判斷要補什麼後派發） | 三項檢查 → Sonnet 修復複查 → 從操作流程驗證往後重走（見下方） |

歸屬 `spec`（規格 artifact 內容本身的問題，見 `review` 的歸屬定義）的 finding，FAIL 與 WARNING 同一路由：**決策級**（需推翻 design 決策或改變規格語意）屬 Reviewer 判斷不了的事 → 停下來問人，不進 Coder retry；**機械級**（殘留、漏掃、跨載體同步遺漏）→ 派 Coder 修 artifact 檔案。

**SUGGESTION 處置**：只在 Reviewer **最終報告**處理一次。有 WARNING 修復批就併入同批，沒有（PASS 乾淨）則單獨派一次收尾批；同樣走 修復複查，不影響 verdict。Coder 對會擴 scope 或推翻既定取捨的項目回報不修並附理由，其餘修完。

**修完之後**：修完、重驗通過，就照那一關自己的「下一步」走，跟一次就過一樣。

### 從操作流程驗證往後重走

Reviewer 之後的關卡（全部測試、操作流程驗證、實測與報告）改了 code：修復 agent 交回、修復複查 通過後，從操作流程驗證（Step 6.5）照正常順序往後走，一路走到實測與報告。

- 全部測試不重跑，修復 agent 跑過的相關測試就算數。例外照 Retry 共用檔的「全部測試只跑一次」：判定要重跑時，先跑全部測試（Step 6.3）再往後走，「修完重走」寫成 `修復複查 → 全部測試（改到建置設定）→ …` 這樣附上原因
- 操作流程驗證要不要跑，照它自己的觸發判斷
- 這個 run 已經跑過操作流程驗證的，只重走受影響的流程（verify-flow targeted re-run）
- 驗證環境已在收環境與規格缺口回寫（Step 6.7）收掉的，照操作流程驗證的前置重起，走到收環境那關再收
- 只改了測試檔（如測試異議受理、Tester 改斷言）：修復 agent 跑過相關測試即可，畫面沒變不重跑操作流程驗證。只改 artifact 文字：不重驗

進修復時，把展開後的路線寫進過關說明的「修完重走」。

### 測試異議

測試 FAIL 進迴路前，orchestrator 先以失敗訊息對照驗收依據原文：

- 斷言的期望值與 spec／design／tasks 原文直接衝突 → 直接改派 Tester 修測試，並在報告記明依據（來源路徑），不派 Coder
- 看不出衝突，或衝突在程式行為裡而不在文字上 → 派 Coder 修，Coder 仍可提出測試異議

Coder 判斷測試失敗原因是「測試與驗收依據不符」時（不論該測試的原作者是誰），可提出測試異議：**必須引用驗收依據原文**（spec scenario／design 段落，含來源路徑）並指出斷言不符之處，**引不出原文不受理**，乖乖修 code。主對話只檢查有沒有引原文，引了就轉給 Tester（修復階段的測試檔修改一律歸 Tester）：Tester 同意 → 改測試；Tester 不同意，同樣須引依據原文 → Reviewer 裁決（見 Retry 迴路）。

### review 異議

修復 agent（Coder 或 Tester）判斷被指派修復的 review finding 不成立時（Reviewer 誤讀程式碼、finding 與驗收依據或專案慣例衝突、建議修法會違反 spec），可提出 review 異議：**必須引用依據原文**（spec 段落／CLAUDE.md 條文，含來源路徑；或指出誤讀處的檔案:行號與實際行為），**引不出依據不受理**，乖乖修。CRITICAL 與 WARNING 的修復派發皆適用。受理後 Reviewer 裁決（見 Retry 迴路），裁「維持／撤回」：

- **撤回** → 該 finding 自修復清單移除；該輪所有待修項皆被撤回 → 該輪視為通過，不需修復複查
- **維持** → 照原 finding 修

---

## 輸出格式

### 完成

```
## srun:feat 完成：{changeName}
改了 {N} 個檔案，{M} 個測試全過，Reviewer 通過，操作流程驗證{結果}{；中間退回修過 K 輪}{；刪了 J 處不合白名單的註解}。

{做了什麼：1 到 3 行，用使用者看得到的行為寫}

### {證據段標題}
- {該批 Coder 輸出第 9 項，原樣}

### AI 自行裁決（驗收時確認你同不同意）
- {做了什麼判斷、依據或理由，一條一行}

### 規格缺口（AI 替你決定的規則；不接受的告訴我，我改程式並從 delta spec 刪掉）
| # | requirement | spec 沒寫什麼 | AI 選了什麼 | 畫面上看到什麼 | 位置 |
|---|-------------|---------------|-------------|----------------|------|

另有 {P} 條畫面上看不出差別，已寫進規格：{各條標題，頓號分隔}。完整內容在 {delta spec 路徑}。

### 既有失敗（這次沒弄壞，沒有修）
- {N} 條，分布在 {M} 個檔；判斷方式：基準版本實跑，逐條相同
- 不穩定 {K} 條：單獨重跑就過

### 要你親手驗的
- {驗什麼；為什麼自動檢查接不住；試過什麼}

### 沒把握的註解（留不留由你決定；不要的告訴我，我刪掉）
- {檔案:行號}：`{註解原文}`
  沒把握的原因：{原因}

### 順手看到的（跟這次無關，要不要處理你決定）
- {位置：看到什麼}

### retro
{依 `srun:retro`「從 feat／fix 呼叫」的回顯規則}
```

- 這是寫進 `完成報告.md` 的完整版；對話裡顯示的是腳本印出來的內容，「驗收頁」那一行由腳本加（見實測與報告（Step 7））
- 開頭那行的 `{N}`：照字面寫 `{N}`，腳本換成改動清單的行數
- 開頭那行的 `{結果}`：`通過`｜`通過（N 個情境沒驗到）`｜`不需要（這次沒改到畫面）`｜`沒跑（瀏覽器工具沒就緒）`。N 只算接手後仍列進「要你親手驗的」的情境
- `{證據段標題}`：重構寫「行為沒變的證據」、效能寫「改之前和改之後的數字」、新建寫「這次新建的結構」，多批或多份各寫一段並註明批次。沒有批次交做法檔時整段省略
- `；中間退回修過 K 輪`：K ＝開發完完整審查退回的輪數（定義見 Retry 迴路），零輪整句省略
- 規格缺口的「畫面上看到什麼」寫使用者操作時會看到的結果；看不出差別的條目不進表格，收進表格下方那一行，沒有就省略那一行
- 「做了什麼」一定要寫；開頭與「做了什麼」以外的各段有內容才出現，沒有就整段省略

### 遇到阻塞

依 `${CLAUDE_SKILL_DIR}/references/blocked-report.md` 的模板：先輸出 debug 檔 `.claude/debug/{changeName}-{timestamp}.md`（生命週期見確認規格文件（Step 2）的 lazy cleanup 與實測與報告（Step 7）的主動刪），再向使用者顯示阻塞摘要。

---

## Guardrails

- Agent tool 派發的 `description` 一律以角色開頭（Coder／Tester／Reviewer／驗證／修復複查），修復派發含「修復」或「修正」——retro 的用時統計靠它分辨每次派發是誰、首派還是修復
- 每個 agent 的 prompt 只傳變更名稱和目錄，讓 agent 自行讀取 artifacts；不在 prompt 中貼入檔案內容
- 獨立的修復任務可平行派發，**前提是修復檔案集不相交**（如 Coder 與 Tester 各修不同檔案的 WARNING）；檔案相交或無法確定 → 串行。Tester 做反向驗證會暫時改壞它測的產品檔，所以 Tester 的檔案集要算進那些產品檔；Tester 在跑時也不派操作流程驗證。平行派發時，在各 agent 的 prompt 註明另有哪個 agent 同時在改哪些檔
- Coder / Tester 派發本身失敗或中途中斷 → 以 `git status` 對照 tasks.md checkbox **對帳實際完成度**後再重派（磁碟優先，不憑對話記憶推測進度）
