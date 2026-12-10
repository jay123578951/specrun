# 入口意圖引導層：後端適配表

> **runtime SSOT 是 `scripts/intent-guidance.sh` 的注入文本**——本檔是維護用對照表，改措辭時：①改 script ②同步本表 ③拿入口考卷掃一遍，全對才放行。考卷與設計決策 doc 由維護者本機保管，不隨 repo 發佈。

## 偵測（確定性，SessionStart hook 腳本內判斷，模型不自判後端）

| 順序 | 訊號 | 後端 |
|------|------|------|
| 1 | 專案 CLAUDE.md 含 `SPECTRA:START` 標記 | spectra |
| 2 | 專案根目錄有 `openspec/` | openspec CLI |
| 3 | 皆無 | none（入口降級） |

順序不可對調，這是技術限制、不是優先級：spectra 專案的資料格式與 OpenSpec 相容、同樣帶 `openspec/` 目錄，把 openspec 那條提前會把 spectra 專案認成 openspec、指令全錯。主線是 openspec（見下方分級），spectra 排第一純粹因為它的訊號比較窄、必須先篩掉。

## 適配表（措辭單版本，說意圖；最後一步查表翻指令）

| 意圖（交界） | openspec CLI | spectra | none |
|--------------|--------------|---------|------|
| 進規格討論流程（入口，宣告制預設） | `/openspec-explore`（吻合的 change 名寫進話題） | `/spectra-discuss`［`<change 名>`］ | 跳降級選項（先問偏好工具、協助初始化） |
| change 掃描（進場前置，一個指令） | `ls openspec/changes/` | `spectra list` | — |
| 純知識查詢（直答豁免，可順路提） | 直答 | `/spectra-ask` | 直答 |
| 先診斷（入口） | 宣告唯讀調查 | 宣告唯讀調查 | 宣告唯讀調查 |
| 先收斂設計決策（交界 1，岔路） | `/srun:decisions` | `/srun:decisions` | — |
| 直接產出規格（交界 1） | `/openspec-propose` | `/spectra-propose` | — |
| 實作（交界 3，前置：人工審過 spec） | `/srun:feat` | `/srun:feat` | — |
| 規格層問題（交界 4b，岔路） | 先更新 spec 再處理 | `/spectra-ingest` | — |
| 實作層小問題（交界 4b） | `/srun:fix` | `/srun:fix` | — |
| 收尾（驗收通過） | `/openspec-sync-specs` → `/openspec-archive-change`（打包宣告一次） | `/spectra-archive`（一步） | — |
| 回顧（archive 完，順帶一句） | `/srun:retro` | `/srun:retro` | — |

分級支援：openspec CLI 是行為主線一級公民（考卷與 dogfood 全覆蓋），README 只介紹這條路，搭配的桌面畫面是 specrun（GUI 唯讀顯示同一批檔案，不產生偵測訊號、不進交界圖）；spectra 退為相容保留，行 best-effort（措辭保證正確、不主動驗證），README 不再介紹，僅偵測與交界圖續存，既有專案照跑。`spectra-debug`／`spectra-apply` 原則性不進選項（前者繞過診斷停點、後者被 `/srun:feat` 取代），escape hatch 手動可用。

## roadmap 開發項追蹤層（0.27.0，兩套後端通用）

觸發＝`intent-guidance.sh` case 後的共用區塊（確定性三態）＋強制＝`roadmap-guard.sh`（PostToolUse，matcher `Bash|Skill`）；格式與操作細節的 SSOT 是 `skills/roadmap/SKILL.md`，注入文本與 hook 提醒只寫觸發規則、一律指向該 skill。

| 磁碟狀態 | 注入 |
|----------|------|
| `openspec/roadmap/` 存在 | 四句規則（進場讀檔兼校正、切分／外溢徵詢、propose 遷出、歸檔打勾）＋開發項清單（各檔標題行枚舉） |
| `openspec/roadmap.off` 存在 | 靜默 |
| 皆無（後端存在） | 廣告一句：多段切分收斂時問一次，三選項（記錄並啟用／這次不用／這專案不用＝建 off 檔） |
| 後端 none | 靜默 |

| guard 攔截（皆 PostToolUse；無 roadmap/ 目錄靜默 exit 0） | 行為 |
|------|------|
| Skill 名中 `(spectra-propose\|openspec-propose\|opsx:propose)` | 提醒遷出＋填 change 名（skill 指令剛載入、尚未寫檔，等同事前備料；PreToolUse 不支援 additionalContext 故不可用） |
| Bash 中 `(spectra\|openspec) archive` | 抽 change 名 grep roadmap：命中指名檔案提醒打勾／全交付確認後 rm；未命中一行短提醒 |
| Bash 中 `spectra new` | 保險：流程外手動建 change 時提醒填名 |
| Bash 中 `rm` 且路徑含 `openspec/roadmap/` | 三層分組出口鏈保底：提醒回上層檔（`屬於` 欄位）打勾、更新 N/M；上層全勾則確認後一併 rm |

設計裁定（含 TCERT 側討論脈絡）見決策 doc `docs/decisions/roadmap-tracking-2026-08.md`（維護者本機，不隨 repo 發佈）。

## 做法檔（規則 9）

注入文本在規則 8 之後印出規則 9：四種情況各一行，寫「什麼時候讀」和做法檔的實際路徑（腳本從自己的位置推出 `playbooks/`，不靠環境變數）。內容在 `playbooks/` 下各自的檔案，條件成立才讀。新增一份做法，這裡只多一行。

| 條件 | 做法檔 |
|------|--------|
| 宣告唯讀調查時（壞了、太慢都算） | `playbooks/diagnose.md` |
| 談到畫面長相、版面、操作方式時 | `playbooks/ui-discussion.md` |
| 談到架構或選技術時 | `playbooks/architecture-discussion.md` |
| 使用者開口要看做出來的版本、或要動手驗證技術問題時 | `playbooks/prototype.md` |

- 條件寫成「談到……時」，話題剛開始或中途才成立都算。這是多讀一份參考，不是重新判斷要不要進流程，規則 7 照舊。
- 給討論用的兩份只寫要準備什麼，不寫流程怎麼走；討論怎麼進行歸規格後端的討論指令。
- 規則 1 的「故障查根因」改成「故障、效能問題查根因」：「太慢」先唯讀調查量出時間花在哪，回報後由人決定處理哪幾項，再進 `/srun:fix`。
- 另外四份（`bug-fix.md`、`refactor.md`、`performance.md`、`new-structure.md`）由 `fix`／`feat` 的做法檔判定認出後寫進派工內容交給 Coder，不經入口引導。

## 行為紀律（與注入規則同源）

- **入口宣告制**（0.19.0，收件匣三案對照實驗驅動）：開發／修改意圖（含求建議、求評估的開發話題）預設宣告一句進規格討論流程，不跳選項、不徵求同意；宣告尾帶「要我直接動手就說一聲」當 escape hatch。依據：discuss 唯讀、誤入成本近零，誤直改不可逆——錯誤成本不對稱，預設倒向 fail-safe 側。
- **提問預設進場**（0.20.0，t-cert Google Font 案驅動）：有規格後端＝開發專案是環境事實（hook 已偵測，不用逐句判斷專案相關性），專案相關的提問／評估／討論同開發意圖預設進 discuss；直答豁免白名單只看問題類型、不猜動機——①純知識／事實查詢（可順路提 spectra-ask）②專案外雜務（求產出不求立場）；動機若是開發，動手邊界重判兜底，豁免判錯不是終局。原規則 8「純討論靜默」整條刪除：職責由類型豁免接手，靜默僅剩流程內部與無後端降級。對設計決策的「為什麼」「是不是過度設計」歸討論不歸診斷。
- **直改豁免是三錨白名單**（符合才豁免，非「AI 覺得單純」就豁免）：①祈使句式 ②標的明確到檔案／元件 ③不刪不換既有結構。任一缺就進流程。
- **change 掃描在引導層，不在規格後端**（SPECTRA／openspec 均為外部凍結件）：進場前一個 list 指令；零個＝新題目、唯一吻合＝帶名進場（借力 spectra-discuss 既有的帶 name 載入條件句）、多個或不確定＝跳選項一次。吻合判斷只到 change 名層級，入口保持輕；「追加既有 change vs 開新 change」是 discuss 的產出、不在進場時拍板。
- AskUserQuestion 降為兜底：只服務「連開發還是討論都判不出」的真模糊、多 change 歸屬、與流程中段既有岔路（交界 1、4b）。
- **機考回饋兩補**（0.19.0 機考後）：①宣告後即執行流程指令，不就地代辦 discuss／decisions 的內容（五題未過的共同病灶＝流程代辦）；②討論進行中的方案表態不重新觸發入口——進不進流程在意圖首次浮現時已判過，中段只確認要不要開始（規則 2/5 對「偏向 X」句式的優先級裁決）。
- 岔路跳選項、直路只宣告、pipeline／skill 流程內部靜默。
- 選項只放主線（paved road）：AskUserQuestion 至多四格，偶用件不進選項。
- 選項標籤說意圖不說指令名；選定後宣告實際指令再執行（透明＋可畢業）。
- **選項底下只寫會做的事**（0.35.0，discuss 完的 decisions 選項被寫成「把決定整理成清單，效益不大」驅動）：選項說明每次都一樣；建議哪個、為什麼建議，在題目正文用一句具體到這次情況的話寫一次。判斷分散寫在各選項底下時，人要逐項比對才拼得出建議，判斷也容易寫得含糊或和選項用途矛盾。
- **問題目的寫法收成一條**（規則 8，原規則 8 與規則 9 合併）：一次談一題、每一題都先講建議和理由、答案只有使用者自己知道的題目不講建議、跳選項時建議項排第一並標「建議」。合併前「有選項要不要附建議」要把兩條合起來讀才有答案：原規則 8 管跳選項並留了「不標建議的交界」這個沒寫判斷方法的例外，原規則 9 只管好幾題的情況又沒提例外，只問一題且不跳選項時則沒有條文管。合併後例外改用題目本身判斷（答案是不是只有使用者知道），交界圖標題原本那句「依情境把建議項排第一並標建議」也收進規則 8。
- **有好幾題時一次談一題**（0.42.0 新增時是規則 9，現為規則 8 ①）：先講這題的建議和理由，等使用者回答再進下一題。原本只有 `srun:decisions` 有這條，沒有規格後端的專案和舊版 explore 都會在第一則回覆丟出 6 題以上。對照實測（同一句話、新舊版各 3 次、只看第一則回覆）：無後端與 openspec 1.2.0 的 explore，加規則前 3 次都一次問完，加規則後 3 次都只談第 1 題；openspec 1.14.1 的 explore 自己已有同樣規定，加不加結果相同。條文寫明「討論流程內部也適用」，因為交界圖另有一行說流程內部靜默。
- matcher 不設限＝ startup／resume／clear／compact 四開；compact 重灌緩解長 session 衰減。
- SessionStart 對 subagent 不生效（實測），pipeline subagent 不會讀到本規則。
