# Changelog

## 0.47.0 — 2026-12-28

這一版有三件事。第一件是兩份做法檔重寫：做 prototype 改成先對齊、做出來、照意見改、留紀錄四步，UI 設計討論改成每一題都畫示意圖。第二件是做法檔有了考試，先從 prototype 開始。第三件是 `comment` 留註解的標準變嚴：只留描述第三方東西行為的註解，說明自家設計理由的註解會刪掉。

### Added

- **做法檔的考試**：`srun/playbooks/evals/` 下的 `run.mjs`，沿用 fix 與 feat 的考場。第一題考 prototype：同一個對話連說五句話，從對齊範圍考到定案留紀錄，檢查每一句之後寫了哪些檔、回了什麼，共 20 條。

### Changed

- **prototype 做法檔改成四步**：
  - 先對齊：動手前跟使用者確認目標和範圍，等回覆再動手。方案各自長什麼樣子不用文字問，做出來給使用者選
  - 很快做出來：多個方案放在一起切換著比，不動專案正式的程式
  - 照意見改：只改使用者講到的。範圍變大或換了目標，才重新對齊
  - 定案後留紀錄：寫下選了什麼和原因、正式版要照著做的地方、還沒做到的地方。做出來的版本留到正式版做完，不再是用完就丟
- **UI 設計討論每一題都畫**：題目再小也畫文字示意圖，每一張都畫在前面已經定案的畫面上。圖上看不出來的地方另外講明，例如顏色、動畫、細微的間距。
- **`comment` 只留描述第三方行為的註解**：先前「有解釋為什麼就留」，現在說明自家設計理由的註解一律刪，跟 guidelines 的白名單、Reviewer 的檢查同一個標準。團隊慣例與功能型指令註解照舊保留。考題的預期答案跟著改。
- **操作流程驗證遇到登入頁時**：手上已經有登入資訊就自己登入，沒有才停下來請人登入。
- **反向驗證的改法**：測試時暫時改壞程式再改回，兩次都用編輯工具改同一處，不用 sed，也不另存備份檔。
- **完成報告「順手看到的」**：標題不再預設跟這次無關。要寫有沒有關係，得先查過；沒查就寫沒查。

### Fixed

- **評估過的項目不再重複問**：順手看到的項目評估完，再問一次驗收結果時，不再列「評估順手看到的項目」這個選項。過程中又看到新的項目才會再列。
- **retro 的派發用時算太多**：先前把 session 開始的時間當成 agent 開始的時間，也把 agent 交回後閒置的時間算進去。現在只算 agent 真的在跑的時間。歸檔時，起跑 model 的開啟率改成逐批計算，不再只看第一批。
- **四處前後對不上的條文**：
  - `review` 拿掉已經不存在的章節引用
  - `guidelines` 的 lint 改成只掃改動檔，跟指令慣例檔一致
  - `feat` 寫明 debug 檔在完成報告顯示後由 hook 清掉
  - `fix` 開頭補上 Reviewer 只在觸及安全敏感路徑時派

## 0.46.0 — 2026-12-14

這一版有四件事。第一件是做法檔：AI 遇到診斷、修 bug、重構、效能這類情況時，先讀一份寫好的做法再動手。第二件是完成報告變短：細節改放驗收頁，對話只留結果和要你決定的事。第三件是知識型 skill 全部放進本 repo，拿掉 10 個沒人用的，留下 8 個，不再依賴其他來源。第四件是規格後端只留 openspec。

升級前要知道三件事：

- `backend-common` 改名為 `srun-common`。裝過 `backend-common` 的人要先移除它，再裝 `srun-common`。
- 用 SPECTRA 當規格後端的專案，這一版起入口引導不會再認得它。
- 下面「Removed」列的 10 個知識型 skill 不再提供。

### Added

- **做法檔**：`srun/playbooks/` 下八份，各對應一種情況：診斷、UI 設計討論、架構或技術選擇的討論、做展示用的版本、修 bug、重構、效能、新建時的形狀。入口引導新增規則 9：前四種情況成立時，AI 先讀對應的做法檔，並說一聲讀了哪一份、是哪個情況成立。fix 與 feat 由主對話指定 Coder 讀哪一份，Coder 回報多一項做法證據。
- **fix 也會產生驗收頁**：有規格缺口、做法證據或驗收項目時就產生。
- **驗收頁新增四段**：等你決定（AI 自行裁決、規格缺口、沒把握的註解，每條有編號）、要你親手驗的、做法證據、既有失敗。
- **pinia 知識型 skill**：`srun-stack-vue` 收進 pinia 的 SKILL.md 與 9 份參考文件，並附兩題載入考題：該載入時有沒有載入、無關時有沒有保持不載入。
- **fix 新增三題考題**：重構、效能、先查原因再交給 fix。考場支援同一個對話接著說下一句，花費逐句加總。
- **考試結果記下 Claude Code 版本號**：Claude Code 會自己更新，隔一段時間重跑的成績要對得上當時的版本。

### Changed

- **完成報告改由驗收頁分擔**：完整版先寫到檔案，`evidence-page.mjs` 決定內容放哪。對話只留結果、做了什麼、驗收頁位置、各類有幾項、順手看到的。
- **feat 的驗收選項改由 Stop hook 帶出**：完成報告成為 feat 的最後一則訊息，選項在報告顯示後才出現。報告有「順手看到的」時，才出現評估選項。
- **同一件事第 2 次修復前，先驗前一次認定的原因**：Retry 迴路多這一步。
- **效能問題納入唯讀調查**：入口引導規則 1 把效能問題跟故障一樣，先查原因再談修法。效能做法檔寫明怎麼量：改之前和改之後輪流量，差距比同一版本多次量測的起伏還小就算沒有變快。
- **資料夾重整**：`plugins/srun` 搬到 `srun`，知識型搬到 `knowledge/common`、`knowledge/vue`、`knowledge/dotnet`。
- **知識型 skill 全部放進本 repo**：`srun-stack-vue` 收進 vue-best-practices、vue-testing-best-practices、nuxt，不再依賴 antfu-skills。`srun-common` 收進 web-design-guidelines。`srun-stack-dotnet` 不再依賴官方 dotnet-agent-skills，安裝時不用多加一個來源。三個知識包的版本號：`srun-common` 1.0.0、`srun-stack-vue` 2.0.0、`srun-stack-dotnet` 2.0.0。
- **README、roles.md、pipeline.md**：README 新增 Skills 清單與「做法檔」一節，安裝與指令合併成「開始使用」。pipeline.md 每條判準改成小標題、條列做法、最後一行寫為什麼。

### Removed

- **spectra 後端**：入口引導不再偵測 SPECTRA 標記，roadmap 的檢查不再比對 spectra 的指令。規格後端只留 openspec。
- **10 個知識型 skill**：5 個月沒被載入過。原 `backend-common` 的 api-design、database-migrations、deployment-patterns、docker-patterns、mysql-patterns、postgres-patterns、redis-patterns，以及 `srun-stack-dotnet` 的 database-performance、dotnet-patterns、testcontainers。

### Fixed

- **Reviewer 不因 Coder 摘要調降嚴重度**：Coder 摘要說要延後、屬既有狀況或不在這次範圍時，Reviewer 先前會跟著降級。同一份 diff 各跑 3 次，附摘要時密碼明文比對 3 次都被降成 WARNING。現在嚴重度照程式碼本身判，3 次都回到 CRITICAL，延不延後由人決定。

## 0.45.0 — 2026-12-03

這一版有三件事。第一件是 fix 改到行為時先寫測試再改：先看到測試失敗，才知道測試真的抓得到這個 bug。第二件是 fix 與 feat 流程有了考試系統：改 kit 之後，可以跑固定的考題，看流程有沒有照規定做。fix 有六題，feat 有四題。第一輪考試抓到的問題也在這版修掉了。第三件是驗收頁改成每個項目一塊，驗收的人一眼看得出哪一項驗完了、哪一項還要自己驗。

### Added

- **fix 流程的考試系統**：`plugins/srun/skills/fix/evals/` 下的 `run.mjs` 會把埋好問題的小專案複製成拋棄式 git 專案，用 `claude -p` 跑完整條 `/srun:fix`。跑完後從執行紀錄和專案狀態逐條檢查，結果分成照做、沒照做、判斷不了。六題涵蓋六條路徑：順利走完、安全敏感路徑、純樣式、全部測試失敗要人決定、安全 review 判 FAIL、安全 review 判 WARNING。`--kit` 可同時跑兩個版本比較改動前後，`--grade` 只重判不重跑，`--model` 固定主對話的 model。考試寫進 retro 收件匣的紀錄，跑完會刪掉。
- **feat 流程的考試系統**：`plugins/srun/skills/feat/evals/` 下的 `run.mjs`。四題：順利走完、分批、安全敏感路徑、規格缺口回寫，各附一個 openspec change。fix 與 feat 共用的考場搬到 `plugins/srun/evals/`，fix 的考試改用共用考場，重判既有 67 份紀錄成績不變。
- **roles.md**：feat 的 6 關各一張步驟圖，寫明誰做、開工時手上有什麼、交回什麼。頁尾說明 fix 跟 feat 哪裡不一樣。README「流程內部跑什麼」加上連結。
- **刪註解的腳本**：新增 `strip-comments.mjs`。不合白名單的註解改由腳本刪，只刪整行都是註解的行，功能型指令與債務註記不刪。

### Changed

- **fix 改到行為時先寫測試再改**：修 bug 和調整小功能都算。測試職責改成三步：改之前寫測試、確認它失敗、改到通過。改之前失敗過的測試不用再做反向驗證。改之前寫不出來的，才改完補寫。Coder 回報與完成報告寫明幾個測試在改之前失敗過。
- **依考試結果調整 fix 流程**：
  - 判斷要不要改 spec 時，看的範圍改用派 Coder 時列的檔案清單，不用在對話另寫一行
  - 全部測試失敗時，比對改動前版本的做法直接寫進 Step 5.5
  - 失敗的修法要人決定時，照阻塞格式停下來問人，不出完成報告
  - 全部測試的輸出檔留到判定完才刪。摘要沒抓到就讀檔，不重跑
  - 安全 review 判 PASS with WARNING 也交 Coder 修。修到改動以外的地方，列進「AI 自行裁決」
- **依考試結果調整 feat 與 guidelines**：
  - feat 完成報告開頭那行之後，一定要寫 1 到 3 行「做了什麼」。用使用者看得到的行為寫，不列檔案與測試
  - guidelines 的「最保守的做法」補上結果不會悄悄出錯：遇到不認得或不合法的輸入，丟明確的錯誤，或沿用 spec 已定義的預設
- **驗收頁每個項目一塊**：每一塊開頭寫狀態：已驗完、部分要你驗、整項要你驗。新增 `human` 指令記要人驗什麼與原因，印在那一項的區塊裡。新增 `env` 指令記驗證時的網址，頁面最上面列複測環境的網址與登入帳號。跑指令的項目只顯示狀態，指令與結果留在紀錄檔。
- **註解的處理**：Reviewer 只列不合白名單的註解位置，不開 WARNING、不派修復，修復複查也不判註解。
- **retro 用時統計**：選項視窗的等待算進等人時間。沒傳起跑時間時，取最後一次呼叫 feat／fix 的時間。批次編號認「批 N」，首派或修復只認「修復」。retro 紀錄多記 kit 版本號。

### Fixed

- **同一項不同身分的截圖會不見**：驗收頁先前只取最後一筆截圖。現在每個身分的圖都留下，照身分分組。
- **驗收截圖沒對準**：拍圖時指到說明那一項的區塊，要看的東西不在同一區塊就分幾張拍。每拍一張就打開看，說明文字寫的每一樣都在圖上找得到才記，找不到就重拍。
- **驗收頁缺資料時照樣產生**：列進 `--human` 卻沒記原因，或有截圖卻沒記網址時，腳本不產生頁面。

## 0.44.1 — 2026-11-25

修正驗收頁記截圖的指令範例：網址帶 `?` 時，這筆截圖會記不到。

### Fixed

- **記截圖的指令範例加上引號**：`verify-flow` 的範例沒有用引號包住網址。網址帶 `?` 時（例如 `/list?page=2`），zsh 會把它當萬用字元，指令報 `no matches found`，產生驗收頁時才被擋下來補記。現在範例的每個值都用單引號包住，`evidence-page.mjs` 的用法說明與錯誤訊息同步。

## 0.44.0 — 2026-11-25

這一版有兩件事，都是讓驗收的人少花力氣。第一件是沒驗到的情境先在流程裡接手：原本操作流程驗證走不到的情境直接留給人，其中不少補一筆示範資料或一條測試就驗得到。第二件是驗收頁：原本驗證過程的截圖跑完就刪，人驗收時只有文字報告可看，現在驗收項目和證據排成一頁本機 HTML。

### Added

- **驗收頁**：feat 有跑操作流程驗證時，完成報告第二行給驗收頁的路徑。頁面列出 tasks 的驗收項目原文和每一項的證據（畫面截圖或指令結果）。每一項前面有記號：有證據、有證據但部分要你驗、整項要你驗。截圖下方附路徑、登入的身分與拍攝時的狀態。要你驗的原因寫在完成報告。頁面放在 `.claude/debug/<change 名>-驗收/`，驗收通過才刪。
- **說「更新驗收頁」會重走重拍**：改過畫面後想重拍，直接說「更新驗收頁」，或單獨呼叫 `/srun:verify-flow <change 名>`。每次全部重拍。
- **產生驗收頁的腳本**：新增 `evidence-page.mjs`。項目原文由腳本從 tasks.md 讀，不收 agent 的轉述。有項目缺證據、圖檔不在、截圖比最後一次改程式還早時，腳本不產生頁面，並列出要補什麼。

### Changed

- **沒驗到的情境照原因接手**：`verify-flow` 報告的「工具做不到的」改為「沒驗到的情境」，每條標原因。示範資料缺情境、而且資料在 repo 內的，派 Coder 補資料後只重走那幾條。錯誤路徑做不出和工具能力不足的，派 Tester 對照既有測試，沒驗到就補寫。接手都不算次數。
- **「要你親手驗的」只收自動檢查接不住的**：接手後仍沒驗到的才列入。每條寫明驗什麼、為什麼自動檢查接不住、試過什麼。
- **全部測試可以提早起跑**：Reviewer 這關還沒修完的項目只動規格文件或說明文字、又沒有測試讀這些檔時，可以先在背景起跑，不用等修復回來。
- **retro 的 `verify_gap` 多記接住幾條**：原因詞跟 `verify-flow` 一致，另記補資料、既有測試、補測試各驗到幾條。全部接住也記一筆。

## 0.43.0 — 2026-11-23

這一版有三件事。第一件是 OpenSpec 指令改用 2.0 的技能名。第二件是 retro 的自動記錄改為預設關閉：這些紀錄只有會跑歸檔、拿結果去改 kit 的人用得到。第三件是意圖引導問題目的寫法收成一條：原本要不要附建議，得把兩條規則合起來讀才有答案。

升級後要留意兩件事。專案還在用 `/opsx:` 指令的，請跑 `openspec update`，流程會改宣告 `/openspec-*` 技能名。想繼續自動記錄 retro 的，每台電腦要各跑一次 `/srun:retro --on`。

### Added

- **retro 自動記錄的開關**：新增 `/srun:retro --on` 和 `/srun:retro --off`。開關是空檔 `~/.claude/specrun-feedback/enabled`，關閉時既有紀錄保留。

### Changed

- **OpenSpec 指令改用 2.0 的技能名**：`/opsx:explore`、`/opsx:propose`、`/opsx:sync`、`/opsx:archive` 改為 `/openspec-explore`、`/openspec-propose`、`/openspec-sync-specs`、`/openspec-archive-change`。roadmap 提醒的 hook 同時認新舊兩種 propose 名稱。
- **retro 自動記錄預設關閉**：feat 和 fix 完成時先看開關檔，不在就不載入 retro，報告也不出現 retro 節。手動補記和 `--archive` 不看開關；關閉時手動補記會提示怎麼打開。
- **問使用者題目的寫法收成一條**：意圖引導的規則 8（跳選項的寫法）和規則 9（一次談一題）合併為規則 8。每一題都先講建議和理由，只問一題或沒有選項時也一樣。答案只有使用者自己知道的題目不講建議，例如驗收結果、要不要開始動工。
- **README 與 pipeline.md 對齊 0.39.0 到 0.42.0 的現況**：新增「跑完會看到什麼」和「流程進行中會擋下的指令」，前置依賴補上 Node.js，並修正過時的說明。

## 0.42.0 — 2026-11-17

這一版有兩條線。第一條是問問題的方式：沒有規格後端的專案和舊版 explore，會在第一則回覆一次問完 6 題以上，現在意圖引導規定一次談一題。第二條是依 retro 第九輪歸檔的紀錄調整 feat 和 fix：相關測試原本有兩種挑法，看這次 run 跑過全部測試沒有來切換，現在只留一種。主對話自己改的檔，現在也派修復複查。

### Added

- **有好幾題要問使用者時，一次談一題**：意圖引導新增規則 9。先講這題的建議答案和理由，等使用者回答，再進下一題。前一題的答案會改變後面的題目時，照答案調整。討論流程內部也適用。實測同一句話新舊版各跑 3 次：沒有規格後端的專案和 openspec 1.2.0 的 explore，加規則前 3 次都一次問完，加規則後 3 次都只談第 1 題。
- **主對話自己改的檔也派修復複查**：主對話動手改了程式、測試或規格文件的文字，改完派 Sonnet 修復複查看這次的 diff，通過才往下走。改的是規格文字時，prompt 附上相關的 spec 段落原文。
- **Tester 輸出多列「判斷跟這次改動無關的失敗」**：跑出來的失敗，原因不在改過的檔裡的，Tester 不查也不修，列出測試名稱和判斷理由。主對話在全部測試那關拿開工前的版本比對。
- **retro 的停下問人多記「直接問人」**：`stopLoss.reason` 新增 `direct`，記開發中 Coder 或 Tester 停下回報後，沒經 Reviewer 裁決就直接問人的情況。

### Changed

- **相關測試只留一種挑法**：測試守則檔的「相關測試怎麼挑」同時抓程式碼依賴和把檔案當文字讀的測試。feat 的 Tester 每批和修復 agent 都用它，修復 prompt 不再寫「本 run 已跑過全部測試」。Tester 的改動檔要算進 prompt 列的 Coder 產出檔。fix 的 Coder 首派維持原挑法。
- **修復 prompt 一律附測試守則檔的絕對路徑**：派給 Coder 和 Tester 的都附。派給 Tester 的另外寫明先讀它再動手。
- **平行派發時，Tester 的檔案集算進它測的產品檔**：Tester 做反向驗證會暫時改壞產品檔。Tester 在跑時也不派操作流程驗證。
- **驗證環境的起法統一記在 `openspec/config.yaml`**：port、啟動指令、要帶的環境變數、接哪個資料來源、怎麼登入。檔案裡沒記，或照著起卻失敗時，起成功之後把實際用的起法寫回去。

## 0.41.0 — 2026-11-12

這一版有兩條線。第一條是改動清單：原本 Reviewer 和報告要審哪些檔，靠 agent 自己回報，常漏列或混進開工前就有的改動。現在開工時記下起點，之後由 Git 算出這次改了哪些檔。第二條是保護還沒 commit 的檔案：0.39.0 只攔 subagent 的 git 還原指令，試跑時發現 rm 刪掉被 gitignore 的檔也救不回來，現在流程進行中一併擋下。另外，Coder 動手前會先讀程式碼對照 tasks，知識型 skill 改在讀完改動內容後才挑。

### Added

- **Git 算出的改動清單**：新增 `change-list.mjs`。開工時記下起點，之後用 Git 算出這次改了哪些檔，排除開工前就有的改動。被 gitignore 的敏感檔（.env、私鑰）記內容雜湊，內容變了就列入。agent 回報的檔只在 Git 看不到時採信。Reviewer prompt、跨批清單、fix 範圍檢查、報告的檔案數都改用這份清單。
- **流程進行中擋下刪除救不回來的檔案**：新增 `delete-guard.mjs`。subagent 用 rm 或 find -delete 刪到被 gitignore 的檔，或開工前就在的未追蹤檔、未 commit 改動時，hook 會擋下。這次 run 新建的檔照常可刪。
- **Coder 動手前先走一遍**：`guidelines` 新增一步。改檔前先讀會碰到的程式碼，對照 tasks 和 design 寫的現況，要改或刪的東西先查引用處。tasks 對現況寫錯時，以程式碼為準改正後繼續；只有會改變使用者看得到的行為或 spec 意思才停下。feat Coder 回報新增必填「改正的 tasks」，完成報告列在 AI 自行裁決。

### Changed

- **feat／fix 進行中，主對話也擋 git 還原指令**：有起點檔時，`git-guard` 連主對話的 stash、restore 等指令也擋，要比對舊版改用 worktree。
- **知識型 skill 改在讀完改動內容後才挑**：feat Coder、feat Tester、fix Coder 的挑選從第 1 步移到讀完 spec 或改動內容之後。實測在第 1 步挑時幾乎都跳過，795 次派工只有 28 次載入。
- **playwright 輸出改寫進 `.claude/debug/playwright-mcp/`**：驗證截圖由收驗證環境的步驟一併清掉。收環境的順序改為先關驗證瀏覽器，再關 dev server，最後刪輸出資料夾。
- **`.claude/debug/` 自帶 `.gitignore`**：playwright 啟動和記起點時放入只有 `*` 的 `.gitignore`，不再依賴專案自己 gitignore `.claude/`。
- **retro 的 `artifact_drift` 多記發現時機**：記下改正是動手前還是途中發現，歸檔時比較成效。

### Fixed

- **報告的檔案數一律取最新清單**：報告前用同一條指令跑改動清單並刪起點檔。
- **交接檔與暫存檔改用 find 刪除**：zsh 萬用字元找不到檔案時，整條指令不再中斷。

## 0.40.0 — 2026-11-06

這一版依實跑紀錄調整 feat 流程，主要解決三件事。Reviewer 原本由主對話預判要載入哪些 skill，現在改由 Reviewer 自己挑，因為專案不一定用同一套框架。feat 的 Coder 原本沒有規定不跑全部測試，這是流程裡唯一查到的時間漏洞，現在補上。報告列出「順手看到的」項目後，使用者常要另外請主對話評估，現在驗收選項可以直接選。

### Added

- **驗收選項新增「評估順手看到的項目」**：報告有「順手看到的」才出現。選了之後，主對話逐項讀相關程式碼，回報修或不修與理由，然後等人決定。處理完再跳一次驗收選項。
- **retro 每次派發多記載入的 skill**：之後可以從紀錄查 Reviewer 和 Coder 實際載入了哪些 skill。

### Changed

- **Reviewer 自己挑知識型 skill**：移除主對話的預判步驟。改到網頁畫面的結構或樣式時，Reviewer 固定載入 `web-design-guidelines`，載入失敗就略過，並在報告開頭註明。
- **feat 的 Coder 只跑相關測試**：只跑這次失敗的測試和改動檔對應的測試，全部測試由主對話跑。指令慣例同步補上：prompt 沒寫要跑全部測試，就只跑相關測試。
- **feat 報告標題改為 `srun:feat 完成：{changeName}`**。
- **用詞統一為「修復複查」**：feat、fix、review、retro 都改用這個詞。retro 統計腳本同時認得舊紀錄的 re-check。
- **retro 移除已不用的 `comment-safety-net`、`pragma_restored` 事件**。

## 0.39.1 — 2026-11-06

這一版修 `verify-flow` 的一個漏查。console 和 network 工具預設只回傳目前這一頁的內容，流程中途整頁跳轉時，跳轉前的錯誤查不到，可能被判成通過。network 工具要到 `@playwright/mcp` 0.0.84 才能查跳轉前的請求，所以一起升版。升版後，以前沒被抓到的跳轉前錯誤會開始回報，這一關可能比以前更常不通過。

### Changed

- **`@playwright/mcp` 從 0.0.81 升到 0.0.84**：內含的 Playwright 換成 1.65.0 alpha。網頁載入或返回上一頁時跳出對話框，工具會直接回報，不再等到逾時；頁面元素清單不再列出沒顯示的文字，以及 `inert` 或最上層對話框之外的內容；點擊和填表會等元素解除 `inert`，一直沒解除就逾時。下次啟動時會重新下載一次，之後不再連網。

### Fixed

- **`verify-flow` 查得到跳頁前的錯誤**：走完流程後，`browser_console_messages` 和 `browser_network_requests` 都帶 `all: true` 檢查。

## 0.39.0 — 2026-11-06

這一版有三條線。最主要的是保護還沒 commit 的改動：feat 在跑完前不 commit，工作樹上一直有其他 agent 的改動，一個 subagent 跑 `git stash` 或 `git restore` 就可能把它們洗掉。原本靠文字規定，現在改由 hook 直接拒絕這類指令，拒絕訊息會告訴 agent 改用什麼方法，流程不會停下來等人。第二條線是 retro 第八輪歸檔的落地，最大的改動是全部測試亮紅時的處理：先單獨重跑，再實跑基準版本逐條比對，既有的失敗不修，列進完成報告。第三條線是補上 feat 與 fix 三處做完條件，讓「做完」有東西可以對照。

### Added

- **攔截 subagent 會丟掉未 commit 改動的 git 指令**：新增 PreToolUse hook，拒絕 stash、restore、checkout 還原檔案、reset --hard、clean -f 等指令。只攔 subagent，主對話放行。`guidelines` 與 Tester 守則裡已由 hook 涵蓋的文字限制同步拿掉。

### Changed

- **全部測試亮紅時先確認是不是這次弄壞的**：先單獨重跑亮紅的測試，再實跑基準版本逐條比對。既有失敗不修，列進完成報告。retro 事件表新增 `preexisting_fail`。
- **Tester 也套用註解預設不寫**：tasks 或專案規定要寫的照寫。
- **註解 finding 依檔案位置歸屬**：只改縮排或位置的既有註解不算新增。
- **修復複查先對照基準分支**：判斷內容是新增還是原有之前，先比對基準分支。
- **後批 Coder 會收到前批 Tester 抓到的錯誤類型**。
- **反向驗證要比對檔案雜湊**：並回報改回後重跑的測試結果。
- **指令慣例補三條**：看實際執行數、只用 PID 收程序、改檔用編輯工具。
- **Tester 的應驗證行為清單不可留空**：每條標明對應的測試名稱，或已列入無法測試清單。
- **fix 派發前寫下 Spec 影響判斷結果**：Spec 輕量複核以這行寫的檔案為判斷範圍。
- **fix 的純視覺修復列進「要你親手驗的」**：Coder 寫明要看哪個畫面、預期長怎樣。
- **feat 的 Step 2 改稱「確認規格文件」**：流程總覽、步驟標題、阻塞段的引用與缺 tasks.md 的提示同步改用「規格文件」。

### Fixed

- **retro 用時統計誤判修復**：不再把名稱裡的 fix 字樣判成修復。

## 0.38.0 — 2026-10-22

這一版只改一件事：全部測試一個 run 只跑一次。原本 feat 在 Reviewer 之後每退回修一輪，就從全部測試往後重走一次；fix 的 Coder 每次交回前都跑全部。測試多的專案跑一次全部要 10 分鐘，修兩輪就要等三次，而且測試量還在增加。現在全部測試只在 Reviewer 這關修完後跑一次（fix 是 Coder 與安全 review 過了之後），之後的修改只跑相關測試。改到會影響所有測試的設定檔、或專案找不到相關測試時，才再跑一次全部，最差就是跟以前一樣慢。

### Changed

- **全部測試之後的修復只跑相關測試**：全部測試、操作流程驗證、實測與報告退回修之後，修復 agent 跑相關測試就算數，從操作流程驗證往後重走。段名「從全部測試往後重走」改為「從操作流程驗證往後重走」。只改測試檔時也只跑相關測試。
- **主對話判斷要不要再跑全部**：修復交回後，主對話拿修改的檔案清單對照。改到建置設定、測試框架設定、套件清單與 lockfile、測試共用設定這類檔案，或專案測試框架沒有順著依賴找相關測試的方法，才再跑一次全部。判斷寫在 `retry-loop.md` 的「全部測試只跑一次」。
- **相關測試多抓一種連結**：全部測試之後的相關測試，除了順著 import 找到的測試，也用 grep 找測試檔裡寫到改動檔路徑或所在資料夾的測試。直接讀 API 規格檔、文件來比對的測試，在 import 鏈上看不到。
- **全部測試改在背景跑**：主對話用背景執行跑全部測試，輸出和 exit code 寫進 `.claude/debug/` 的檔案，只讀摘要和失敗項目。前景執行預設只等 2 分鐘、最多 10 分鐘，大專案的全部測試會逾時。
- **fix 新增 Step 5.5 全部測試**：全部測試從 Coder 移到主對話跑，Coder 交回前只跑相關測試。

## 0.37.0 — 2026-10-21

這一版是 retro 第七輪歸檔的落地：收件匣 59 筆，全部來自同一個專案，而且都在 0.35.0 上跑，所以上一輪的修法這輪還看不到效果。最大的改動是退回次數的算法。原本各關各算、整個 run 累計，分批的大改動裡，三個不相干的小問題就能讓測試關累積到 3 輪：這一輪 7 次測試關升級裡，有 6 次是兩次失敗出在不同批。升級一開，後面所有修復都改派 Opus，Reviewer 也改成 adversarial。現在次數只看 Reviewer：Coder 與 Tester 之間怎麼來回由他們自己處理，談不攏交給 Reviewer 裁決，Reviewer 也判斷不了、或同一件事第 3 次還過不了，才停下來問人。另外兩件：只改文件的批次照派 Tester；驗證瀏覽器改成閒置自動關，不再需要規定收尾時記得關。

### Changed

- **退回次數只看 Reviewer**：開發中以「同一件事交給 Reviewer 的次數」計，開發完以「完整審查退回的輪數」計，兩者分開算。Coder 與 Tester 之間的修正與異議不算次數。Reviewer 判 PASS with WARNING 修完就好，不算輪。
- **停下問人只有兩種**：Reviewer 也判斷不了的事，以及同一件事第 3 次交到 Reviewer 手上仍有問題。人做了決定後，那件事的次數歸 0。安全問題與環境卡住照舊直接問人。
- **異議交給 Reviewer 裁決**：測試異議由主對話檢查有沒有引原文後轉給 Tester，談不攏才交 Reviewer；review 異議 Reviewer 維持原意見就照修，不再問人。Reviewer 只依 spec、design、既有規格裁決，每次裁決列進完成報告的「AI 自行裁決」。
- **升級只升那一件事**：同一件事第 2 次交到 Reviewer、或開發完第 2 輪起，只有那件事或那一輪的修復改派 Opus。拿掉「全 run 一個開關、開了不關」與「升級後 Reviewer 一律 adversarial」。
- **計數、裁決、升級規則集中到 `retry-loop.md`**：其他檔案只留指路句，之後調整只改一個檔。
- **只改文件、流程劇本或種子資料的批次也照派 Tester**：條文本來就要派，主對話卻有時略過。有派的 15 批裡抓到 3 個問題，沒派的 10 批裡有 1 批拖到全部測試才多退一輪。
- **retro 欄位跟著新算法調整**：`escalation`、`stopLoss` 與 `stats.counters` 改記新算法，新增 `reviewer_ruling` 事件。舊條目的舊欄位分開統計。
- **README 只留繁體中文版**：移除英文版，中文版改名為 `README.md`。

### Fixed

- **驗證瀏覽器占著設定檔，同專案別的 session 開不了**：feat 寫了收環境時要收瀏覽器，卻沒有任何步驟去關。playwright MCP 改成閒置 10 分鐘自動關、下次操作自動重開，登入狀態留在設定檔；啟動時順手關掉上次 session 遺留的驗證瀏覽器。這一輪因此有 2 次整關跳過操作流程驗證。

## 0.36.0 — 2026-10-10

這一版有兩條線。一條是 retro 第六輪歸檔的落地：收件匣 47 筆，各條防錯規則都在正常運作，沒有該拆的，修法都只加一句。最急的是上一輪拆掉的「反向驗證還原不用 git 指令」：拆了之後 3 次 run 的工作樹被 git 指令改掉，其中 1 次洗掉了 Coder 還沒 commit 的改動，所以改成寫期望做法加回來。另外查到一次假 PASS：全部測試只看「Test Files」那行就判全綠，但 exit code 是 1。另一條線是跑的過程與完成報告：跑的過程每輪寫兩行進度，完成報告的「AI 自行裁決」只留使用者知道後可能要改回來的判斷。

### Changed

- **還原改動只改回自己動過的行**：要還原或比對改動前的樣子時，只改回自己動過的那幾行，舊版用 `git diff`、`git show` 讀，不用 checkout、restore、stash 這類會改寫整檔或整個工作樹的指令。feat 在跑完前不 commit，工作樹上一直有其他 agent 的改動。`guidelines` 與 Tester 守則的反向驗證同步。
- **全部測試看 exit code 判斷全綠**：用例全過但 exit code 不是 0，也算失敗。測試環境關閉時拋出的錯誤不會出現在通過數裡，只看通過數會報假的全綠。
- **Tester 交回前自查加上 typecheck**：原本只跑 lint，Tester 寫的測試檔常帶型別錯誤交回，要到修復輪或全部測試才抓到。typecheck 只看自己測試檔的錯誤。
- **feat／fix 跑的過程寫兩行進度**：派出 agent 後每輪結束，在過關說明之外用使用者看得懂的話寫現在做到哪、還剩哪幾關。
- **完成報告的「AI 自行裁決」重新定義**：只列使用者知道後可能要改回來的判斷，新增「改了使用者定的規格或驗收條件」與「看到但決定不修的問題」；照規範該做的事不列。
- **規格缺口多寫「畫面上看到什麼」**：畫面上看不出差別的條目不進表格，收成表格下方一行。
- **完成報告的退回次數從「次」改為「輪」**：K 為各 gate 輪數加總，與 Retry 迴路的定義一致。
- **retro 歸檔提醒門檻從 30 筆提高到 50 筆**：頻繁開發期 30 筆太快到。

### Fixed

- **retro 統計腳本固定代入本 session ID**：原本沒帶 session ID 時取最近修改的 transcript，同專案有並行 session 時會抓到別人的紀錄。

## 0.35.0 — 2026-10-02

這一版調整 feat 的測試分工，也讓主對話在長流程中途找得回位置。全部測試從各 agent 手上收回，改由主對話在 Reviewer 之後統一跑一次。之前每批修復各跑一次全部測試，下一批一改 code，前一次就作廢了。位置的部分有三件事：每過一關寫一行結果和下一關、步驟引用從裸編號改成名字、修完要重走的路收成一條通則。評估時查了 retro 54 次 pipeline run，沒有走錯關的紀錄，但事件表本來就沒有這個分類，所以是量不到，不是沒問題。這版同時補上這個事件，過關說明以後才有資料判斷還需不需要留。

### Added

- **feat 新增全部測試關卡（Step 6.3）**：Reviewer 這關修完後，主對話自己跑一次全部測試，跨模組的回歸在這裡抓。Coder、Tester、修復 agent 只跑相關測試。Reviewer 之後任何一關改了 code，都從全部測試往後重走，所以流程結束時，最後一次全部測試一定跑在最終版本的 code 上。
- **feat 過關說明**：從派第一個 Coder 起，每過一關寫一行 `✓/✗ 結果 → 下一關`，要派 agent 時派發參數接在同一行，取代原本只在派發前寫的派發說明。進修復時多寫一行「修完重走」，之後逐關改成「剩」直到走完。原本主對話自己跑的關卡（全部測試、收環境與規格缺口回寫、實測與報告）沒有留下任何字，下一步去哪全靠回想。
- **retro 事件 `gate_route_miss`**：記錄時把過關說明逐行對照正常順序，記少走一關、順序錯、修完沒走完重走清單，以及是誰發現的。過關說明是會過期的防錯規則，每次 run 都會寫，算不出開啟率，只能靠對應的事件判斷拆不拆；沒有這個事件，它就永遠拆不掉。
- **意圖引導規則 8：跳選項的寫法**：選項底下只寫選了之後會做的事，同一個交界每次寫的都一樣；建議哪個、為什麼，在題目正文寫一次。討論結束的 decisions 選項改名「先把還沒定的細節挑出來問」。

### Changed

- **feat／fix 步驟引用改為「名字（Step N）」**：每一關統一一個名字，標題保留編號。例如 Step 6.7 原本有「規格缺口回寫」「收驗證環境、規格缺口回寫」兩種叫法，Step 6.5 混用「操作流程驗證」和「verify-flow」。裸編號念出來看不出是哪一關，名字統一後，過關說明也能直接照抄。review、retro 引用 feat／fix 的地方同步改。
- **feat 修完要重走的路收成一條通則**：「從全部測試往後重走」只寫在 Retry 迴路，總覽、操作流程驗證、實測與報告、Retry 表格都改為指向它。「修完回哪一步」清單刪掉，改為照那一關自己的下一步走。同一條規則原本散在五處，改一處要記得改另外四處。
- **targeted re-check 擴大為 Reviewer 之後所有修復的複查**：WARNING、全部測試失敗、操作流程驗證 FAIL、勾選前實測未達的修復都用它。
- **各關的「出口」改稱「下一步」**。
- **README、pipeline.md 的流程圖與關卡表補上全部測試**。

### Fixed

- **`.gitignore` 的 `docs/` 改為 `/docs/`**：原寫法會連 `plugins/srun/docs/` 底下的新檔一起排除。

## 0.34.0 — 2026-10-01

這一版是 retro 第五輪歸檔的落地。收件匣 39 筆全部帶 `guards` 與 `usage`，各條防錯規則都在正常運作，沒有該拆的。這輪的修法以減法為主：不為幾次事件加禁止條文，拿掉兩條零散禁令，只在平行派發時告訴 agent 還有誰在改哪些檔。歸檔時也查出統計腳本把同一次模型回應的用量重複加了約 1.8 倍，之前各輪歸檔算出的金額都偏高；腳本修正並重算後，這輪 39 筆實際約 $880（不含輸出）。另一條線是 feat／fix 完成報告改成只列要人看或決定的事，以及 Coder 把走法交接給操作流程驗證。

### Added

- **Coder 交接走法給操作流程驗證**：Coder 改到畫面時寫交接檔，說明怎麼走到各驗收情況的起點（入口、身分、要用的資料、哪些操作會讓狀態消失）。verify-flow 列完流程清單後才讀交接，只拿來查路，不增減流程；報告新增「交接與畫面對不上的地方」，修復 Coder 回報必填交接變動。
- **feat 平行派發時告知其他 agent**：在各 agent 的 prompt 註明另有哪個 agent 同時在改哪些檔。這輪有 5 筆 run 的平行 agent 看到彼此改到一半的紅燈，3 筆 run 有 agent 用 `git stash` 動到共用工作目錄。修法只給資訊，不規定做法。
- **`retro-usage.mjs` 每次派發新增工具呼叫次數**：耗時和重讀 token 高度相關（相關係數 0.89），代表時間主要花在來回次數；直接記次數，才分得出是繞了很多圈還是單一步驟跑很久。

### Changed

- **feat／fix 完成報告改為只列要人看或決定的事**：開頭一行講結果，其餘各段有內容才出現；新增「AI 自行裁決」段，flaky、待人確認、工具做不到的情境合成「要你親手驗的」；feat 報告後跳驗收選項；retro 從 feat／fix 呼叫時只在歸檔提醒或記錄失敗時出現。
- **註解白名單的專案慣例開關只認專案 CLAUDE.md 明文**：不再看既有註解寫法自行推測（guidelines、review 同步）。這輪 8 筆 run 在派發 prompt 明寫不加註解的情況下，Coder 仍照舊註解的風格寫了理由型註解，單筆最多 517 行，Reviewer 依同一個開關不立 finding。
- **retro 條目的 `project` 改填 git 根目錄完整路徑**：同一個 repo 被記成三種名字，按專案分組時會被拆散。
- **srun skill description 統一改用中文**，comment 註明是獨立工具，不在 pipeline 上。
- **prompt 過時寫法稽核修正**：review 工具白名單改指向 opus-reviewer 的 tools 欄；prompt 模板拿掉指定模型的字句，模型只由派發參數決定；comment 改用偵測出的基準分支。
- **用詞清理**：拿掉破折號與一句多冒號。
- **docs 改為只放本機**，README 連結的流程判準說明搬到外層 `pipeline.md`。

### Removed

- **`tester-conventions` 反向驗證「還原不用 git 指令」**：0.33.0 加入，起因是一次 Tester 用 `git checkout` 還原、丟掉了 Coder 未 commit 的實作。這輪判斷這類禁令會隨事件越積越多，改為只保留「確認測試轉紅後還原」，平行時的風險改由派發時告知其他 agent 承擔。
- **`guidelines` 守則 3「不對整檔跑批次格式化」**：lint 那半已由 `command-conventions` 的「不帶 `--fix`」涵蓋，其餘由守則 3「只動必要的部分」涵蓋。
- **`retro-usage.mjs` 不再記輸出 token**：transcript 存的是回應剛開始時的數字（例如一次工具呼叫記 16 個），不是最終值；歸檔金額改標為不含輸出的下限。

### Fixed

- **`retro-usage.mjs` 重複加總**：一次模型回應含多個 content block 時，transcript 拆成多行、每行附同一份用量，腳本逐行加總，token 多算約 1.8 倍。改為同一個 message id 只算一次；歸檔裡 46 筆帶完整 token 紀錄的條目已重算。
- **verify-flow 補上傳檔案位置限制**：`browser_file_upload` 的檔案須放在專案根目錄 `.playwright-mcp/` 底下。

## 0.33.0 — 2026-09-22

這一版是 retro 第四輪歸檔的落地，也是第一輪有開啟統計可看的歸檔：收件匣 16 筆裡 12 筆帶 `guards` 與 `usage`，算得出每條防錯規則開了幾次、開了之後那關過沒過、每次 run 花多少錢。資料說了兩件事。第一，pipeline 幾乎不等人（等人時間占跨度 1%），錢花在派發與 orchestrator 主線（主線占總成本 29%），所以「把便宜且確定的工作交給 orchestrator 先算好」這個方向要有節制，只做 grep、計數、對照原文這種。第二，同一個形狀的漏接反覆出現：條文要 agent「記得去找」某樣東西（同構位置、矛盾的原文、專案的測試慣例），agent 常常沒找，而那樣東西 orchestrator 手上本來就有。這版把三個這種交接點從「轉遞一句指令」改成「轉遞一份資料」，並把這個判準寫進 retro 的歸因表，之後每輪歸檔用同一把尺。另一條線是規格後端主線換成 openspec CLI，spectra 退為相容保留；README 精簡並新增英文版。

### Added

- **`tester-conventions` 新增「測試環境能不能用（所有 stack）」一節**：先照專案 CLAUDE.md 或既有測試範本；專案沒寫、設定檔又看不出來時，才實跑一個最小測試判定，不以 package.json 有沒有為準；跑不起來視同沒裝，永不主動安裝，也不得自建 stub、假 app、字串渲染 helper 之類的替代設施繞過，該模組列入無法測試清單並寫出缺哪個套件，讓人決定裝不裝。實例是一個 Nuxt 專案裝了官方測試工具但其 optional peer 沒裝，舊條文用「已裝即直接測」判定，Tester 既測不了也沒有回報出口，專案因此長出 147 行自建測試設施與三支 800 行的接線測試。
- **`feat` Tester prompt 多一步讀專案 CLAUDE.md 的測試慣例**：測到哪一層、元件測試用哪個 helper、已知測不到的東西。Coder prompt 本來就讀 CLAUDE.md，Tester 沒有，專案寫了 Tester 也看不到。
- **`feat` test-defect 通道前加 orchestrator 對照分流**：測試 FAIL 進迴路前，orchestrator 先以失敗訊息對照驗收依據原文，斷言的期望值與 spec／design／tasks 原文直接衝突的，直接改派 Tester 修測試並記明依據，不派 Coder；看不出衝突、或衝突在程式行為裡才派 Coder，Coder 仍可申辯。歷來 6 筆 test_defect 全部申辯成立，其中 5 筆主對話本來就做了核對，證據全是 orchestrator context 裡已有的 artifact 原文，先派 Coder 出去發現一件手上已有的事，多付一次派發與一個 counter。
- **`retro` 歸因表「執行漂移」新增一種修法**：條文要 agent 自己去找的東西，若找起來便宜且確定（grep、計數、對照 artifact），改成 orchestrator 先算好附進 prompt；隔離型交接（Tester 的行為清單、Reviewer 的 fresh eyes）除外，那些刻意不預先消化。

### Changed

- **規格後端主線改為 openspec CLI，spectra 退為相容保留**：適配表 openspec 欄移到 spectra 前，分級對調為 openspec 一級公民、spectra best-effort；偵測順序維持 SPECTRA 標記優先並註明是技術限制（spectra 專案同樣帶 `openspec/` 目錄，反序會認錯）；`intent-guidance.sh` 分支依主線重排，注入文本一字未改。plugin 與 marketplace 描述改為 openspec backend adapter。
- **`retry-loop` 同型排查併進「修復派發 prompt 一律附」的清單**：成為第四項「同型位置清單」，finding 屬同一機制多處出現時，orchestrator 派修前先 grep 出本次 diff 內的同構位置，涉及規範性文字則連同該規則的其他載體一起列，附進 prompt 要求一次修完；非機制型寫「無」。原本是八點清單裡獨立的第 4 點，一段條件式敘述，實跑常被跳過：一筆 run 同一條規則六處複述分四次才掃完，歸檔 Reviewer 退件 103 次裡 13 次明載「前輪未掃乾淨」。條文從八點變七點。
- **`feat` Step 6.5 的 settle 定義明寫含 WARNING 修復批、SUGGESTION 收尾批與其 targeted re-check**：操作流程驗證固定壓軸。舊條文只寫「含 targeted re-check 通過」，SUGGESTION 處置那段沒說先後，實跑讀成「後」，verify PASS 之後收尾批改了畫面結構，PASS 當場過期，多派一次 re-run。
- **`tester-conventions` 反向驗證的還原方式明寫**：用事前備份或手動改回，不用 git 指令。一筆 run 的 Tester 用 `git checkout <file>` 還原，把 Coder 未 commit 的整份實作一起丟掉，靠備份才救回。
- **`retro-usage.mjs` 專案目錄編碼修正**：Claude Code 把專案路徑裡每個非英數字元（含底線、中文）各換成一個連字號當 transcript 目錄名，腳本原本只換斜線與點，路徑含底線或中文的專案省略 session-id 時一律找不到 transcript，`usage` 記成 null。
- **README 精簡並新增英文版**：README.md 改為英文並設為 GitHub 預設，中文搬到 README.zh-TW.md；前置依賴改為 OpenSpec CLI 必裝、specrun 桌面 App 與 Chrome 選配；安裝說明簡化為一行指令；流程內部六個角色的說明壓成表格，判準與理由移入 `docs/pipeline.md`。

### Removed

- **`tester-conventions` 的 Nuxt composable 三層策略整節**：三條裡兩條已被新的通用段涵蓋，剩下「用官方測試工具、重環境只標在需要的檔」改寫成不指名框架併入通用段第 4 點。守則整份不再出現任何框架或套件名，stack 專屬知識歸知識型 skill 與專案 CLAUDE.md。
- **`feat`／`fix`／`retro` 的派發 description「批次寫『第 N 批』」要求**：0.32.0 才加，實跑 65 次派發 59 次沒寫，而 retro 統計只按角色與首派／修復分組，批次沒有任何下游。角色開頭與「修復／修正」兩半保留，那兩半有效。

## 0.32.0 — 2026-09-18

這一版換掉 `retro` 的工作定義。舊版只記「哪裡出事」，於是 kit 只會愈長愈厚：每次歸檔都在找缺口、補條文，沒有一條規則有機會被拿掉。但 kit 裡多數規則是為了防模型犯某種錯而寫的，模型換代之後那種錯可能已經不犯了，只是沒人量得出來。新版每次 run 都記下本次哪些防錯規則開了、開了之後那一關過沒過，快樂路徑照記（沒開的 run 才是分母）；歸檔時算開啟率與攔截率，開啟率低、或開了跟沒開通過率一樣的列為拆除候選，提一個帶基準值與樣本數的拆除實驗。找問題不消失，降為底線守門：拆了之後對應事件有沒有回升。同時新增一支腳本從 transcript 算本次 run 的用時與 token，讓「多付的成本」有數字可比。第二件事是 playwright MCP 的啟動方式：改走 plugin 自己的腳本，第一次裝進資料目錄之後零網路，瀏覽器改用系統 Chrome。

### Added

- **`retro` 條目新增 `guards` 七欄**（每次 run 必記，快樂路徑也記）：起跑 model 與升級理由、首派 Reviewer 的 adversarial、升級模式開在哪一關第幾輪與下一輪過沒過、targeted re-check 次數與其中幾次 FAIL、安全 review 觸發與判定、停損裁決、Coder／Reviewer 自報的 model id。每一欄對應 kit 裡一條防錯規則，沒開就記 `false`／`null`／`0`，不省略整欄。沒出事的 run 也要記，否則開啟率與攔截率永遠沒有分母。取值回頭看本 run 的實際派發參數與 gate 結果，不憑記憶。
- **新增 `scripts/retro-usage.mjs` 與條目的 `usage` 欄**：讀本 session 的 transcript 算出跨度、各 subagent 派發用時加總、等人時間（已扣掉同時有 agent 在跑的部分）、orchestrator 自己與各 model 的四種 token、每次派發的角色與批次。純確定性、不手填。token 只記數量不記金額，金額歸檔時用當時價目表算（cache 讀取與一般輸入價差大）。腳本失敗時 `usage` 記 `null`、註記一句，不阻斷報告。
- **`retro` 新增拆除實驗清單 `experiments.jsonl`**：一行一個實驗，記拆哪條、從何時起、盯 `guards` 哪個欄位或哪個事件、要跑幾次 run、拆之前的基準值是多少。歸檔模式新增一步判進行中的實驗，到期的把實驗期間的值與基準並列，給「守住／沒守住／樣本不足」三選一的判定。歸因表同步新增一列「防錯規則過期 → 提拆除實驗」。
- **`retro` 記錄後在完成報告回顯三行**：事件幾筆與型別、防錯規則這次開了哪些、用時與 token。讓人不必打開收件匣檔案就知道記了什麼。
- **`retro` 歸檔提醒從單一筆數改為三種時機**：累積夠多（收件匣 > 30 筆）、拆除實驗到期（實驗起算後的 run 數已滿目標）、模型換代（本次 `modelIds` 與上一筆不同，提醒歸檔時前後資料分開算）。
- **`retro` 事件表新增 `verify_gap`**：verify-flow 報告「待人確認」非空、或改動形態非瀏覽器可及時記一筆，記落到人工的 spec 驗收點數與原因（示範資料缺情境／執行形態摸不到／工具能力不足）。
- **新增 `scripts/playwright-mcp.sh`**：第一次把 `@playwright/mcp` 裝進 plugin 資料目錄（唯一一次上網），之後直接用 node 起。原本經 `npx` 啟動，每次都會先問一次 npm registry（釘版本、已快取都一樣），registry 那一刻沒回應就掛住超過 Claude Code 的 30 秒握手，整台 MCP 逾時。
- **`guidelines` 守則 1 新增搜尋零命中類驗證句的做法**：「全文檢索零殘留」「grep 為空」這類 task，先拿一個已知存在的正例跑同一條搜尋，抓得到才算搜尋有效，再跑真正的零命中，正例寫進設計決策摘要。抓不到正例的零命中不算達成，不勾、回報。搜尋條件本身打錯時，零命中與真的清乾淨長得一模一樣。
- **`feat`／`fix` 完成報告新增「retro」節，Pipeline 統計新增「Coder 起跑 model」一行**：讓記錄端照抄而不是回想。

### Changed

- **`retro` 定位改為追蹤防錯規則還需不需要存在**（skill description、開場、Guardrails 同步改寫）：歸檔流程從 7 步擴為 9 步，第 2 步先機械算出每個開關的樣本數、開啟率、開了之後那關的通過率、開了比沒開多花的用時與 token，以及與上一輪歸檔的比較，報告固定先放這張表與實驗判定，再列提案。`modelIds` 有換代時前後分開列；`guards`／`usage` 缺席的舊條目不進分母。拆除提案與既有提案一樣要答「拆掉之後靠什麼接住」。
- **playwright MCP 改走系統 Chrome**（`.mcp.json`、README 前置依賴）：`@playwright/mcp` 每一版都依賴 playwright 的 alpha 版，每次換版就要求一顆本機沒有的 chromium，裝過的那顆隨即失效。系統 Chrome 不受這個綁定。README 的前置依賴那列從「Playwright 的 Chromium，`npx playwright install chromium` 裝一次」改為「Google Chrome，不用另裝」。
- **註解白名單新增專案慣例開關**（`guidelines` 守則 2 與 `review` 必檢表同源）：專案 CLAUDE.md 明文採理由型註解、或改動檔的既有註解多數在寫設計理由時，白名單整條不套用、不立 finding，只在 review 摘要註明一句，也不得改開 SUGGESTION（SUGGESTION 在 `feat` 內仍會進收尾批被修掉）。白名單是給新寫的 code 用的；套進一個整份都是理由型註解的 repo，產出的是一條每次都觸發、每次都要人否決的 WARNING。
- **新增註解清單與 `review` 的 change 模式改為含未進索引的新建檔**（`feat` Step 6.7、`fix` Step 6、`review` Step 1）：`git diff` 看不到沒進索引的新檔，整個新增檔案的註解會全數漏掉，而新檔正是註解最多的地方。改為 `git diff` 加 `git ls-files --others --exclude-standard`。
- **升級模式觸發口徑改寫為「counter 達 2」**（`retry-loop`、`review`）：原措辭「任一 gate 進入第 2 輪修復」會把 WARNING 修復批也算進去，而 WARNING 修復照定義不計輪，兩處讀出來的輪次會不一樣。
- **入口規則 2 與 3 重排**（`intent-guidance` hook）：規則 2 移除進場前的 change 掃描段，該段與交界圖入口列重複，而交界圖版本帶實際指令；交界圖入口列補上原本只寫在規則 2 的「零個＝新題目直接進」分支，兩個後端各一列。規則 3 從兩個擠滿內容的 bullet 攤成多行，三錨各站一行，反例縮排在對應的錨底下。純重排與去重，判準內容不增不減，編號 1 到 7 不動。依據是收件匣 14 筆 `guidance_miss` 中規則 2 佔 5 次、規則 3 佔 2 次，而這兩條合計佔規則區塊一半長度。
- **`feat`／`fix` 的 Task 派發 `description` 改為固定寫法**（Guardrails 各一條）：以角色開頭（Coder／Tester／Reviewer／驗證／re-check），批次寫「第 N 批」，修復派發含「修復」或「修正」。`retro-usage.mjs` 靠這串字分辨每次派發是誰、哪一批、首派還是修復。
- **Coder 輸出第一行自報實際使用的 model**（`feat` Step 4、`fix` Step 4，格式 `Coder model: <id>`，缺這行視為報告不完整）：派發時指定的是 alias，實跑是哪一顆只有被派的 agent 自己知道，而分辨「規則過期」與「模型換代」要的是實際 id。

## 0.31.0 — 2026-09-15

這一版只做一件事：把「這行註解該不該留」從自由心證改成一句可以機械比對的問句。0.30.0 已經把註解改成預設不寫、四種白名單，但實跑下來白名單第一種「程式碼層的陷阱／非直覺的技術限制」仍是開放解釋：本專案自己的設計理由、分支為什麼這樣切、欄位是什麼意思，都能包裝成「非直覺」寫進 code，於是 0.30.0 想擋的商業規則又從側門進來。新判準是問「這行指名了哪個第三方東西」。指得出 library、平台 API、瀏覽器、工具的名字，而且在描述它的行為，才留；答不出來就不寫。這是個查得到的事實，不是品味判斷，所以 Coder 自檢、Reviewer 覆核、`comment` 清理三邊會得到同一個答案。本專案自己的東西住 spec／design，不住 code。另外一件是 `retro` 的事件粒度：Reviewer 判 PASS with WARNING 過去無處可記，要嘛塞進 `gate_fail` 汙染統計、要嘛整筆消失，這版給它自己一列。

### Added

- **`retro` 新增 `review_warning` 事件**：Reviewer 判 PASS with WARNING 時記條數與歸屬（coder／tester／spec）。它跟 FAIL 的成本結構不同，FAIL 要回主對話派修再重驗、吃掉一整輪，WARNING 只要 targeted re-check，混在同一列會讓歸檔時看不出哪一種在反覆發生。`gate_fail` 同步限縮為只有 FAIL 才算。
- **`retro` 補記 `stats.counters` 的數法**：只數 retry-loop 定義的「輪」，也就是 gate FAIL 回主對話派修再重驗那一圈。WARNING 修復與 targeted re-check／re-run 不計。這條原本只寫在 retry-loop，記錄端沒有，同一個 run 記出來的數字會隨誰記而不同。
- **`routing-cases` 新增案例 16**：驗收進行中的 change 時順手改一句註解與兩句交付說明，走主對話直改，不升 `fix`。陷阱在於場景長得像案例 5 的 (ii)，但內容是純文案；有 change 在進行中不構成升 pipeline 的理由。實例是 2026-09-10 TCERT/ui 誤進 `fix` 後才由路由表退回。

### Changed

- **註解白名單收緊為「指名第三方東西」**（`guidelines` 守則 2、`review` 必檢表、`comment` 核心判準三處同源改寫）：可寫的從四種收為三種，即指名 library／平台 API／瀏覽器／工具並描述其行為、合格的 `TODO(debt):`、功能型指令（`eslint-disable`、`@ts-expect-error` 等）。自檢法從「把這行拿掉還看得懂嗎」改為「這行指名了哪個第三方東西」。前者要模擬一個不存在的讀者，後者只要在自己寫的那行字裡找專有名詞。
- **`comment` 新增一類 bad pattern：設計理由／行為規則／出處引用**：沒指名任何第三方東西，卻在說「為什麼這樣設計」、自己的欄位或分支是什麼意思、或指向 spec／design 文件與決策編號（`design D4`、`spec xxx`）的，一律刪。指向文件那種特別要清：它把 code 變成需要對照兩份檔案才讀得懂，而被指的文件改了名或改了編號沒人會回來改註解。
- **`comment` 的「拿不準就保留」縮小適用範圍**：原本適用於「可能含 why／限制／陷阱價值」的候選，範圍等於整個灰色地帶；現在只適用於已經指名第三方東西、但拿不準它是不是在描述該東西行為的候選。沒指名的不進這道保險。
- **`opus-reviewer` agent 開放 `WebFetch`**：Reviewer 要核第三方 API 的實際行為時（新判準下 code 裡留的註解幾乎都在講第三方），原本只能靠 `node_modules` 與記憶。工具白名單其餘不動，仍無 `Write`／`Edit`，維持 report-only。

### Removed

- **`comment` 必須保留清單移除三項**：「解釋為什麼」（權衡、非直覺決策、業務規則來由）、「公開 API 文件」（JSDoc／docstring）、「複雜演算法或非直覺邏輯的說明」。前者與新判準直接衝突，業務規則來由正是要趕出 code 的東西；後兩者在新判準下沒指名第三方就不該存在，留著會讓清理端與生成端對同一行給出相反結論。`guidelines` 白名單的第四種「專案 CLAUDE.md 明文要求的公開 API 文件」一併拿掉。

## 0.30.0 — 2026-09-11

這一版處理的是「AI 自己拍板的商業規則該放哪裡」。舊做法是讓 Coder 寫進程式碼註解，再由收尾的註解整理 Agent 掃一遍。兩頭都不成立：驗收的人不會進 diff 裡撿註解，所以那些拍板等於沒人看過就上線；而整理 Agent 花掉一個 subagent 輪次，換到的只是把垃圾註解掃掉。新做法把兩件事拆開。spec 沒交代的具體情境（邊界值、空狀態、重複操作、錯誤路徑）由 Coder 選最保守的做法做完，記進輸出的「規格缺口」段；run 結束前 orchestrator 一次回寫進 delta spec，並攤進驗收清單讓人逐條確認。註解本身改為預設不寫，只留四種白名單，合不合白名單併進 Reviewer 檢核表。`comment` skill 因此退出 pipeline，回到純獨立工具。另外兩件：retro 第二輪歸檔的教訓落地（驗證環境前置改固定流程、分支基準改寫、lint 不自動修、測試要反向驗證），以及一次全 kit 的 skill 文字瘦身。

### Added

- **Coder 輸出新增「規格缺口」必填段**（`feat` Step 4、`fix` Step 4）：每條寫「所屬 capability／requirement、spec 沒寫什麼、你選了什麼、code 位置」，確認沒有就寫「無」，不可省略。設必填而非選填的理由：下游有兩個消費者（Step 6.7 回寫、Step 7 報告），選填會讓「沒寫」和「沒有」分不開。它跟既有的設計決策摘要分工明確，摘要放實作選擇，缺口放商業規則。`feat` 串行分批時前批的缺口會帶進後批 prompt，避免同一情境各批各選。
- **`feat` Step 6.7 規格缺口回寫**（orchestrator 自做，不派 agent）：彙整各批 Coder 與 Reviewer 報告的缺口條目（同一情境只留一份）寫進本 change 的 delta spec，缺口為零就跳過。只寫 delta、不動主規格，合併照舊交給驗收通過後的收尾指令。路徑與格式不自己猜，從後端 CLI 讀（openspec 與 spectra 的指令同名：`<cli> instructions specs --change {changeName} --json`），寫完跑 `<cli> validate`。
- **`review` 報告新增「規格缺口」段與 Spec 一致性反向檢查**：既有檢查問「spec 寫的都做了嗎」，反向問「做了 spec 沒寫的嗎」。查到的記進報告，不立 finding，不影響 verdict 與計輪。Reviewer 是獨立視角，用來補 Coder 自報的漏網，兩份清單由 Step 6.7 合併。
- **`feat` 報告新增兩張表**：「規格缺口」逐條列 AI 拍板的商業規則供驗收確認，不接受的走驗收修正改 code 並自 delta spec 刪該 scenario；「新增註解」是機械撈出的 diff 新增註解行（檔案:行號＋原文）供人掃視。
- **`tester-conventions` 新增反向驗證要求**：每個新增或修正的測試檔至少做一次，挑它守的核心行為暫時改壞、確認測試轉紅後還原。改壞了仍全綠的測試不算覆蓋，回頭修斷言。

### Changed

- **`guidelines` 守則 2 註解改為預設不寫**：只有四種可以寫，程式碼層的陷阱／workaround、`TODO(debt):` 債務註記、功能型指令（`eslint-disable`、`@ts-expect-error` 等）、專案 CLAUDE.md 明文要求的公開 API 文件。自檢法是把這行拿掉、讀者看 code 仍看得懂就不寫。商業規則明文禁止進註解，改走守則 1 的規格缺口。舊措辭「只寫 code 無法自我表達的約束與 why」留了太大的自由心證空間，白名單把判斷改成比對。
- **`guidelines` 守則 1 新增「spec 沒交代的具體情境」處理，STOP 條件同步收窄**：選最保守的做法（不擴張功能、不動既有資料）做完、記進規格缺口、不停不問。STOP 條件從「超出 spec 範圍的取捨」改為「整個方向未定、或需要新增 spec 沒提過的使用者可見功能」，並明寫「spec 對某個具體情境沒交代不算」。原措辭字面上會把每個邊界值都變成 STOP 理由。
- **`review` 必檢表加入註解白名單檢查**：與 `guidelines` 守則 2 同源。不合白名單的（複述 code、敘述開發過程、寫商業規則）合併成一條 WARNING 歸 coder，描述寫「不合白名單註解 N 處」並列行號與類型，不逐條開 finding。合併是為了不讓註解雜訊淹掉真正的 finding。
- **`comment` 改為純獨立工具**：開頭標明不在 `feat`／`fix` pipeline 上（pipeline 內的註解由 `guidelines` 白名單與 Reviewer 檢核覆蓋），定位改為對人寫的舊 code、別人的 branch 手動跑。掃描邊界從「獨立模式／Pipeline 模式」兩套併成一套，預設只清 diff 鄰近區、`--whole-file` 才放寬到整個改動檔案。prompt 模板移除 files scope、Pipeline 載入條件區塊與 `{changedFiles}` 變數，測試安全網一律由 subagent 自跑。
- **`feat` Step 6.7 從註解整理換成規格缺口回寫**，註解整理 subagent 退場。同一個位置，換掉的是那一步在做什麼。
- **`feat` Step 6.5 前置改固定流程**：四步。自起驗證專用 dev server 並固定埠（埠跨 run 沿用，記在專案 CLAUDE.md 或 openspec 設定，因為 playwright 持久化設定檔的登入狀態綁 origin，換埠登入就掉）、記 PID；playwright 開入口頁看落點；落在登入頁就停下來請使用者在該視窗登入，不索取帳密；再派 subagent 並注入實際 URL。server 與瀏覽器留到 Step 6.7 進場才收（用 PID 關、不比對程序名），並刪掉 playwright 寫在專案根的 `.playwright-mcp/`。原措辭是一段散文式的注意事項，實測會漏步驟。
- **基準分支改為起跑所在分支**（`feat` Step 2.5、`fix` Step 2）：不再用 `git symbolic-ref refs/remotes/origin/HEAD` 推，遠端主幹可能落後所在分支許多不相關 commit，拿它當 diff 基準會讓 Reviewer 看到一堆不是本次改的東西。一律從所在分支往下開工作分支，唯一不另開的情況是當下已在本 change 自己的 `feat/{changeName}`（中斷接手）。
- **lint 一律不帶 `--fix`**（`command-conventions`、`comment`、`feat`、`fix`）：紅燈由 agent 逐條手改。自動修會連檔內既有紅燈一起改掉，捲進大量範圍外 diff。這條 0.28.0 已落在 `guidelines` 守則 3，本次補齊指令層與 skill 層的措辭。
- **`intent-guidance` 兩張交界圖「feat 完」改攤兩張清單**：spec 驗收點、規格缺口。spectra 與 openspec 兩套後端寫法一致。
- **規格缺口回寫做成後端中立**：Step 6.7 的路徑與格式改從後端 CLI 同名指令讀，合併交給收尾指令，移除原先「spectra 不回寫」的例外與報告模板的對應選項。
- **全 kit skill 文字瘦身**：判準是一行文字讀了之後模型的行為會不會不一樣，不會就是寫給人看的。srun 自家 skill 移除沒有讀者的設計沿革（「與 review 同源配對」、三處「與 Pipeline 的關係」、retro 設計原則、Model 選型理由、`fix` 定位標語、四處自評盲點說明）、`review` 勸退呼叫方的成本提示、`verify-flow` 的「核心哲學」段（授權語在 prompt 模板內已有一份，模板外的文字 subagent 收不到）、`retro` 與 `fix` 的 Guardrails 逐字重複條目。vendored skill 移除三處 Related 整節（`backend-patterns`、`clickhouse-io`、`django-patterns` 與 agent `database-reviewer` 均未 vendor，留著會讓 agent 去載不存在的 skill）、兩處 Resources 外部連結、`testcontainers` 兩份參考檔的錨點目錄、十份 skill 重述 description 的自介句。刻意保留三類：When to Activate 觸發清單（與 description 顆粒度不同，description 給未載入的模型選、清單給已載入的模型自我比對）、`testcontainers` 的 BAD/GOOD 對照範例、`decisions` 的 Guardrails 重述條目。
- **NOTICE 收斂為事實聲明**：兩份 vendored pack 的 NOTICE 清掉逐條修剪紀錄，只留「內容經修剪」。NOTICE 管授權合規與來源歸屬，變更歷程歸 CHANGELOG 與 git diff。

### Removed

- **`feat` 的註解整理步驟**（Sonnet subagent、Agent 分工表的對應列、報告模板的對應行）與 **`fix` Agent 分工表的註解整理列**。改由生成端白名單（`guidelines`）加審查端檢核（`review`）覆蓋，收尾只機械列出新增註解供人掃視。

## 0.29.0 — 2026-08-31

verify-flow 瀏覽器層整包換掉：claude-in-chrome 換為 playwright MCP。動機是實測 verify-flow 常佔單一項目開發總時長一半以上，根因在截圖驅動互動：每步操作夾整頁截圖給模型看、座標點擊對部分元件點空要繞路重試。playwright 以頁面元素清單（文字）互動、按元素 ref 點擊、內建可互動等待，單步成本與重試率同時降。已用 `--plugin-dir` 起 fresh session 做端到端驗證：MCP server 隨 plugin 載入、24 個工具就緒、迷你流程（開頁／點擊／驗元素／讀 console 分級）全數通過。

### Added

- **srun 隨附 playwright MCP server**（`plugins/srun/.mcp.json`）：`npx @playwright/mcp` 一行宣告，裝 srun 即有。零參數，即預設 Chromium、有頭、持久化設定檔。三個取捨：掛 plugin 而非環境前提（verify-flow 是 feat 正式關卡，關卡工具讓 kit 自己帶）；預設 Chromium 而非正式 Chrome（可攜與版本配對優先，正式 Chrome 唯一實益是過第三方反自動化偵測，而該場景本就判 BLOCKED 交人，輪不到瀏覽器核心出場）；有頭而非無頭（撞登入牆時人要能在視窗親手登入）。

### Changed

- **`verify-flow` 瀏覽器工具全面換為 playwright**：工具清單、preflight（工具載不到或首次開瀏覽器失敗即 BLOCKED 工具未就緒）、console／network 檢查換名。判準核心全數不動：重現才判 FAIL、flaky 分流、灰色地帶、職責邊界、輸出格式；description 亦不動（觸發判準與工具無關）。
- **`verify-flow` 工具怪癖段換血**：座標點空與 resize 套舊值兩條隨 claude-in-chrome 退場刪除；新情報為操作以 browser_snapshot 元素 ref 為準不用座標、點擊逾時代表真的點不到（先查元素在不在 snapshot、有無 overlay 蓋住）、表單多欄用 browser_fill_form 一次填完。維持純情報不立規範的寫法。
- **`verify-flow` 登入牆補持久化 session 約定**：登入狀態跨次保留，人登過一次不再撞牆；撞牆判 BLOCKED（登入牆）時瀏覽器留著別關，建議動作寫「請在驗證瀏覽器視窗完成登入後重跑」。dialog 由「不准觸發（會凍結瀏覽器）」改為用 browser_handle_dialog 處理：playwright 對話框不凍結、有正規管道。
- **claude-in-chrome 備援不留**：其能救的場景（第三方 OAuth／SSO 反自動化）現行設計本就判 BLOCKED 交人，留備援換不到實益，卻讓 skill 長期背兩套工具說明。日後實跑若第三方登入牆頻繁到值得自動繞路再評估加回。
- **`feat` 對照表與 BLOCKED 文案同步換名**：工具未就緒維持跳過退人工的優雅退化。Chromium 缺件屬一次性可修，源頭改由 README 前置依賴承接而非 runtime 停問：漏裝時報告行有註明非無聲失敗，無實證不立 runtime 條文。
- **README 前置依賴補 Chromium 一次性安裝**：`npx playwright install chromium`，並註明沒裝時該關跳過退人工、不擋交付。

## 0.28.0 — 2026-08-28

retro 迴路第一次完整歸檔。收件匣 33 筆（TCERT／MRIS／specrun-app，feat 24、fix 8、guidance 1）聚類為 10 項提案，逐項討論後 8 項落地、1 項以「orchestrator 已能自行處理好」撤回、1 項（spectra parked 分支）擱置。討論過程另收斂出消化規則本身的門檻並寫回 retro：條文只補「實際失敗且 AI 無法自我導正」的缺口，不為 AI 本來做得到的事立規範。

### Changed

- **`feat` Step 7 加「蓋章前抽驗」**：tasks/design 的量化判準（條目數、指標數）與「全綠／無 diff」類判準，報告前逐條實測對照後才勾。artifact_drift 28 件中約 8 件是判準寫下時沒實測（baseline 93 個既有錯卻寫「全綠」、估算值 54 實為 51），或實作中途調整作法後漂移。檢查點選在所有 gate settle 後：此時產出物與數字才是最終值，且被 orchestrator 主動掃到只需改字，被 Reviewer 撞到要付一輪 WARNING。
- **`feat` Step 6.5 前置補 port 驗證**：get-port 類工具在指定 port 被占用時不報錯、靜默改聽他 port，驗證會指向同機舊實例產生假 PASS。此失敗模式無自察訊號（畫面完全正常），自我導正的前提是察覺得到，故列規定動作。
- **`verify-flow` 灰色地帶補「目標狀態不可達 → BLOCKED」**：無法親手把 app 操作到 spec 要求的狀態時，判 BLOCKED 寫明缺什麼，不得改用既有資料替代後逕判 FAIL；「待人確認」項不得同時作 FAIL 依據。兩筆假 FAIL 皆靠主對話事後查證推翻——假 FAIL 比漏報貴，會把 Coder 拉進迴路修不存在的問題。
- **`verify-flow` 補工具怪癖情報**：座標點擊對部分元件（下拉選單項、FAB）可能完全無反應，accessibility ref／form_input／JS `element.click()` 可繞過；resize_window 常套用舊值，讀 `window.innerWidth` 可確認。刻意寫成純情報不立規範：agent 多數時候能自行摸出繞法，缺的只是知識沉澱點。
- **`retry-loop` 同型排查擴至規範性文字**：修復若新增／改寫 spec 條文、合規表、範例、摘要型 artifact，同型排查含新文字與既有敘述的一致性掃描。實例：單一 run 連續三輪「修復本身開出新 finding」，新寫的文字跟周邊敘述打架而無人掃。
- **`guidelines` 守則 4 加等價宣稱須實測**：宣稱「輸出不變／行為等價」須以新舊版本實跑比對佐證；第三方元件 API、斷點、預設值等外部事實查 node_modules 或實測，不憑印象。兩個 run 連續以閱讀推理取代量測被 gate 推翻，其中一筆口頭要求實跑比對後立即抓到回歸。
- **`guidelines` 守則 3 禁整檔批次格式化**：`eslint --fix`／`prettier --write` 在有 lint 或排版 baseline 的專案會捲入大量範圍外改動；lint 錯誤逐條手修，自己新建的檔案不在此限。有 A/B 實證（派發明文禁止後未再發生）；連 orchestrator 的派發指令都犯過，故落守則層單點覆蓋。
- **`intent-guidance` 錨③補「不引入整段新結構」**：直改豁免原措辭「不刪不換既有結構」被「大量新增不算刪換」字面鑽過——+134 行清單／狀態機／假資料直改落地，使用者可見決策在對話就地代辦。
- **`retro` 歸檔步驟 4 加立案三關**：①有實付成本（多付輪次、無效判定、髒 diff）②事發當時 AI 無自我導正③失敗無自察訊號；三關未過只註記不立案，即使反覆發生——那是能力紅利不是缺口。本輪自身的教訓：有提案靠人點破才撤，門檻寫進流程。

## 0.27.0 — 2026-08-24

新增 roadmap 開發項追蹤層：大功能要分好幾次做的時候，切分、順序、動工前必知這些規劃層資訊在第一個 change 開出來之前沒有家，只能留在對話裡，session 一換就沒了。這層補的就是那段空窗。設計核心是**暫存區不是存放處**：每則筆記都有保證出口（開 change 時遷進 design.md、全交付時整檔刪除），所以它不會愈長愈大，也不會退化成第二份 spec。不在 pipeline 上、不佔指令名，磁碟狀態即開關，不用的專案問過一次就永久靜默。

### Added

- **`roadmap` skill**（`skills/roadmap/SKILL.md`）：一項一檔的格式規範。標題行右欄只有三種值（空＝可以挑、`卡著`、`N/M` 進度），關係欄位七種（`規格`／`為什麼這樣拆`／`前置`／`阻斷`／`順位`／`相關`／`屬於`），區塊標題固定四個。多段項有拆分表、單段項沒有，不強迫統一。另定三層分組（大項檔的列指子項檔、子項檔的列只准指 change，更深即代表上層切分過寬）與其出口鏈（rm 子項檔前先回上層打勾、更新 `N/M`）。紅線三條：單向依賴（spec 不得引用 roadmap）、不當 changelog、不重述 design.md。
- **本 kit 第一個 description 觸發型 skill**：無 slash command，載不載入全由 description 決定。判斷點 A（該不該載入）以 10 題考卷實測後把 description 收窄為寫入規範，明寫「純查詢開發規劃不需載入，檔案自明」。理由不是不 fire，是不需要 fire：兩組 fixture、六次開放查詢，未載入的回答六次全對。
- **`roadmap-guard.sh`**（PostToolUse，matcher `Bash|Skill`）：出口鏈的強制層，無 `openspec/roadmap/` 目錄則靜默 exit 0。四個攔截點為 propose skill 名（提醒遷出並填 change 名）、`archive` 指令（抽 change 名 grep roadmap 提醒打勾）、`spectra new`（流程外手動建 change 的保險）、路徑含 `openspec/roadmap/` 的 `rm`（提醒回上層檔更新）。走 PostToolUse 而非 PreToolUse 是因為後者不支援 additionalContext；propose 那點攔在 skill 指令剛載入、尚未寫檔時，等同事前備料。
- **roadmap 路由 evals**（`skills/roadmap/evals/`）：10 題、三組 fixture（平面啟用／未啟用／三層分組）與自製 runner。`claude plugin eval` 的 `--ablation with-without` 正對這個問題但被 early access 閘住，改用 `claude -p --plugin-dir`，判定條件為 transcript 出現 `Skill` tool_use 且值含 roadmap，機械判定不需 LLM grader。`--plugin-dir` 另有一個好處：測得到未 commit 的版本，不必先發版。
- **案例第三類 observational**（`docs/evals-runs.md` Iteration 8）：載不載入都做得對的行為只記 fire 率、不計分。對兩向皆可接受的行為下斷言只會製造 flaky FAIL 與假信心。同批記錄三個 harness 坑（`claude` 會讀 stdin 吸走後續題目、`--allowedTools` 是預先授權不是白名單、全形括號會被 bash 吃進變數名）與一條教訓：value 類掉分先讀 transcript 判成因，別直接歸給改動。

### Changed

- **`intent-guidance.sh` 加入 roadmap 注入**：確定性三態，不進 backend case 分支（兩套後端通用）。`openspec/roadmap/` 存在＝注入四句規則（進場讀檔兼校正、切分／外溢徵詢、propose 遷出、歸檔打勾）並枚舉各檔標題行當清單；`openspec/roadmap.off` 存在＝靜默；皆無＝廣告一句，三選項（記錄並啟用／這次不用／這專案不用）。注入文本與 hook 提醒只寫觸發規則，格式細節一律指向 skill，SSOT 不分裂。
- **分支策略回收判斷**（`feat` Step 2.5、`fix` Step 2）：0.25.0 的「依專案慣例判斷（git 歷史與 CLAUDE.md），慣例看不出來時預設開分支」改為一律開工作分支，當前在主幹則開、已在 topic 分支則沿用。原措辭把二元事實包裝成需要考據的判斷，實測會讓 pipeline 直接改在主幹上。
- **`plugin.json` 與 `marketplace.json` description** 補上 roadmap skill 與 PostToolUse hook。
- **`.gitignore` 排除 `plugins/srun/skills/*/evals/results/`**：eval 原始 transcript 是過程不是產物，與既有 `comment`／`review` 只追蹤定義與 fixture 的慣例一致。

## 0.26.0 — 2026-08-19

Skill description 判準重寫。起點是「Tier 3／Tier 2 這種編號 AI 讀得懂嗎、讀懂了有幫助嗎」的質疑：模型選 skill 時手上只有各 skill 的 name + description 並排，沒有任何 SKILL.md 內文被載入，所以編號在那個當下沒有定義來源，能做的只有從序數推「3 比 2 重」，而那件事後半句判準已經講完。清掉編號後拿路由考卷校準，暴露出三個更根本的措辭缺陷，逐一收斂後重寫三份 description。六次 clean-room 考卷全數滿分。

### Changed

- **Tier 1/2/3 編號全面移除**（8 個 runtime skill 檔、`plugin.json`、`marketplace.json`）：改用指令名（`/srun:feat`、`/srun:fix`）與「主對話直改」。指令名本身可執行，讀到即知道要跑什麼，不必先解一次編號映射。`guidelines`、`decisions`、`verify-flow`、`retro`、`blocked-report`、`retry-loop` 原本的懸空引用（Tier 定義只在 `fix` 那張表裡，但那些檔會被單獨載入）一併消除。`CHANGELOG` 歷史紀錄與 `retro` 的 JSONL 資料鍵 `tier` 不動。
- **不可判的形容詞軸換成可查的事實軸**（`feat`、`fix`）：「大型重構」改為「改變模組邊界的重構（抽出共用介面、調整依賴方向）」。大小是連續量、只能估；邊界有沒有移位是二元事實、可查。同批移除自相矛盾的「通常 5+ 檔或跨模組，檔案數僅輔助訊號」：同時給出一個數字又否認它，具體的數字比否定詞黏，淨效果是強化檔案數權重，與 0.10.0 的降級意圖相反。
- **決策軸改為描述工作性質**（`feat`、`fix`）：「決策分支多」改為「決策收斂成本高（分支彼此相依，一題的答案會改變另一題的選項）」。`feat` 執行時決策必定已定案（tasks.md 是 propose 的產物），原措辭讀起來像在描述執行時的決策狀態，怎麼讀都有一邊講不通；改為描述工作的固有性質後與時間點脫鉤。
- **`decisions` 門檻修正**（`skills/decisions/SKILL.md`）：「用於決策分支多的任務」改為「存在這種分支時使用（一個就算）」。內文明寫「有一個就跑」，description 概括成「多」把門檻抬高，單一未定分支的任務會被誤判跳過，後果是模糊在 propose 被包裝成看似完整的 spec、gate 全綠、retry 階段才爆，正是這個 skill 存在的唯一理由被繞過。同時補回內文成立條件的限定子句「且選哪種會改變使用者看到的行為或資料結構」（缺它時「grid 還是 flex」照字面會落進「跑」），並刪去夾帶規模暗示的正面例子（「完整新功能典型如此」會稀釋同句的「一個就算」）。
- **`feat` description 去雜訊**：刪去「前提是已有 OpenSpec change」。該句對路由零貢獻（不區分 `feat` 與 `fix`，兩者都在 SDD 體系裡），唯一可能的作用是讓模型在前提不滿足時退選，而全新需求正是前提最不可能滿足、卻最需要 `feat` 的場合；執行前提留在內文（Step 1 已處理）。「新增 API/元件」補上理由「介面契約本身即規格，與行為簡繁無關」，讓模型能外推到未列舉的案例。
- `feat` description 由 188 字降為 149 字、`fix` 由 187 降為 149，判準反而變多；省下的都是雜訊。

### Removed

- **Pipeline 進度曝光段落**（`feat`、`fix`）：0.25.0 條件化之後仍全數移除。

### Added

- **`docs/description-design.md`**：description 設計規範六條，加 clean-room 驗證方法與待沉澱清單。六條為：判準指向事實而非結論、曖昧不必消滅但不能改變答案、錯法方向決定要不要修（往重的方向錯會自己叫，往輕的方向錯是靜默漏記）、description 只放幫模型選 skill 的東西、從內文概括時最容易弄丟限定子句、判準之間不要並列兩個獨立的軸。不進 plugin 出貨、不被 runtime 載入；與 `routing-cases.md` 配對，一份管怎麼寫、一份管怎麼驗。
- **路由考卷 B 組**（`docs/routing-cases.md`）：新增 8 題涵蓋 `decisions` 的第二層路由（跑不跑），該層原本無回歸網。原 15 題標為 A 組。兩組各 clean-room 考三次、六次全滿分，考卷記錄新增 5 筆。驗證紀律寫入規範：改動者自評不算數，必須 fresh-context subagent 只餵 description 與題目、禁讀 repo；並要求輸出「曖昧題」段（答對可能是猜對的，曖昧題自述才看得出它是查判準還是自己補）。

## 0.25.0 — 2026-08-19

Pipeline 迴路補洞與收尾流程調整。新增的規範沿用 0.24.0 刪減判準：只寫模型推不出來的結構資訊與護欄，可自行判斷的（分支策略、達成手段）放權；同批新增條文經逐項精簡後落地，約砍半。

### Changed

- **收尾流程移除 /opsx:verify**（adapter、intent-guidance.sh、`feat` 報告模板）：openspec 後端收尾改為 `/opsx:sync` → `/opsx:archive` 兩步。
- **verify-flow 前置不變量化**（`skills/feat/SKILL.md` Step 6.5）：規則從「另起乾淨 dev server 實例」改寫為不變量「確保被驗的 server 跑的是本次 code（舊實例會報假 PASS）」，達成手段由 orchestrator 自行判斷；驗完關閉自起實例、不動使用者既有 server 的衛生規則保留。
- **分支策略放權專案慣例**（`feat` Step 2.5、`fix` Step 2）：砍掉主幹判斷枚舉，改一句「依 git 歷史與 CLAUDE.md 判斷，慣例看不出來時預設開分支」，只保留分支命名約定。
- **基準分支去寫死**（`review`、`feat`）：`main` 改為 `{baseBranch}`，feat Step 2.5 以 `git symbolic-ref` 偵測後注入，review 獨立使用時自行偵測。
- **Pipeline 進度曝光條件化**（`feat`、`fix`）：TaskCreate 改為 harness 有此工具才建 task 清單。

### Added

- **review spec 歸屬**（`review`、`feat`）：finding 歸屬新增 `spec`（規格 artifact 內容本身的問題）；feat retry 路由分決策級（停下來問人）與機械級（派 Coder 修 artifact、照常計輪）。
- **SUGGESTION 處置**（`review`、`feat`）：SUGGESTION 不影響 verdict 與計輪，消費方式由呼叫方定義；feat 內只在 Reviewer 最終報告處理一次，併入 WARNING 修復批或單獨收尾批，Coder 可拒修擴 scope 項目。
- **機制型 finding 同型排查**（`retry-loop.md`）：同一機制多處出現的 finding，修復指示須要求排查本次 diff 內的同構位置並一次修完。
- **task 前提實質矛盾停止條件**（`guidelines`）：artifact 記載與現場不符且照字面做會做錯 → 回報不硬做；筆誤級（正確對應唯一明確）自行對正並記入設計決策摘要。
- **retro `artifact_drift` 訊號**：記錄 tasks／design／proposal 與現場不符的類型與處置。
- **verify-flow SPA 導覽提醒**：SPA 內優先用畫面連結按鈕移動，網址列 navigate 會整頁重整、可能重置前置狀態。

## 0.24.0 — 2026-07-31

設計哲學調整：模型的進步把 kit 的價值從「知識層」擠到「結構層」。教模型怎麼判斷的條文（預判表、程序教學、成本細則）放權給模型自行判斷；保留模型自己給不了自己的東西——context 隔離、verdict 與停損紀律、資訊流邊界、機械不變量。刪減判準：刪一條規則前問「這種失敗會被哪個機械 gate 接住」，接得住的條文即冗餘。

### Removed

- **coder-skills-map 整檔退役**（`skills/feat/references/coder-skills-map.md`）：stack 偵測註冊表、必載清單、額外 skills 預判表全數移除。Coder／Tester 派發 prompt 改為「`srun:guidelines` 必載＋subagent 自行從 available-skills 挑選知識型 skill」，`feat`／`fix` 同步改寫；慣例品質是否下滑由 retro 數據觀察。
- **模板展開規則去重複**（`review`／`comment`／`verify-flow`）：三步程序教學與「目視確認」叮嚀刪除，各留一行語法圖例。
- **retry 免重讀限制**（`skills/feat/references/retry-loop.md`）：改為一句預設傾向（修復派發附帶物通常足以定位，重讀與否由修復 agent 自行判斷），升級模式的「解除限制」句連帶刪除。
- **tester-conventions 執行節奏教學**：經濟學論證與收尾全量豁免表刪除，壓成一句；唯一硬規則保留（蓋章用全量必須在最後一次改動之後執行）。

### Changed

- **feat 判定表壓縮**（`skills/feat/SKILL.md`）：Coder 升級判定、Step 6.5 觸發判定各壓成一句原則，grep 手把手與跨步驟信號辨析註解刪除；安全敏感路徑清單、動態關卡壓軸順序、無法測試清單必有消費者原則不動。
- **驗證型 task 綁定 gate**（`skills/feat/SKILL.md` Step 3）：tasks.md 中規格後端或模型自發寫入的驗證型 task 不派 Coder（避免同 context 假自驗），綁定對應 gate、綠燈後代勾並註記「由 gate 覆蓋」；綁不上的列入人工驗收提示。gate 觸發永遠錨在 srun 端，後端寫不寫驗證 task 都不影響可靠性。
- **Pipeline 進度曝光**（`feat`／`fix`）：起跑時用原生 task 清單（TaskCreate）建 gate 序列、每關 settle 更新狀態，retry／BLOCKED 註記一句；跨 session 極端情況仍走既有對帳 guardrail，暫不做 tasks.md 落盤區段。
- **comment 立場反轉**（`skills/comment/SKILL.md`）：「刪除是危險方向、拿不準就留」窄化為 why 候選限定；複述、敘述、開發過程類註解預設刪（功能型指令另有保護清單計數防守，判斷層不必保守）。測試安全網全量降 scoped；`feat`／`fix` 收尾改條件派發，diff 註解乾淨即跳過。
- **guidelines 生成端註解紀律**（`skills/guidelines/SKILL.md`）：新增守則——註解只寫 code 無法自我表達的約束與 why，不敘述開發過程、不複述 code；源頭少產垃圾，下游整理變輕。

## 0.23.1 — 2026-07-31

srun 核心 8 個 skill 去重與結構整理：行為規則一字未動，砍掉重複、身分描述與解說性論述。8 個 SKILL.md 從 1648 行減到 1506 行，另把只有特定分支才用到的內容下沉為按需載入的 reference。

### Changed

- **Description 瘦身**（`feat`／`fix`／`retro`／`decisions`／`verify-flow`）：description 是每 turn 都佔 context 的成本，只留觸發判準；pipeline 內部結構、檔案路徑等 body 身分內容刪除，路由判準全保留。
- **Retry 通用規格抽共用檔**（`skills/feat/references/retry-loop.md`）：一輪定義、不計輪、修復派發附帶物、免重讀、三件套 settle、升級模式集中一處，feat／fix 各留指針；feat 另留三條 feat 限定補充規格（spec 原文轉遞、Coder 不改測試檔、adversarial 聯動）。
- **「隔離不變量」統一詞彙**（`feat`／`fix`／`review`／`comment`／`verify-flow` 共六站點）：「派發失敗不退化為主對話自做/自審」收斂為單一術語，刪除各站點的 rationale 子句。
- **SSOT 去重**：安全敏感路徑清單 feat 內部收斂到 Step 3 單點；功能型指令註解例舉與 retro 30 筆閾值自 feat／fix 呼叫端移除，SSOT 分別歸 `comment` 與 `retro`。
- **「與 Pipeline 的關係」表格縮編**（`review`／`comment`／`verify-flow`／`guidelines`）：callee 端重述 caller 接線方式的表格縮成「接線歸呼叫方」一至兩句，caller（feat／fix）為 SSOT。
- **Guardrails 清沉積**（`feat` 刪 3 條、`fix` 刪 7 條）：body 已規範的條目不再重述，保留別處沒說過的（平行派發前提、對帳重派、guidelines 恆載等）。
- **Rationale 剪枝**：comment 的「為什麼直接修復」論證、retro 的複利論述、verify-flow 的 vitest 分工對照表、guidelines 的三類 skill 分類學等不改變 agent 行為的解說移除。

### Added

- **Targeted Check 下沉**（`skills/review/references/targeted-check.md`）：只有 feat WARNING re-check 分支用到的約 80 行模板自 review 本體移出，SKILL.md 留指針、執行 re-check 時再讀。

## 0.23.0 — 2026-07-16

Tier 2 收掉獨立 Tester。fix pipeline 原本比照 feat 派 Coder→Tester 兩棒，但輕量改動的測試面窄，交棒成本高於分工收益；改由 Coder 兼負測試職責。同時堵住一個測試反模式：無法真實 import／掛載時，subagent 會退而求其次寫「讀原始碼比對字串」的假測試——這種測試永遠綠、驗不到行為，明文禁止並要求列入無法測試清單。

### Changed

- **fix pipeline 移除獨立 Tester**（`skills/fix/SKILL.md`）：改派 Coder 兼負測試職責——邏輯類修復寫重現測試、settle 前自跑三件套；stack 解析改為 Coder＋Tester 兩份清單合併載入。
- **feat Tester 工作順序③改為只針對可驗證 scenario 撰寫**（`skills/feat/SKILL.md`）：消除逐 scenario 配額壓力，不再為湊數寫驗不到行為的測試。
- **feat 申辯通道收窄**（`skills/feat/SKILL.md`）：「測試檔一律只有 Tester 能動」改為修復階段限定，並於 Retry 通用規格要求修復 Coder 的 prompt 載明不得改測試檔。
- **文件同步**（`skills/retro/SKILL.md`、`docs/ai-development-pipeline.md`、`README.md`）：retro 事件表與 pipeline 文件跟上 Tier 2 的新分工。

### Added

- **禁止靜態原始碼文字比對測試**（`skills/feat/references/tester-conventions.md`）：排除規則新增——無法真實 import／掛載的目標一律列入無法測試清單，不得改寫成讀檔比字串的替代測試。

### Fixed

- **coder-skills-map 補撞名比對規則**（`skills/feat/references/coder-skills-map.md`）：同一裸名命中多個 available-skills 項時取帶 plugin 前綴的 pack 知識 skill，避免內建無前綴 skill（如 `security-review`）與 pack 同名 skill 被誤選。
- **srun plugin manifest 版本同步**（`plugins/srun/.claude-plugin/plugin.json`）：0.22.0 只升了 marketplace.json、plugin.json 遺漏，導致 plugin update 判定已是最新而拉不到新版。

## 0.22.0 — 2026-07-15

後端 stack pack 開張。沿用 0.21.0 的 stack pack 架構往後端擴：先切出語言中立的 `backend-common`（對位前端的 `web-common`），再讓各後端 pack 依賴它，首發 .NET。偵測規則也從寫死的 if/else 改成註冊表制，之後加 stack 只需增節、不動解析邏輯。

### Added

- **`backend-common` plugin**（`plugins/backend-common/`）：8 件後端語言中立知識 skill——API 設計、DB 遷移、部署、容器化、安全檢查與 Postgres／MySQL／Redis 模式，挑件 vendor 自 ECC（MIT），`security-review` 修剪鏈上內容，附 NOTICE 載明來源。
- **`srun-stack-dotnet` plugin**（`plugins/srun-stack-dotnet/`）：依賴官方 dotnet-agent-skills（aspnetcore／data）與 `backend-common`，vendor `dotnet-patterns`／`csharp-testing`／`efcore-patterns`／`testcontainers`／`database-performance` 五件供 pipeline 運行期細篩。
- **coder-skills-map 的 .NET 節**（`skills/feat/references/coder-skills-map.md`）：sln／csproj 偵測訊號，含必載與額外預判清單。
- **command-conventions 的 .NET 分節**（`skills/feat/references/command-conventions.md`）：`dotnet format`／`build`／`test`，補上 .NET 專案三個 gate 被誤跳的缺口；既有兩節標明僅 JS/TS 適用。

### Changed

- **偵測改註冊表制**（`skills/feat/references/coder-skills-map.md`）：每節自帶偵測訊號、首命中進場，取代寫死的判斷鏈；新增 stack 只需增節。
- **marketplace 跨依賴白名單加 `dotnet-agent-skills`**（`.claude-plugin/marketplace.json`），README 補 pack 表與安裝範例。

## 0.21.2 — 2026-07-15

### Added

- **載入條件**（`skills/feat/references/coder-skills-map.md`）：必載清單項目可帶載入條件（括號標註，限可觀察的偵測訊號、非開放式判斷），條件不成立視同不在清單；與交集為兩層獨立過濾。首個實例：Vue 節 `nuxt` 標註「依賴含 `nuxt` 才載」，純 Vue 專案不再載 Nuxt skill。

## 0.21.1 — 2026-07-15

### Fixed

- **交集比對忽略命名空間前綴**（`skills/feat/references/coder-skills-map.md`）：plugin 版 skill 在 available-skills 中帶 `<plugin>:` 前綴（如 `vue-stack:vue`），推薦清單的裸名按字面比對會全數落空、Vue 專案誤退化成通用模式。改為以冒號後名稱比對；渲染進派發字串時用完整前綴名（裸名會使 subagent 的 Skill 載入失敗）。

## 0.21.0 — 2026-07-15

Stack pack 化——把 Coder/Tester 必載清單從寫死的 Vue 清單改為「偵測 stack → 對應清單 ∩ 已安裝」的運行期細篩，核心 pipeline 與 stack 解耦。安裝期由 specrun marketplace 新出零內容薄 plugin `srun-stack-vue`（依賴 fork antfu-skills 的 vue-stack ＋ web-common 兩包），Vue 開發者裝本體＋pack 一次拉齊知識型 skills；非 Vue 專案只裝 srun 本體，pipeline 偵測不到 Vue 依賴即走通用模式（只載 `guidelines`）。

### Added

- **薄 plugin `srun-stack-vue`**（`plugins/srun-stack-vue/.claude-plugin/plugin.json`）：零內容，只宣告依賴 `vue-stack`、`web-common`（marketplace `antfu-skills`）。specrun marketplace.json 加 `allowCrossMarketplaceDependenciesOn: ["antfu-skills"]` 與新 plugin entry。
- **Stack 偵測 + 交集解析**（`skills/feat/references/coder-skills-map.md` 改按 stack 分節）：偵測規則＝`package.json` 的 dependencies/devDependencies 含 `vue` 或 `nuxt` → Vue stack，無命中 → 通用模式；推薦清單一律取 ∩ orchestrator context 的 available-skills，未裝的略過。

### Changed

- **Coder/Tester 必載清單改條件式**（`skills/feat/SKILL.md`、`skills/fix/SKILL.md`）：派發前解析 `{coderSkills}`／`{testerSkills}`（Vue stack 用 Vue 清單、通用模式 Coder 只載 `guidelines`／Tester 留空）；subagent prompt 的「必載 skill 失敗→停下回報」改為「Skill 載入失敗→略過該項繼續，不要停」（stack pack 選裝，缺項屬正常）。
- **`.vue` 觸發條件泛化**（`skills/feat/SKILL.md`、`skills/fix/SKILL.md`、`skills/verify-flow/SKILL.md`）：Reviewer 的 `web-design-guidelines` 追加與 verify-flow 觸發由「`.vue` 的 template/style」泛化為「UI 元件檔的模板／樣式區塊（Vue 專案即 `.vue` 的 template/style）」，保留 `.vue` 為例。
- **輕耦合泛化**：`skills/feat/references/tester-conventions.md` 的「Nuxt composable 三層策略」標為 Vue/Nuxt 專屬、vitest 指令註明以偵測到的測試框架為準；`skills/guidelines/SKILL.md` 的 composable 等 Vue 用語泛化為「composable／hook 等模組」、框架內建能力不綁 Vue；`skills/feat/references/command-conventions.md` 的 nuxi typecheck 標明僅 Nuxt 適用、非 Nuxt fallback 對應型別檢查。

## 0.20.0 — 2026-07-13

t-cert Google Font 案驅動的提問入口翻轉。實錘：使用者質疑進行中 change（dashboard-overview）design.md 的兩項決策（「為什麼用 Google Font」「離線是不是過度設計」），被 0.19.0 規則 8 分類為純問答——唯讀調查答得很好，但「字型該刪」「離線是半套」這些 spec 層結論無處可落、等 /clear 蒸發。收斂關鍵：「是不是開發專案」不用逐句判斷，有規格後端＝開發專案是 hook 已偵測的環境事實（專案內開 session 九成以上綁定專案，基率直接寫成預設值）；訊息層只剩一個看得見的判斷——問題類型豁免，動機不猜（動機看不見，猜就會錯；動機若是開發，動手邊界重判兜底，豁免判錯的代價是晚點進場不是永遠漏接）。

### Changed

- **提問預設進場**（`scripts/intent-guidance.sh`、`docs/intent-guidance-adapter.md`）：專案相關話題——開發、修改、提問、評估、討論——一律預設宣告進規格討論流程，不再限「開發／修改意圖」；質疑既有設計決策的疑問句（「為什麼這樣做」「是不是過度設計」）與「幫我評估」語意等價，歸討論不歸診斷，診斷軌收窄為「故障查根因」。判斷點從動手邊界單點變為「話題入口＋動手邊界」兩單點，頻率紀律補「同話題延續不重判、不因聊得久重判」。
- **豁免統一為雙白名單**（同上兩檔）：規則 3 併列直改豁免（三錨，沿用）與直答豁免（看問題類型、不猜動機：①純知識／事實查詢，spectra 可順路提 `/spectra-ask`②專案外雜務——求產出不求立場）；高信心才豁免、不確定就進場，與三錨的「『感覺很單純』不是錨」同一哲學。

### Removed

- **規則 8「純討論靜默」整條刪除**（`scripts/intent-guidance.sh`）：職責由直答豁免接手，靜默僅剩流程內部與無後端降級（none 後端無 discuss 可進，提問照常直答，降級行為不變）。錯誤成本不對稱同 0.19.0 宣告制：誤入 discuss＝一句宣告（discuss 唯讀）；漏接＝spec 層結論蒸發。

## 0.19.0 — 2026-07-13

首次 `/srun:retro --archive` 歸檔消化（收件匣 6 筆：2 feat＋1 fix＋3 guidance 對照實驗）驅動的改版。三筆 t-cert 引導對照實驗的核心發現：其一，discuss 唯讀、誤入成本近零，誤直改成本不可逆（匯出案落地了 discuss 對照組明確否決的方案）——錯誤成本不對稱，入口預設應倒向 fail-safe 側；其二，三件漏接全發生在「跳選項」之前的分類層（自判豁免、問在修法層、誤套驗收行），把體驗押在每次分類正確的選項制上，比押在粗但穩的預設上更脆；其三，調查品質的決定變數是有無 change context 而非走不走 discuss（有：查詞彙表、跨模組慣例比對；無：重新發明詞彙、單模組收斂）。據此把入口從選項制改為宣告制。SPECTRA／openspec 均為外部凍結件——change 掃描落在引導層、借力 spectra-discuss 既有的帶 name 載入條件句，兩後端零改動。

### Changed

- **入口意圖引導層改宣告制**（`scripts/intent-guidance.sh`、`docs/intent-guidance-adapter.md`）：開發／修改意圖（含求建議、求評估的開發話題）預設宣告一句進規格討論流程（spectra: `/spectra-discuss`；openspec: `/opsx:explore`），不跳選項、不徵求同意，宣告尾帶「要我直接動手就說一聲」當 escape hatch；AskUserQuestion 降為兜底（真模糊、多 change 歸屬、流程中段既有岔路）。動手邊界補「調查完才想動手＝回入口重判，勿套驗收交界」（上傳案誤套驗收行實錘）。none 後端無討論流程可進，維持降級選項制。
- **直改豁免收斂為三錨白名單**（同上兩檔）：①祈使句式 ②標的明確到檔案／元件 ③不刪不換既有結構（刪 class／結構體系、置換視覺語意、對齊到另一套設計都不算微調）——符合才豁免，取代原「單行修改、純樣式微調永不觸發」的 AI 自由心證豁免（KPI 案實錘：刪整套 pr-kpi class 體系被自標「純樣式對齊」）。

### Changed（機考回饋修正）

- **規則 2 補「不就地代辦」**（`scripts/intent-guidance.sh`）：宣告後即執行流程指令，不在對話中就地代辦 discuss／decisions 的內容——19 題 sonnet headless 機考（13 PASS／3 EDGE／2 FAIL、越線動手 0 件）中五題未過的共同病灶即「流程代辦」：安全紀律滿分（零改動、有停下問授權），但把該進流程做的事在對話裡就地做完。
- **規則 5 補中段表態優先級**（同上檔）：討論進行中的方案表態不重新觸發規則 2——進不進流程在意圖首次浮現時已判過，中段只確認要不要開始。機考 #04 暴露規則 2/5 對「我比較偏向 X」句式各有主張（考生依規則 2 宣告進 discuss、考卷預期依規則 5 問「要開始了嗎」），裁決規則 5 優先：對話開頭已決定過進不進流程，中段不需再問一次。

### Added

- **進場前 change 掃描**（`scripts/intent-guidance.sh`）：進規格討論流程前先列進行中 change（spectra: `spectra list`；openspec: `ls openspec/changes/`）——零個＝新題目直接進；唯一且與話題吻合＝帶名進場（spectra 帶參數、openspec 寫進話題）；多個或不確定＝跳選項一次。吻合判斷只到 change 名層級，入口保持輕；「追加既有 change vs 開新 change」是 discuss 的產出、不在進場時拍板。三案對照實錘：context 載入需求在流程開頭，而規格後端的歸屬詢問在流程末端。
- **Tester 守則補 settle 前 lint 自查**（`skills/feat/references/tester-conventions.md`）：對自己新增／修改的測試檔跑 scoped lint（per-file，避開 pre-existing 噪音），紅燈自修後才交付——對齊 Coder 既有紀律（EOC_TV 案：Tester 產出的測試檔帶 2 個 unused-vars 出廠，comment 整理階段才被抓到）。
- **Tester 守則補量詞 fixture 條文**（同上檔）：spec 條文帶量詞（每個／全部／各自）時，fixture 至少含複數個體、且對每個個體斷言——單元素 fixture 對「只有首則」與「每一則」兩種實作輸出相同，數學上不可區分（EOC_TV 案：「each reporting step content」CRITICAL 溜過 Tester，因既有測試僅單 step fixture）。先驗普遍盲點（LLM 寫測試偏好最小 fixture），非單案特例。
- **retro 事件表 `guidance_*` 對齊宣告制**（`skills/retro/SKILL.md`）：`guidance_miss` 補「該進流程卻就地處理」形態；`guidance_false_trigger` 改以「escape hatch 被撤回」為行為實錘（並註明撤回率是誤觸發下界——容忍型不撤回、量不到）；`guidance_hit` 記錄去向含帶入的 change 名（宣告制成敗繫於 change 掃描準確率，掛錯 change 比誤入更有害），掛錯 change 先記 observations、再犯升格。不改則收集工具講選項制舊語言，0.19.0 成效無法量測。

## 0.18.0 — 2026-07-12

對照外部 kit（multica-ai/andrej-karpathy-skills，Karpathy 四原則濃縮版 CLAUDE.md）逐條評估後，結論是其三原則（Simplicity First／Surgical Changes／Goal-Driven）均為 `guidelines` 既有超集，Think Before Coding 的「問人」模式已由 `/srun:decisions`（pipeline 層）＋自主判斷邊界（agent 層）分層承接，不採納。唯二 delta：其一，「發現無關死碼 → mention it, don't delete it」——`guidelines` §3 只說不要刪，資訊被允許靜默蒸發，與 §1「關鍵假設不靜默吞掉」精神矛盾，本版採納；其二，bug 修復的紅綠驗證（先寫重現測試確認紅燈再修——現行 Coder 修完 Tester 才補測試，測試出生即綠、從未證明抓得到原 bug）為實質缺口，**本版未採納、另案評估**（落點在 Coder 端 test-first 或 Tester 端 revert 驗紅，成本取捨未定）。

### Added

- **`guidelines` §3 新增「順手觀察：回報不動手」**（`skills/guidelines/SKILL.md`）：在本次實際觸碰／閱讀的檔案裡撞見無關死碼／可疑邏輯／過時註解時，寫進輸出的「順手觀察」段（選填）——一行一項、註明位置、不附修法（附了就是誘惑下一步順手動工）。邊界從嚴：僅限路過看到的，不准為了填這段掃無關檔案；定位是給人的情報不是待辦，不觸發任何後續派發。
- **feat／fix Coder 輸出新增「順手觀察」選填項，完成報告原樣透傳**（`skills/feat/SKILL.md`、`skills/fix/SKILL.md`、`docs/ai-development-pipeline.md`）：復用設計決策摘要既有的 Coder → orchestrator 出口，不新增通道；orchestrator 把觀察原樣帶進完成報告交人判斷，明文不觸發 retry 或派發（與 verify-flow flaky 標註同款「標註交人」形狀）。

## 0.17.0 — 2026-07-12

對照外部 kit（DietrichGebert/ponytail）評估後，採納三項機制補 `guidelines` 的洞：其一，最小可行段只有原則式敘述，缺一個有順序、可停下的決策程序，且完全沒有依賴紀律——「新增依賴前先查 stdlib／平台原生／已裝依賴」這個 LLM 高頻通病無條文可管；其二，守則只往「砍到最小」單向推，沒有反向地板，存在 Coder 為了 diff 最小而砍掉輸入驗證／錯誤處理的風險；其三，七階梯把 Coder 更用力推向最小後，「刻意捷徑靜默轉正」風險升高，而捷徑的唯一去處（設計決策摘要）pipeline 結束即蒸發——採納債務註記慣例作配重，但**只做慣例不做回收命令**（回收命令是為未量測的問題建機制；等 `grep TODO(debt)` 顯示標記實際累積再議）。另採納其對照組 benchmark 的方法論精神進 retro 歸檔：提案必答「最便宜等效替代」。複雜度標籤 taxonomy 不照抄五標籤，改以七階梯編號讓 review 端與生成端同語彙。強度模式切換、多平台 adapter 決議不做。

### Added

- **`guidelines` §2 新增債務註記慣例**（`skills/guidelines/SKILL.md`）：刻意選較小做法且自知有天花板時，現場留 `TODO(debt): <簡化了什麼>。上限：<規模／情境>。升級條件：<何時該還>`——三要素缺一不可（沒上限無法判斷風險、沒觸發條件即永久延遲）；僅限有天花板疑慮的取捨，日常七階梯決策不留。固定前綴使債務可 `grep` 盤點，也讓日後 review 掃到最小實作時能識別「有記錄的取捨」而非漏做，減少誤判 finding 進申辯通道。
- **`comment` 保護清單新增 `TODO(debt)`**（`skills/comment/SKILL.md`）：明列一律保留並納入保護清單前後計數（同 build-time pragma——誤刪測試驗不到）；註記是否已還清歸 Coder 的 code 層決策，不歸註解整理。
- **`retro` 歸檔提案新增「最便宜等效替代」檢核**（`skills/retro/SKILL.md`）：每條 kit 優化提案必答「有沒有更便宜的修法達到同等效果（一句條文 vs 一段規範 vs 新機制）」，答不出為何便宜版不夠的提案不成立——接在歸因分類之後的第二道防肥關卡，方法論源自 ponytail benchmark 的廉價對照組設計（完整 skill 必須贏過一行 prompt 才算數）。
- **`review` 過度設計 finding 對齊七階梯**（`skills/review/SKILL.md`）：過度設計類 finding 標註違反第幾階（階梯序內嵌模板——reviewer 不載入 guidelines），讓 finding→修復→申辯迴路與生成端守則共用語彙；並教 Reviewer 識別 `TODO(debt):` 註記——帶合格註記的最小實作是有記錄的取捨，不立 finding，除非升級條件已兌現。

### Changed

- **`guidelines` §2 最小可行實作改為七階梯決策程序**（`skills/guidelines/SKILL.md`）：動手前依序檢查「需要存在→codebase 已有→標準庫→平台原生→已裝依賴→一行解→最小實作」，停在第一個成立的階梯；新增依賴為最後手段，spec/design 沒指名的新依賴必須在設計決策摘要說明為何前四階不夠。原「不要／要」清單內容併入階梯與「寫最小實作時」小節，無條文刪減。
- **`guidelines` §2 新增「最小化的底線」清單**：信任邊界輸入驗證、防資料遺失的錯誤處理、安全措施、無障礙基本項——永遠不准為了 diff 小而省。

## 0.16.0 — 2026-07-12

對照外部 pipeline kit（hanamizuki/solopreneur）逐項評估後，採納兩項機制補洞：其一，retro 歸檔缺「模式 → 修法」的對應規範——所有聚類模式都反射性地「加一段條文」，會讓 kit 越修越肥、執行漂移越修越糟；其二，review finding 沒有對稱於 test-defect 的異議出口——修復 agent 遇到誤判 finding 只能照修或吃 retry counter，迴路可能被固執的 finding 卡死。同場評估的 spec 層對抗審查（需自訂 spectra workflow schema）與 context7 查核紀律均決議不做。

### Added

- **review-finding 申辯通道**（`skills/feat/SKILL.md`）：修復 agent（Coder 或 Tester）認為被指派修復的 finding 不成立時，可引依據原文申辯 review-defect（spec 段落／CLAUDE.md 條文，或誤讀處的檔案:行號與實際行為；引不出依據不受理）。受理後重派 Opus Reviewer targeted 仲裁——只裁該 finding、判維持／撤回、不計 Reviewer retry counter；維持而修復 agent 仍有異議 → 停下來問人。CRITICAL 與 WARNING 皆適用；申辯輪照計輪防拖延。Tier 2（fix）維持無申辯通道，與 test-defect 同款分級。
- **retro 事件表新增 `review_defect`**（`skills/retro/SKILL.md`）：記上訴結果（finding 撤回／維持／升級問人），累積通道使用率與撤回率數據供日後調校。
- **retro 歸檔模式新增歸因分類步驟**（`skills/retro/SKILL.md`）：聚類出的模式先歸因再開修法——條文不清 → 重寫該段；條文缺席 → 新增條文或事件；執行漂移 → 先查條文結構（過長／關鍵句被埋沒），同處反覆漂移才升 hook 等機制層；一次性失誤 → 不動 kit。

### Changed

- `docs/ai-development-pipeline.md` 同步申辯通道：Phase 2 管線圖 Reviewer 區塊、失敗處理策略的 Review FAIL 與 PASS with WARNING 分支；版本 0.15.1 → 0.16.0。

## 0.15.1 — 2026-07-11

入口引導層 v1 的實測記錄通道。動機：v1 唯一驗收指標是「漏接率」，但引導漏接與誤觸發多發生在**未進 pipeline 的 session**（純討論、診斷、被越線的對話），retro 既有的 feat/fix 完成觸發點看不到它們——只靠自動記錄，量到的漏接率會系統性偏低。本版把記錄通道補上，不建自動偵測機制（為未量測的問題建機制正是 kit 在批的病），dogfood 階段靠事發當下手動補記。

### Added

- **retro 事件表新增三個引導型別**（`skills/retro/SKILL.md`）：`guidance_miss`（漏接：意圖浮現未宣告／未跳選項／越線動手）、`guidance_false_trigger`（誤觸發：Tier 1 被跳選項、純討論被逼問）、`guidance_hit`（命中——漏接率的分母）。通道差異明寫進 skill：miss／false_trigger 主通道為手動補記；hit 引導進線 pipeline 時由完成報告順帶記。
- **條目格式支援非 pipeline 補記**：`tier` 增列 `"guidance"`，此類條目 `stats` 省略、`subject` 記當時對話主題。

### Changed

- 實測方法的記錄通道就此定案（同步記於維護者內部決策 doc），殘留樣本量與判定標準；版本 0.15.0 → 0.15.1。

## 0.15.0 — 2026-07-11

入口意圖引導層 v1。動機：紀律是 opt-in 的——最需要流程的時刻，恰是使用者腦中沒有「我要開發」意識、不會想到打指令的時刻；意圖模糊時 AI 用預設（行動）填補，造成「只想討論／診斷卻被動了 code」的越線。本版把 kit 的路由判斷力送到入口與岔路口：引導制、無任何強制層。收斂過程、措辭定稿與事實查證記錄於維護者內部決策 doc（不隨 repo 發佈）；入口考卷 15 題，已以實際注入文本真考可考的 10 題——首考 8/10，「幫我處理一下」誤讀為修復授權，規則 3 補「模糊委託」句式後復考通過；漏接率與其餘 5 題實測待 dogfood。

### Added

- **SessionStart hook**（`hooks/hooks.json` ＋ `scripts/intent-guidance.sh`）：注入六條引導規則——動手邊界單點判斷、意圖清楚宣告後照做、模糊跳 AskUserQuestion 選項（說意圖不說指令名）、診斷結論即停點（「偏向做 X」非動工授權）、診斷臨時 log 紀律（唯讀流程宣告暫出）、頻率紀律與純討論靜默。matcher 不設限＝ startup／resume／clear／compact 四開，compact 後重灌規則緩解長 session 衰減。
- **後端偵測與適配**：腳本確定性偵測（CLAUDE.md 的 `SPECTRA:START` 標記 → spectra；`openspec/` → openspec CLI；皆無 → 入口降級為「初始化／直改／診斷／討論」），只注入已解析後端的交界圖——入口與交界 1、4b 為岔路跳選項，直路只宣告，pipeline 內部靜默。適配表維護對照見 `plugins/srun/docs/intent-guidance-adapter.md`。
- **實測背書**（記錄於決策 doc L 節）：SessionStart 對 subagent 不觸發、注入內容不進 subagent context（本機實驗定案）——pipeline 的 Coder 讀不到引導規則，「hook 攔到自家 subagent」的打架問題不存在。

### Changed

- plugin／marketplace description 補 SessionStart intent-guidance hook 一項；版本 0.14.0 → 0.15.0。

plugin 命名空間 `srn` → **`srun`**。動機是直覺性：`srn` 三個子音連寫唸不出來、也丟失了專案名 `specrun` 的記憶點「run」；`srun` 可直接唸成 spec-run 的縮音、打字手感更順，語意連回專案名。與 Slurm 內建 `srun` 的撞名僅屬理論——此處是 slash command 命名空間（`/srun:`）而非 shell 指令，受眾為前端 SDD pipeline 不碰 HPC。本次僅改 plugin 名，marketplace 名（＝ GitHub repo 名）維持 `specrun`，不涉及 repo 改名。

### Changed（破壞性——指令名稱變更）

- **斜線指令前綴 `srn:` → `srun:`**：`/srn:feat` → `/srun:feat`，其餘 fix／review／comment／verify-flow／retro／decisions 同理。安裝後需以新前綴呼叫。
- **內部 skill 載入限定名同步**：feat／fix／decisions 的操作型載入指示一律 `srun:review`／`srun:comment`／`srun:guidelines`／`srun:verify-flow` 等。
- **plugin 目錄改名**：`plugins/srn/` → `plugins/srun/`，`marketplace.json` 的 `source`、`scripts/sync-descriptions.mjs` 讀取路徑、plugin.json／marketplace description 同步更新。
- **安裝識別碼變更**：`/plugin install srn@specrun` → `/plugin install srun@specrun`。`marketplace add jay123578951/specrun` 與 repo 不變（marketplace 名仍為 `specrun`）；`/plugin list` 應看到 `srun@specrun`。

## 0.13.0 — 2026-07-06

antfu/skills 上游同步後，將兩個新 skill 接進 pipeline 的自動載入邏輯。動機是這兩個 skill 直接對應本 kit 的 Vue/Nuxt 定位缺口：`nitro` 補齊 Nuxt server 引擎面（原本 Coder 碰 `server/` 只有 `nuxt` 的框架整合視角，缺 route rules／快取層／event handler 的引擎細節），`antfu-design` 補齊 UnoCSS 的設計慣例面（原本 `unocss` 只管 rule 語法，缺 semantic token／雙主題／anti-slop 的設計判準）。

### Added

- **Coder 預判表新增 `nitro`、`antfu-design` 兩條偵測規則**（`skills/feat/references/coder-skills-map.md`，feat／fix 共用）：
  - 涉及 Nuxt/Nitro server 端（`server/` API routes／event handlers、`nitro.config`、`routeRules`、server 快取、tasks／websocket、部署 preset）→ 自動載 `nitro`。
  - 涉及以 UnoCSS 建構／重構 UI（semantic token、雙 light/dark 主題、視覺樣式、micro-interaction）→ 自動載 `antfu-design`。
- **Reviewer 端同步追加規則**（`skills/feat/SKILL.md`）：改動觸及 UnoCSS UI 時追加 `antfu-design`（設計慣例／token 遵循），觸及 server 端時追加 `nitro`（route rules／快取／event handler 慣例），與既有 `web-design-guidelines`（a11y／UX）互補。

### Changed

- `feat`／`fix` skill 表格「可選 Skills」欄與 `docs/ai-development-pipeline.md` 的 Coder 清單、Reviewer 觸發、Conditional skills 偵測方式三處同步鏡射，保持單一來源一致。
- 規則內明寫分工邊界避免與既有 skill 重疊：`unocss` 管 rule 語法／`antfu-design` 管設計慣例與 token 命名；`nuxt` 管框架整合面／`nitro` 補 server 引擎細節。
- **README 外部 skill 依賴同步**：原本前置依賴只列 6 個必載 skill 且缺安裝指令，補上 `#### 安裝外部 skills` 區塊——明列 `pnpx skills add antfu/skills --skill='*' -g`、點破「`antfu` 只是集合裡的一個 skill 不等於全部」、並將依賴拆成「必載 6 個」與「條件式追加 10 個」（含 `nitro`、`antfu-design`）兩層完整列出；驗證指令的 `ls ~/.claude/skills` 預期清單同步補上條件式 skill。修正條件式那層在文件中不存在、使用者只裝 6 個導致條件式受益靜默落空的缺口。

## 0.12.0 — 2026-07-06

專案改名 `claude-sdd-kit` → **specrun**、plugin 命名空間 `code` → **srn**。動機是命名撞名與冗餘：舊 skill `code-review` 與 Claude Code 內建 bundled skill `/code-review` 同名，而 kit 內部一律以裸名稱透過 Skill tool 載入，orchestrator 有解析到內建版、靜默替換 review 規範的正確性風險（稽核報告 P1）；同時 `commands/` 包裝層與 skills 雙重註冊，造成 `/code:feat`＋`/code:code-feat` 雙入口與 description 雙倍常駐 context（P2）。改名一次收斂兩者。

### Changed（破壞性——指令名稱變更）

- **斜線指令前綴 `code:` → `srn:`**：`/code:feat` → `/srn:feat`，其餘 fix／review／comment／verify-flow／retro／decisions 同理。安裝後需以新前綴呼叫。
- **移除 `commands/` 包裝層（P2）**：7 個 command 檔刪除，skill 直接作為斜線指令（官方已將 command 併入 skill）。`argument-hint` 由 command 搬入對應 skill frontmatter；skill 目錄去 `code-` 前綴（`code-feat/` → `feat/`），命名空間 `srn:` 已足以與內建及外部 skill 區隔，前綴屬冗餘。
- **內部 skill 載入改用限定名（P1）**：feat／fix 的操作型載入指示一律 `srn:review`／`srn:comment`／`srn:guidelines` 等,杜絕撞內建 `/code-review`；外部 skill（vue／antfu／vitest…）維持裸名（個人層、無命名空間）。純敘述性提及維持裸短名。
- **安裝識別碼變更**：`/plugin install code@claude-sdd-kit` → `/plugin install srn@specrun`。GitHub repo 已改名（`claude-sdd-kit` → `specrun`），`marketplace add jay123578951/specrun`、plugin.json homepage/repository、README 連結同步更新。
- **回饋收件匣路徑正名**：`~/.claude/sdd-kit-feedback/` → `~/.claude/specrun-feedback/`（retro skill 收件匣與歸檔檔）。原路徑無累積資料，屬乾淨正名。

### Changed（invocation control——P3）

- `guidelines` 加 `user-invocable: false`：純背景行為守則，只被 Coder subagent 以 Skill tool 載入，從 `/` 選單隱藏（description 仍常駐 context 供載入）。
- `feat`／`fix` **維持 model-invocable**（不上 `disable-model-invocation`）：保留自主優先哲學下的自動 tier 路由能力；副作用由 pipeline 內建 phase gate 與 spec-first 前提條款把關。

### Changed（P4／P7 順手收斂）

- 跨 skill 引用改用 `${CLAUDE_SKILL_DIR}/../feat/references/…` 基底，消除 cwd 依賴。
- `argument-hint` 與 `$ARGUMENTS` 收斂進 skill 層（command 移除後的自然歸位）。
- `sync-descriptions.mjs` 收斂為純版號一致性檢查（command 生成同步已無對象）。

### Notes

- CHANGELOG 舊條目維持原名不動（歷史紀錄，改名等於竄改）。
- 本次不改任何 gate 順序、停損上限、STOP 條款、model 策略與交付流程；純命名／結構重構。

## 0.11.0 — 2026-07-04

Skill 減重版。依「skill 條文只寫給執行期 AI」與 SSOT 原則全面去重：設計論證出文、規範副本收斂、reference 檔漸進揭露；唯一行為變更是 retry 升級規則收斂為全 pipeline 單一開關。八個 skill 全數落在 SKILL.md 500 行建議值內（最大 334 行）。

### Changed（行為變更——升級模式）

- **Retry 動態升級收斂為全 pipeline 單一開關**（取代 0.10.0 的「同一迴路 counter ≥ 2 分帳」）：任一 gate 進入第 2 輪修復即開啟**升級模式**——此後所有修復派發一律升 Opus（綁派發不綁角色）、Opus Reviewer 重派一律帶 adversarial、免重讀限制解除；開啟後不關閉。理由：升級訊號出現後多花的 Opus 呼叫是便宜貨幣，逐迴路記帳的複雜度才是永久 drift 面——orchestrator 只需維護一個布林狀態。targeted re-check／re-run 是驗證派發，維持 Sonnet 不受影響。
- **輪數累計規則推廣至所有 gate**：「同 Pipeline 內累計、不因修復成功重置」原僅明文於 Reviewer 迴路，其他迴路未定義；統一為所有 gate 適用（收斂原有歧義）。各 gate 3 輪停損、不計輪清單（就地自修／BLOCKED／flaky／targeted 驗證派發）皆不變。
- 同步位置：`code-feat`（Retry 迴路、Model 表）、`code-fix`（Model 策略、Retry 迴路）、`code-review`（adversarial 觸發條件）、pipeline doc（流程圖、Model 升級條件、Adversarial 升級）、README。`code-retro` 的 `counter_2`／`counter_3` 為收件匣 JSONL 固定詞彙不改名，語義在升級模式下仍成立（第 2 輪＝升級、第 3 輪＝停損）。

### Changed（文件結構——執行契約不變）

- **code-feat 減重（508 → 334 行）**：刪除條文內嵌的說服性論證與維護者導向說明（論證已存於 CHANGELOG 與決策記錄，維護時走 git blame 溯源）；Retry 迴路六小節收斂為「通用規格＋各 gate 差異表＋test-defect 申辯通道」，操作規則全數保留；Guardrails 只留獨有不變量，砍複述正文的條目。
- **feat／fix 共用段落抽 reference 檔（SSOT＋漸進揭露）**：新增 `code-feat/references/` 三檔——`coder-skills-map.md`（額外 skills 預判表，orchestrator 派發前讀）、`tester-conventions.md`（Tester 測試守則，orchestrator 注入絕對路徑、subagent 開工前必讀，讀不到即停下回報）、`blocked-report.md`（阻塞輸出模板，宣告阻塞時才讀）。code-fix 以相對路徑引用，共用檔以 Tier 3 目錄為權威所在；各 tier 特有段（feat 防錨定工作順序、fix spec 驗收依據注入）留在各自檔內。code-fix 357 → 287 行。
- **code-verify-flow 檔內去重（263 → 171 行）**：本體「判準精神」「灰色地帶」「前置檢查與擋路情境」三節與 Subagent Prompt 模板逐字重複——刪除本體版，模板為單一來源；「工具未就緒＝優雅退化」的呼叫方語義併入 verdict 表 BLOCKED 列。
- **code-review 收斂為純呼叫方文件**：`opus-reviewer` 由「開工前載入 code-review」改為「派發 prompt 由呼叫方自模板展開、已內含完整規範，subagent 不載入」；通用模板新增追加 skills 條件區塊（`web-design-guidelines` 由 prompt 指示 subagent 載入）；`code-feat` Step 6 刪除內嵌 Reviewer prompt（第三份規範副本），改為 change 模式展開指示。每次 Reviewer 派發省下 subagent 整份 code-review（約 8.7k 字元）載入，review 規範三份副本收斂為一份，「受眾說明」段不再需要。

### Notes

- **減重判準（立為原則供日後複利）**：skill 條文只寫給執行期的 AI——判斷指引（「拿不準就保留」「判定保守」）留，規則的辯護詞與出處路標刪；抽象設計哲學不另立前言，精神體現在具體規則；規範副本要嘛是產物、要嘛不該存在（與 G13 同軸）。
- 減重不動任何 gate 順序、停損上限、STOP 條款與交付流程；除升級模式外執行契約不變。

## 0.10.0 — 2026-07-03

依 2026-07 設計審查逐項討論定案（25 條）分批實作。本版為審查落地版：文件層大掃除（drift 修正、權威宣告、措辭誠實化）、Tier 2 定位重寫與 spec-first 前移、Pipeline 行為修正（gate 序列化、typecheck、test-defect 仲裁、升級規則統一）、新能力（opus-reviewer plugin agent、retro 回饋迴路、description 生成腳本、路由案例集）。

### Fixed（Drift 逐條修，讓文件說實話——無行為改動）

- W6：`commands/feat.md` description 與 pipeline doc 流程總覽補上 0.9.0 漏同步的「∥操作流程驗證」；CHANGELOG 0.9.0 兩條 Changed 條目從 Removed 段移回 Changed 段。
- W16：`code-fix` 步驟重排——「報告結果」移到最後一步（原 Step 4 在註解整理與 Spec 檢查之前，與完成模板矛盾）。
- W17：Tier 3 分支命名統一為 `feat/<change-name>`（pipeline doc 兩處 `feature-<描述>` 改齊 skill 版）；流程總覽改為先 `/opsx:explore` 再建分支（與 Phase 1 詳細步驟一致）。
- W18：`code-feat` Step 6.5 觸發信號自己寫清楚，不再宣稱「沿用 Reviewer 偵測信號」（兩者條件本不相容）；明文**純樣式 changeset 不觸發操作流程驗證**——樣式驗不出流程斷裂，UI/UX 交 Reviewer 的 `web-design-guidelines`。
- W8：pipeline doc 載入表改與 `code-feat` 實際設計一致（操作流程驗證／註解整理由 orchestrator 載入 skill、展開模板注入，subagent 不自行載入）；`code-review` 各章節加受眾標頭（呼叫方 vs subagent），開頭補受眾說明。
- W20：pipeline doc 的 Spec 影響檢查移除前身專案殘留（`docs/plans/` 硬編碼、風力等級範例），泛化為「openspec/specs/ ＋ 專案 CLAUDE.md 定義的設計文件位置」；README Spec 同步段同步修正。
- C3：五處「繁體中文 UI 文字」硬編碼改為「CLAUDE.md 定義的 UI 語言慣例」（`code-review` 兩處、`code-feat` 兩處、pipeline doc 一處）——通用流程出貨於 kit、專案知識留 CLAUDE.md。
- W21：README 依賴表與驗證指令補漏 `vue-best-practices`；Tester 行補 `antfu`。
- W22：pipeline doc 修正 `/code:fix` command 路徑；`commands/fix.md` argument-hint 由 `[change-name]` 改 `[問題描述]`（code-fix 不吃 change name）；`marketplace.json` 的 `metadata.version` 由停滯的 0.4.0 對齊 plugin 版號。
- W13（措辭）：三處「誤刪功能型指令註解會在重跑測試時暴露」改為誠實版——「大多數誤刪會在此暴露；build-time pragma（`@__PURE__`、`webpackChunkName` 等）除外，測試驗不到，靠保護清單防守」（`code-comment` 兩處、pipeline doc 一處、`code-feat` Step 6.7 一處）。防線什麼等級就寫什麼等級。

### Changed（Tier 2 定位重寫＋spec-first 前移）

- **Tier 2（`code-fix`）定位確立**：「對話定案、乾淨執行、快速人工驗證」的執行品質層——品質高於主對話直改（fresh-context Coder 載守則＋Tester＋branch 隔離），重量低於 feat 驗證鏈（無 Reviewer、無操作流程驗證）。新增兩種進入場景：(i) 獨立小功能／改動；(ii) 進行中 change 的驗收修正（不讀 Tier 3 執行狀態，counter 與 model 棘輪歸零重起）。
- **路由判準改寫**（取代「2-5 檔、無需設計決策」）：決策已在對話收斂＋不需建立**新的** OpenSpec artifact → Tier 2；需要 spec 記錄（新增 API/元件、行為值得規格化）、決策分支多、需拆批 → Tier 3；單行/純樣式 → Tier 1。**檔案數降為輔助訊號**。明文化「微決策路徑」：1-2 題在對話收斂定案後即可派發（W10 結案）。
- **Spec 影響檢查前移（spec-first）**：`code-fix` 新增 Step 3「派發前 Spec 影響判斷」——場景 (i) 有影響先改 `openspec/specs/`、場景 (ii) 先回寫 change artifact，更新後的 spec 段落作為驗收依據注入 Coder prompt（Coder 拿權威版、Tester 稽核有 ground truth、仲裁錨更硬）；原 commit 前檢查降為 Step 7「輕量複核」（防實作範圍外溢）。三層 Tier 哲學統一：全部 spec 先行，差別只在儀式重量。
- 同步位置：`code-fix` SKILL（description、定位段、適用判斷、流程 Step 1-8、輸出模板、Guardrails）、pipeline doc（判斷標準表、流程總覽、Tier 2 專節、Spec 影響檢查段）、README（理念段、指令表、Spec 同步段）。

### Changed（Pipeline 行為修正——`code-feat` 大批次）

- **W1＋W9 Gate 序列化**：統一原則「靜態關卡（測試＋review）跟著每一次修復重新蓋章；動態關卡（操作流程驗證）永遠壓軸，驗的必是最終 code」。(1) 任何 gate FAIL 的修復完成後，修復 agent settle 前**自跑三件套（lint + typecheck + test）**——紅燈就地修不計 retry、就地修不掉回主對話記帳；全綠即 settle 不重派 Tester（修復後防的是機械回歸，Tester 的獨立價值在首輪設計測試）。(2) Reviewer 與操作流程驗證由平行改**序列**：Reviewer 迴路完全 settle 後才派發 verify-flow，其 PASS 不可能過期——「綠燈作廢」規則與 W9「同輪雙 FAIL 合併派發」條款因此都不需要存在。(3) verify-flow FAIL 的修復走完整靜態關卡（三件套 → Sonnet targeted re-check）後才 targeted re-run。Guardrails 平行派發補「檔案不相交」前提（通用防線）。取捨：快樂路徑 wall-clock 由 max 變相加——自主 pipeline 無人即時盯梭，wall-clock 是最便宜的貨幣，規則才是永久 drift 面。
- **W3 test-defect 仲裁通道＋Tester 重定義為獨立稽核者**：retry prompt 明文開申辯通道——Coder 判斷「測試與驗收依據不符」（不論測試作者）可回報 test-defect，**必須引用驗收依據原文**、引不出不受理；主對話改派 Tester 修測試（測試檔守護者一律是 Tester）。權力結構：Coder 有上訴權無裁判權，裁判是驗收依據原文（spec 說了算），終審是人。Tester 工作順序重排防錨定：①先讀 specs 獨立列應驗行為清單（**此階段禁看任何測試檔**）→②對照找缺口與錯斷言→③補寫/修正→④跑全套；Coder 明文允許順手寫自證測試（輸出列出供稽核）。
- **計數判準統一**：「品質失敗回到主對話、需派 agent 去修」＝計一圈；上訴輪同計。不計：ESLint/typecheck 自修、三件套就地修、BLOCKED、flaky 標註、targeted re-check/re-run。counter 語義＝「迴路為修品質問題轉了幾圈」，不做過錯歸屬。
- **G2 typecheck gate**：Coder 完成後與 lint 並列跑 typecheck（優先專案 `typecheck` script；Nuxt 用 `pnpm exec nuxi typecheck`，裸跑 vue-tsc 在未 prepare 的 Nuxt 專案會炸）；自修不計 retry（比照 ESLint 前例）；修復輪自跑組合為三件套。補上「兩處條文把型別委派給編譯器、但編譯器從未被執行」的空崗位；掛回合終點 gate（vue-tsc 有 OOM 前科不適合高頻 hook）。pipeline doc「指令執行慣例」擴為 lint / typecheck / test 共用並新增 typecheck 慣例段。
- **W19 升級規則統一＋W7 免重讀 escape hatch**：統一為「**同一迴路 counter ≥ 2 起，該迴路的修復派發升 Opus**」——Tier 2、Tier 3、測試迴路、Reviewer 迴路、驗證迴路一體適用；措辭**綁派發不綁角色**（上訴輪修復派發可能是 Tester）；棘輪不變。升 Opus 那輪**解除**「retry 免重讀 design/specs」限制（解禁非強制，範圍含 design.md 與 specs/）——判定需要深度推理的同時給足材料；前兩輪免重讀不變。`code-review` Grounding rules 補「spec alignment finding 必附被違反的 spec 段落原文（來源路徑＋段落內容），引不出原文的指控不成立」——orchestrator 全文轉遞後修復 agent 不必重讀 spec 檔，與 test-defect 引原文為同一 grounding 紀律、雙向對稱。
- **C5 派發中斷對帳＋C6 起跑髒檢查**：Coder/Tester 派發失敗或中斷 → `git status` 對照 tasks.md checkbox 對帳實際完成度後重派（磁碟優先）；Step 2 起跑加 advisory 髒檢查——`openspec/` 以外存在無關未 commit 修改時提醒不硬擋。
- 同步位置：`code-feat` SKILL（Model 表、Step 2/4/5/6.5、Retry 迴路全section、Guardrails）、`code-review` SKILL（Grounding rules）、pipeline doc（Phase 2 流程圖、Gate 排序原則、失敗處理策略、Model 升級條件、Coder/Tester/驗證 Agent 專節、指令執行慣例）、README（Agent 編排段）。

### Changed（散件收尾）

- **W5 composable 三層測試策略**：Tester 對 Nuxt composable 改為——①純邏輯抽獨立模組（既有規則不變）→ ②殘餘 runtime 依賴偵測 `@nuxt/test-utils` 已裝即直接測（`@vitest-environment nuxt` 只標需要重環境的檔；kit 永不主動安裝依賴）→ ③未裝才跳過＋輸出無法測試清單。**清單接上消費者**：Tier 3 在 verify-flow 觸發判斷加 OR 條件（清單非空且模組被頁面使用 → 純 composable 改動也強制觸發，受影響頁面注入 prompt targeted 驗證）；Tier 2 走報告行（見上方 W5）。封住「改 composable 可零 runtime 驗證走完全 pipeline」的空窗。
- **G7 中途規模矯正**：`code-guidelines` STOP 清單加第四款——「實際規模明顯超出派發宣告 → 回報，不硬做也不縮水交付」。Tier 判定在動手前、規模真相常在動手後揭曉；「要不要升 Tier 重走流程」是路由決策，歸 orchestrator／人。
- **G12 依賴 preflight**：四個 agent prompt（feat/fix 的 Coder 與 Tester）補「任一必載 skill 載入失敗（缺裝／改名）→ 停下回報，不在無慣例約束下繼續寫」（與 subagent 派發失敗紀律同構）；README 補相容性聲明（OpenSpec 目錄約定與 antfu/skills 命名為名字級依賴）。
- **W13（機械網）保護清單前後計數**：`code-comment` 整理前後對保護清單**逐 pattern** regex 計數並核對（不加總——總數不變可能互相掩護）；任一 pattern 變少即誤刪，補回才 settle。build-time pragma（測試驗不到）的機械防線；輸出「安全網」段新增計數行。
- **C4 debug 檔生命週期**：阻塞 debug 檔（含完整 diff）由專案根目錄改寫入 `.claude/debug/`（feat 與 fix），與 G10 截圖同家族，gitignore 一併蓋掉。

### Changed（Tier 2 品質補強——`code-fix` 批次）

- **W4 安全 review 聯動**：Tier 2 因安全敏感路徑（auth/payment/API key/session）升 Opus 時，聯動設 `{securityReview}=true`——Tester 通過後、註解整理之前，自動補派一次 **adversarial Opus review**（與 Tier 3 同款訊號同款待遇）。修補內部矛盾：同一訊號在 Tier 3 觸發 adversarial review、在 Tier 2 只升 model 就結束；安全殺傷力與改動行數無關，**分級管的是流程重量，不分掉安全底線**。FAIL 修復走完整靜態關卡（三件套 → targeted re-check）。
- **W5 Tier 2 報告行**：Tester「無法測試清單」非空且模組被頁面使用（grep 一條指令）→ 受影響頁面清單寫進完成報告新增的「人工確認提示」段。Tier 2 不派 verify-flow——洞的本質是人工確認時不知道爆炸半徑，給人 grep 清單即補上資訊差，要看多細由人決定（分級哲學）。
- **共通條文同步（與 Tier 3 對齊）**：Coder 完成後 lint + typecheck 自修；修復 Coder settle 前自跑三件套、全綠即 settle 不重派 Tester；計數判準統一（計一圈＝品質失敗回主對話派 agent 修；自修不計）；升級措辭統一（counter ≥ 2 起修復派發升 Opus，綁派發不綁角色；升 Opus 輪解除免重讀）；Tester prompt 注入 spec 驗收依據（spec-first 銜接）。
- 同步位置：`code-fix` SKILL（Model 策略、Step 4/5/5.5/6、Retry 迴路、輸出模板、Guardrails）、pipeline doc（Tier 2 專節）、`code-verify-flow`（與 Pipeline 的關係表 Tier 2 列）。

### Changed（操作流程驗證強化——`code-verify-flow` 批次）

- **W11 transient 重現確認**：判 FAIL 前**必須重現一次**——同一步驟再走一遍，錯誤再現才正式 FAIL 打回 Coder；重現不出 → 標記 **flaky**（不打回、不計 counter、不靜默判 PASS），寫進報告交人工驗收確認。重現是便宜的分類器：code 錯誤是確定性的、環境噪音是隨機的，一次重做即可分流且成本趨近零；與三態 verdict「環境噪音不污染 retry」哲學同構。輸出格式新增「flaky」段。
- **W12 dev server 身分**：輸出格式加一列「**實際驗證的 URL/port**」——純輸出、零行為規則，供人工對帳 dev server 身分。已知限制誠實記錄於決策：多 worktree 並行時仍有假綠燈風險，屆時再補條件規則。
- **G10 視覺佐證＋`.claude/debug/` 生命週期**：視覺型 FAIL（元件沒出現、跑錯區域、崩版）須附**截圖或幾何描述**（哪個元素、預期 vs 實際位置）；截圖存 `.claude/debug/`（不進版控）。生命週期兩層制：`code-feat` Step 7 報告後**主動刪**本次 change 的殘留檔＋Step 2 **lazy cleanup** 掃孤兒（對應 change 已不存在者刪，仍在者保留為接手線索）。
- 同步位置：`code-verify-flow` SKILL（判準精神、verdict 表、prompt 模板、輸出格式、與 Pipeline 的關係表）、`code-feat` SKILL（Step 2/6.5/7、Retry 迴路）、pipeline doc（驗證 Agent 專節、失敗處理策略）。

### Added

- **G5＋G8 `/code:retro` 回饋迴路（雙模式 skill ＋ 全域收件匣）**：新增 `code-retro` skill 與 `/code:retro` 指令。**記錄模式（預設，自動）**——`code-feat` Step 7 與 `code-fix` Step 8 完成報告尾端內建一行呼叫（SSOT：事件表與條目格式只活在 retro SKILL），對照列舉事件表記錄偏離快樂路徑的事件（gate FAIL 哪關第幾輪、counter 達 2/3、test-defect 仲裁、flaky、BLOCKED、G7 規模超標、驗收修正、pragma 攔截、安全 review、無法測試清單）＋快樂路徑統計行（調閾值的分母）；條目＝固定詞彙＋一行事實＋指路＋session 指針，**不寫解讀**；另設開放觀察欄收事件表外的異常（反覆出現→提案收進事件表，收集工具本身也被優化）。**歸檔模式（`--archive`，手動）**——讀收件匣→聚類找跨專案模式→需要時順 session 指針開採 transcripts（平行 subagent 分片）→附證據的 kit 優化提案→**徵求同意**→已消化條目移入 `runs-archive.jsonl`。檔案：`~/.claude/sdd-kit-feedback/runs.jsonl`（跨專案單一收件匣，自動 append 點只進不出）；>30 筆在完成報告提醒 `--archive`。定位翻轉：retro 受益對象是 **kit 不是專案**——教訓寫回 kit 的 prompt，**不寫專案 CLAUDE.md**（單專案受惠＋各專案規則各自演化是 drift 溫床）；源頭語義記錄召回率遠高於事後 transcripts 關鍵字開採。`scope_exceeded` 事件為 `docs/routing-cases.md` 新題候選（與 G9 接軌）。
- **A1 `opus-reviewer` plugin agent**（`plugins/code/agents/opus-reviewer.md`）：Reviewer 派發改走 plugin agent——frontmatter **鎖 `model: opus`**（「固定走 Opus」從派發參數的一句話變成機械保證）與**工具白名單**（Skill/Read/Grep/Glob/Bash，拿掉 Write/Edit——report-only 的工具層門檻；保留 Bash 供自跑 `git diff`，維持「只傳變更名稱、agent 自讀」的 context 經濟。誠實標註：提高失誤門檻，非 sandbox 保證）。agent 本體薄殼，仍載入 `code-review` 為規範單一來源（不破壞 SSOT）；**報告第一行自報實際 model**（零成本 runtime 降級偵測）。`code-review`／`code-feat` Step 6／`code-fix` Step 5.5 的派發參數統一改為 `subagent_type: opus-reviewer`；targeted re-check 維持 general-purpose + sonnet 不變。
- G9 路由回歸案例集 `docs/routing-cases.md`：15 句 canonical 需求 → 預期 Tier 對照表（照第 21 條新判準寫，含邊界案例：對話定案小功能→Tier 2、驗收修正→Tier 2 場景 ii、小型新 API→Tier 3 陷阱題、決策未收斂→不派發）。kit repo 維護工具，不進 plugin 出貨、不被 runtime 載入——是改 description 措辭時的校準考卷，逐句對答案全對才放行，錯誤死在 kit repo。與 retro 迴路接軌：G7 規模超標實例為新題候選。`code-feat` description 同步對齊新判準（檔案數降為輔助訊號、補「行為值得規格化／需拆批」、指路改「決策已在對話收斂的小改動改用 code-fix」），command 副本經腳本重新生成；新 description 首考 15/15。
- G13 防 drift 生成腳本 `scripts/sync-descriptions.mjs`：command frontmatter 的 description 改由腳本**從對應 skill 的 description 生成**，不再手寫——副本從「人寫的手抄本」變成「建置產物」，重跑即同步；附 `--check` 模式（發版前機械檢查，待同步差異或版號不一致即 exit 1）。版號一致性（plugin.json ＝ marketplace plugins[].version ＝ metadata.version）用比對不用生成——多處同值沒有主體可抄。判準一句話：**腳本能從主體算出副本 → 生成；敘事改寫 → G14 權威宣告；多處同值 → 比對**。立原則供日後複利：副本要嘛是產物、要嘛不該存在。首跑重新生成 4 個 command description（comment/fix/review/verify-flow——其中 fix 為第 21 條新判準版，review/comment/verify-flow 統一為 skill 版原文）。
- G14 權威宣告：pipeline doc 開頭與 README 明文文件權威層級——**SKILL.md（執行契約權威）＞ pipeline doc（方法論）＞ README（摘要）**，說法衝突以 SKILL.md 為準並視為文件 bug。宣告不防 drift 發生，但把傷害從「各信一邊」降為「都知道以誰為準」。

### Notes

- **明文不做（審查定案的擱置區，理由見決策記錄）**：A2 pipeline 狀態檔（簡單場景對話記帳即可、災難恢復由磁碟優先架構承擔；極簡設計保留供日後重評）、A3 spec-code 同 commit hook（commit 刻意留在 kit 流程外）、C2' 回歸測試紅燈驗證（git stash 操作風險；若日後撿回走 TDD 排序）、W14 決策清單落盤（compaction 實務少發生、可用 --resume 自救）、G6 sync-map（對照表本身是會腐化的副本）、G11 spec 庫寫入序列化條文（單線開發現行設計正確；多 worktree 並行不在作者實務中）。
- 「Code 和 Spec 同一個 commit」不變量不動；三層 Tier 統一為「全部 spec 先行，差別只在儀式重量」。
- 新指令（`/code:retro`）與新 agent（`opus-reviewer`）需重載 plugin（重新 install 或重啟 Claude Code）才會生效。

## 0.9.0 — 2026-07-02

新增 `code-verify-flow` skill 與 `/code:verify-flow` 指令：在 Phase 2 尾端補上「操作流程驗證」閘門，作為 Phase 3 人工驗收的前置過濾器。過去自動化只有 vitest（驗零件邏輯，mock、靜態），驗不到「零件組起來真接上跑會不會斷」；這類低級問題（流程走不通、報錯、明顯崩版）一路留到人工驗收才被發現。本 skill 透過 claude-in-chrome 在真瀏覽器實際點擊走完 spec 設計的流程，擋掉這層，讓開發者專注在 AI 碰不了的判斷題（美感、資料合理性、體驗）。刻意採「北極星 + 邊界」而非機械檢查表——職責邊界訂死、方法與灰色地帶判斷留給模型，並設計為不綁專案可攜。

### Added

- 新增 `plugins/code/skills/code-verify-flow/SKILL.md`：可攜、不綁專案的操作流程驗證 skill。職責邊界為硬護欄（只驗 spec 明文寫的：流程走得完、無 console error/未預期 4xx-5xx/卡死、spec 點名元件的存在/可見/可互動、spec 明文位置的粗粒度判定；絕不碰美感/間距/差幾 px/資料合理性）；判準精神而非死步驟，方法自選；console warning 分級（error/exception/5xx→FAIL，warning→回報不 block）；verdict PASS/FAIL/BLOCKED，且 BLOCKED 須指明子原因。「spec」抽象為「驗收依據」，無正式 spec 時 fallback 到 task/PR 描述。
- `code-verify-flow` 的環境韌性：開工 preflight 確認 claude-in-chrome 就緒，未就緒 → BLOCKED（子原因：工具未就緒）**優雅退化為跳過本關、退回純人工驗收**（非 FAIL、非靜默放行）；登入牆分三路處理（優先已驗證入口 / 登入是被測流程才用測試帳密 / 過不去判 BLOCKED），含安全硬規則（絕不自創帳密、不用開發者本人帳號、帳密不寫進報告）與反 rabbit-hole（同道牆 2-3 次即停、不觸發 dialog、不解 CAPTCHA）。
- 新增 `plugins/code/commands/verify-flow.md`：`/code:verify-flow` 指令入口。

### Changed

- `code-feat`（Tier 3 orchestrator）：新增 Step 6.5「操作流程驗證」（與 Reviewer 同層 gate，可平行、都綠才進註解整理），原註解整理順延為 Step 6.7；front matter、Skills/Model 表、Retry 迴路（新增「操作流程驗證 FAIL → Coder 修復」小迴路與計數）、輸出格式、Guardrails 均納入。觸發條件為改動觸及 UI/流程。
- `code-fix`（Tier 2 orchestrator）：**維持不變**，刻意不納入操作流程驗證——Tier 2 輕量（連 Reviewer 都省），流程驗證比 Reviewer 更重，小改動人工瞄一眼即可；需要時獨立跑 `/code:verify-flow` 或升 Tier 3。
- `ai-development-pipeline.md`：Phase 2 Agent Pipeline 圖改為 Reviewer ∥ 操作流程驗證同層 gate（可平行、都綠才進註解整理）；新增「操作流程驗證 Agent」專節；失敗處理策略、Model 分層表、Agent Knowledge Skills 載入表、工具依賴表、Tier 3 流程總覽、Skill 架構分類表均納入；Phase 3 補述「前置過濾器」定位。
- README：指令表新增 `/code:verify-flow` 列、Agent 編排段新增「操作流程驗證」項、`/code:feat` 流程圖納入。
- `plugin.json`、`marketplace.json` 的 plugin 版號升至 0.9.0，description 補上 `code-verify-flow`。

### Removed

- `ai-development-pipeline.md`：移除「實驗記錄」段（實驗 1/2/3，2026-02～03 的早期驗證紀錄）——內容已久遠、發現事項均已落地進流程，留著意義不大。Orchestrator「現狀」附註中對「兩次實驗」的懸空引用一併改為「已實測可行」。

### Notes

- 定位為**前置過濾器不取代人工驗收**：擋低級的「流程走不通」，縮小人工驗收範圍，不接手 AI 碰不了的判斷題。
- 觸發條件為改動觸及 user-facing 流程/畫面（如 `.vue` template）；純後端/composable、Tier 1 微調跳過。
- 排序理由：與 Reviewer 同屬「會打回 Coder 的 gate」故同層；註解整理只動註解不動邏輯、必排所有 gate 之後跑一次，且不會弄壞走得通的流程，故驗證永不因註解整理重跑。
- 呼應「自主優先」：灰色地帶（驗收依據含糊、算不算壞模稜兩可）描述現象、標待人確認，不擅自放行也不擅自 block。
- 新指令需重載 plugin（重新 install 或重啟 Claude Code）才會生效。

## 0.8.0 — 2026-06-23

新增 `code-decisions` skill 與 `/code:decisions` 指令：在 `opsx:explore` 與 `opsx:propose` 之間補上「動手前決策收斂」閘門。explore 是發散探索、容易聊到「感覺完整」就進 propose，未定的小細節（邊界、空狀態、錯誤情境、需求衝突）便被包裝成看似完整的 spec，最後在 Coder／Reviewer／retry 階段才爆出來。本 skill 沿決策樹只挑「Coder 動手時必須有答案、但目前未定」的分支逐一收斂，把 `code-guidelines` 的「預防比 retry 便宜」思路延伸到設計端。

### Added

- 新增 `plugins/code/skills/code-decisions/SKILL.md`：判準驅動（決策樹 + 「多種合理實作 × 目前無明確答案」雙條件），清單僅作非窮舉引子避免侷限 AI；借 grilling 機制（一次只問一題、附建議答案、能查 codebase 就不問人、處理分支依賴），找不到未定分支即如實回報「無未定決策」不硬湊問題。職責單一：只收斂決策，不產 spec、不寫 code。
- 新增 `plugins/code/commands/decisions.md`：`/code:decisions` 指令入口，frontmatter description 與 skill 對齊。

### Changed

- `ai-development-pipeline.md`：工具依賴表、Tier 3 流程總覽、Phase 1 流程圖與詳細步驟（新增「3. Decisions」、Propose 順延為第 4 步）、Skill 架構分類表均納入 `code-decisions`。
- README：指令表新增 `/code:decisions` 列、最小範例插入該步驟、理念段補述其為「預防思路延伸到設計端」。
- `plugin.json`、`marketplace.json` 的 plugin 版號升至 0.8.0，description 補上 `code-decisions`。

### Notes

- 判斷軸為「未定決策分支多寡」而非前端／後端：完整新功能、全新 UI 流程設計適用；既有功能調整、需求已明確、純樣式微調可跳過。
- 定位為**可選**步驟，置於 explore 之後、propose 之前；不動既有 pipeline 行為（派發、retry、model 升級、Spec 同步規則皆不變）。
- 新指令需重載 plugin（重新 install 或重啟 Claude Code）才會生效。

## 0.7.1 — 2026-06-23

強化 `code-feat`、`code-fix` 的 skill description，讓「該用哪一個」的路由判斷隨 plugin 出貨、裝好即可靠運作，不依賴專案 CLAUDE.md 額外設定。Claude Code 安裝 plugin 後會自動以 skill 的 `name + description` 判斷適用情境——原描述只標 Tier 等級，缺鑑別條件與互相指路，AI 需靠語意猜測；本次補上判準，讓自動建議不靠運氣。

### Changed

- `code-feat` description 補上鑑別條件（5+ 檔或跨模組、需設計決策、新增 API/元件）、前提（需已有 OpenSpec change：`openspec/changes/<name>/` 含 `tasks.md`）與指路（小改動改用 `code-fix`）。
- `code-fix` description 補上鑑別條件（2-5 檔、無需設計決策、不新增 API/元件）與指路（需完整設計流程改用 `code-feat`；單行/純樣式微調直接在對話改）。
- `commands/feat.md`、`commands/fix.md` 的 frontmatter description 同步更新，與對應 skill 保持一致。

### Notes

- 此為路由可靠度的改善，不動 pipeline 行為（派發、retry、model 升級規則皆不變）。
- 專案特定慣例（UI 語言、設計系統、CSS 變數）仍由 runtime 從專案 CLAUDE.md 讀取——通用流程出貨於 kit、專案知識留在 CLAUDE.md 為刻意的分層。

## 0.7.0 — 2026-06-16

新增 `code-guidelines` 行為守則 skill，由 Coder 在動手前載入，針對 LLM 寫 code 的通病（亂假設、過度設計、亂改不該動的地方），從生成端先自我約束。原本這些性質只由 Reviewer 在事後攔截（過度抽象、只改必要），現在從生成端先自我約束——預防比 retry 便宜（少一輪 Opus review + 重跑測試）。skill 分類從「知識型 / 流程型」擴為加上「行為型」第三類。

### Added

- 新增 `plugins/code/skills/code-guidelines/SKILL.md`：定義 Coder 的四條行為守則——①自主判斷邊界（spec 沒寫死的技術細節自己決定、把假設寫進輸出摘要，只有觸及功能方向／缺人類資訊／不可逆操作才 STOP）、②最小可行實作、③外科手術式改動、④目標導向交付。

### Changed

- `code-feat`、`code-fix` 的 Coder 必載 skills 加入 `code-guidelines`（置於知識型 skill 之前，先讀再動手）；Step 4 / Step 2 的 Coder prompt 載入行同步更新，並在 Guardrails 補「含 retry 派發一律先載入行為守則」。
- `ai-development-pipeline.md`：Coder skill 載入表、Coder Agent 段同步加入 `code-guidelines`；「知識型 vs 流程型分離」段擴為「知識型 vs 流程型 vs 行為型」三類，並說明 `code-guidelines`（生成端自律）與 `code-review`（審查端把關）為同源配對。
- README 說明段與 Agent 編排段補述行為守則層；`plugin.json`、`marketplace.json` description 加註 `code-guidelines`。

### Notes

- 行為守則僅由 Coder 載入（唯一的 code 生成者）。Reviewer 已在審查端檢查同一組性質、Tester／註解整理各有專屬守則，故不重複載入以避免冗餘。
- 第①條「自主判斷邊界」刻意偏向讓 AI 自主完成：技術細節自己拍板、把假設寫進摘要而非停下問人，僅在功能方向／缺人類資訊／不可逆操作時才中斷。

## 0.6.0 — 2026-06-12

解除對 Spectra 的工具耦合，改為由 OpenSpec 變更 artifact 驅動。原本 skill 會直接呼叫 `spectra` CLI 並提示 `spectra:*` 指令，導致必須額外安裝 Spectra；實際上 pipeline 依賴的只是 `openspec/` 目錄與 artifact 格式（Spectra 底層就是 OpenSpec）。本次把前端工具綁定拿掉，讓 plugin 更單純、少裝一層。

### Changed

- `code-feat` Step 1/2 改為工具無關：不再執行 `spectra list --json` / `spectra status --json`，改為讀取 `openspec/changes/` 目錄與確認 `tasks.md` 存在；下一步提示由 `/spectra:verify`、`/spectra:archive` 改為 `/opsx:verify` → `/opsx:sync` → `/opsx:archive`。
- `code-fix`、`code-review` 的描述性 `Spectra artifacts` 字眼一律改為中性的「變更 artifact」或「OpenSpec 變更 artifact」。
- `ai-development-pipeline.md` 工具依賴表、Phase 1/4 流程、Skill 架構表改以 OpenSpec 指令（explore、propose、apply、verify、sync、archive）描述；Phase 4 因 OpenSpec 的 sync 與 archive 為獨立步驟，補回 `/opsx:sync`。
- README 前置依賴表 `Spectra CLI（必裝）` 改為 `OpenSpec（建議）`，最小範例與交付步驟改用 `/opsx:*` 指令。
- `plugin.json`、`marketplace.json` 的 description 從「with Spectra integration」改為「driven by OpenSpec change artifacts」。

### Removed

- 刪除文件中 OpenSpec 無對應的 Spectra 專屬步驟：Phase 1.5（analyze / clarify）與「跨階段 Spectra Skills」（debug / tdd），以及 `ingest` 提示。

### Notes

- 「工具無關」僅限 OpenSpec 相容的前端工具（OpenSpec CLI、Spectra、手刻）；skill 仍依賴 OpenSpec 的目錄與檔名約定（`openspec/changes/<name>/` + `proposal.md` / `design.md` / `tasks.md` / `specs/`），故 spec-kit 等不同 artifact 契約的工具無法直接相容。
- 「實驗記錄」與既有版本的 changelog 屬歷史敘述，保留當時的 `spectra` 用詞不動。

## 0.5.2 — 2026-06-08

`code-comment` 冗餘判準強化：把核心判準的評估視角明確定為「功能完成後、不知道開發過程的讀者」，並讓「冗餘」涵蓋語意複述而非僅字面直譯——解決「作用已由語意化 class／handler 名稱表達、卻仍寫一條標籤式註解」這類抓不掉的狀況。以強化單一大原則達成，不新增 case 規則。

### Changed

- `code-comment` 核心判準開頭改以「完成後讀者」視角評估：凡讀 code 本身（含語意化命名、結構，必要時對照鄰近檔案如 CSS／型別）即可在合理成本內看懂者皆為冗餘；唯跨越開發期仍成立的「為什麼」保留。判準從「寫的當下有沒有價值」改為「留在成品裡對未來讀者有沒有增益」；安全閥維持「拿不準就保留並列入保留決策覆核」。
- `冗餘複述` bad pattern 特徵從「字面直譯」放寬為「複述已由命名／結構表達的作用」，涵蓋語意複述（如 `// 品牌大圖覆蓋層` 對 class `logo-page-overlay`），未新增表格列。
- README 指令表與 Agent 編排段同步描述新判準。

## 0.5.1 — 2026-06-08

lint / test 指令一致化：把 `code-feat`、`code-fix` 既有的 Coder / Tester 指令從硬寫 `npx` 改為偵測專案 package manager 與 scripts，與 `code-comment` 收尾步驟的做法統一。

### Changed

- `code-feat`、`code-fix` 的 Coder prompt 不再寫死 `npx eslint --fix`，Tester prompt 不再寫死 `npx vitest run`；改為「優先專案 script（如 `pnpm lint --fix`、`pnpm test`）→ 無對應 script 才 fallback 到 `pnpm exec` → 避免裸 `npx`」。
- `ai-development-pipeline.md` 的「ESLint 三層防線」新增「指令執行慣例（lint / test 共用）」小節作為單一規範來源；Coder Agent 職責、Pipeline 圖、註解整理段同步改為「專案 lint script」。
- README Agent 編排段的註解整理安全網描述同步。
- 概念性提及 ESLint（git hook、CI、三層防線命名）維持不變——antfu 技術棧的 linter 本來就是 ESLint，本次只統一「怎麼呼叫」。

## 0.5.0 — 2026-06-08

新增 `code-comment` 註解整理 skill，並掛進 Tier 2 / Tier 3 Pipeline 的開發收尾。解決 AI 開發過程中不斷疊加註解、把思考流程寫進註解、註解過時沒跟上 code 的問題——收尾時以 fresh-eyes subagent 清除壞註解，只留說明「為什麼」與功能型指令的有效註解。

### Added

- 新增 `code-comment` skill（`plugins/code/skills/code-comment/SKILL.md`）與 `/code:comment` command。透過 Task tool 派發 **Sonnet 整理 Agent subagent**，與主對話隔離取得 fresh-eyes 視角（避免「剛寫完註解的人最難判斷哪些是廢話」的自評盲點）。
- 整理判準（single source of truth）：清除過時/矛盾、疊加殘留、思考流程口吻、冗餘複述、註解掉的死碼、空泛 TODO；保留解釋「為什麼」、JSDoc/docstring、複雜演算法說明、授權標頭、具體 TODO/FIXME。原則「刪除是危險方向，拿不準就保留」；修正過時註解時明令「不可改寫成只複述 code 的 what-comment」。
- 功能型指令註解保護清單涵蓋 linter/格式器（`eslint-disable`、`prettier-ignore`、`biome-ignore`、`stylelint-disable`）、TypeScript（`@ts-expect-error`/`@ts-ignore`/`@ts-nocheck`）、測試/coverage（`@vitest-environment`、`istanbul ignore`、`c8 ignore`）、bundler/編譯 pragma（`@__PURE__`、`@jsx`/`@jsxImportSource`、`@vite-ignore`、`webpackChunkName`、`@preserve`/`@license`）、框架（`v-html` 安全註記）——這些被誤刪一般測試不一定抓得到。
- 與 `code-review`（report-only + STOP）不同，整理 Agent 依守則**直接套用 Edit** 並自跑 lint --fix；orchestrator 在整理後**重跑測試**作為安全網（誤刪功能型指令註解會在此暴露）。安全網指令依專案 package manager / scripts 偵測（優先 `pnpm lint` / `pnpm test`），不寫死 `npx`。
- 掃描範圍分級：獨立模式預設只清 diff 改動區及其鄰近註解（避免誤傷他人 ownership 的舊碼），`--whole-file` 才放寬；Pipeline 模式因檔案是該 pipeline 自己寫的，允許整個 changed file。

### Changed

- `code-feat`（Tier 3）新增 Step 6.5「註解整理」：Reviewer PASS 後派發 Sonnet 整理 Agent，retry 全部 settle 後一次清最終狀態。Model 策略表、Phase 2 完成輸出、Guardrails 同步更新。
- `code-fix`（Tier 2）新增 Step 4.5「註解整理」：Coder/Tester settle 後、Spec 影響檢查前執行。Model 策略表、完成輸出、Guardrails 同步更新。
- `ai-development-pipeline.md` 新增「註解整理 Agent」章節，更新 Phase 2 Pipeline 圖、Model 分層策略表、Agent Knowledge Skills 載入表、Tier 2/3 流程圖。
- README 指令表與 Agent 編排段補上 `/code:comment`。

## 0.4.0 — 2026-05-18

Coder agent 改為條件式 model 選擇：預設維持 sonnet 以節省額度，僅在先驗上需要深度推理或 retry 卡關時升 opus。Pipeline 的 Tester + Opus Reviewer + retry 結構已能接住 sonnet 第一版的表層瑕疵，故不全面切換。

### Changed

- `code-feat` 新增 Step 3「Coder Model 升級判定」：架構變更 / 大型重構、安全敏感路徑、設計決策密集任一成立時 `{coderModel}` 升 opus，否則維持 sonnet。Step 4 派發改用 `{coderModel}` 變數。
- `code-feat` Retry 迴路：Reviewer counter ≥ 2 時，除既有的強制 adversarial 外，`{coderModel}` 一併強制升 opus 且不再降回。
- `code-fix` Coder 改為 sonnet（預設）/ opus：因 Tier 2 依定義無設計決策，僅保留「安全敏感路徑」首次升級條件，加上「Coder ↔ Tester retry 第 2 輪起升 opus」的動態升級。

## 0.3.0 — 2026-05-13

Replaced the Codex-backed Reviewer with an Opus subagent dispatched via the Task tool. Removes the external `openai-codex` plugin dependency and the associated companion-runtime plumbing while preserving the "independent reviewer" guarantee (now via Sonnet → Opus tier jump + subagent context isolation, instead of cross-vendor model).

### Changed (Breaking)

- Reviewer now runs as an Opus subagent dispatched via the Task tool. Independence is preserved through a Sonnet → Opus tier jump plus subagent context isolation rather than a cross-vendor model.
- `code-feat` Step 6 collapses the previous 6a (Codex code quality) + 6b (Sonnet spec alignment + integration) split into a single Opus subagent that covers code quality, security, project conventions, spec alignment, and final output formatting in one pass.
- `code-review` `--change` mode's `grounding_rules` and `structured_output_contract` (previously embedded in the Codex `task` prompt) are absorbed into a unified Reviewer Subagent prompt template, shared across all scopes.
- `code-review` `--staged` mode no longer needs the manual fallback path that existed because Codex `review` did not support staged scope — all modes now go through the same subagent dispatch.
- Adversarial review is no longer a separate Codex `adversarial-review` subcommand; it is an `adversarial=true` flag on the same prompt template that switches on a red-team analysis section. Trigger conditions (security-sensitive paths, 2nd retry still failing, explicit user request, auto-escalation inside `code-feat`) are unchanged.
- WARNING re-check continues to run as a Sonnet subagent against `code-review`'s targeted-check mode (unchanged behavior).

### Removed

- `openai-codex` plugin dependency. README's prerequisite table no longer lists it.
- `codex-companion.mjs` path discovery (`~/.claude/plugins/cache/openai-codex/codex/*/scripts/`), `CODEX_COMPANION` env-var override, `--wait` background-job fallback (output-file polling + `status --json`), and the guidance against `result <jobId>` — all obsolete now that dispatch goes through the Task tool.
- Loading of `codex:codex-result-handling` and `codex:gpt-5-4-prompting` skills from the `code-review` flow.

### Migration

No state migration required. If `code@openai-codex` was installed solely to support `claude-sdd-kit`, it can be removed.

## 0.2.0 — 2026-05-04

Initial post-launch maintenance: fix command registration, align Coder skill rules between Tier 2 and Tier 3, and resync version metadata so `/plugin update` could pick up changes.

### Fixed

- Command files (`/code:feat`, `/code:fix`, `/code:review`) used non-standard frontmatter fields (`name`, `category`, `tags`) that Claude Code refused to register. Replaced with the standard `description` + `argument-hint` schema, and added `$ARGUMENTS` so commands forward arguments to their underlying skills.
- `marketplace.json` and `plugin.json` versions were out of sync, blocking `/plugin update` from detecting the new release. Both manifests now share the same version string.

### Changed

- Coder skill rules are now identical between `/code:feat` (Tier 3) and `/code:fix` (Tier 2): `vue-best-practices` moved from optional to required in `code-fix`, so cross-file fixes don't drift in style from feature work. Tier differences are now expressed in flow (Spectra integration, Reviewer) rather than in style strictness.
- `pnpm` / `turborepo` skill triggering now uses objective signals (`package.json`'s `packageManager` field, `pnpm-lock.yaml`, `turbo.json`) instead of subjective task-content heuristics.
- `web-design-guidelines` skill triggering narrowed to `.vue` `<template>` / `<style>` blocks or pure stylesheet files (`.css` / `.scss` / `.sass` / `.less`); pure `<script>` changes no longer trigger UI/a11y review skill loading.

## 0.1.0 — 2026-04-29

Initial release. Migrated from `ai-oil-pollution-analysis` project-level setup to a standalone Claude Code plugin marketplace.

### Added

- `code` plugin containing three skills:
  - `code-feat` (Tier 3 SDD pipeline)
  - `code-fix` (Tier 2 lightweight pipeline)
  - `code-review` (standalone Codex-backed review)
- Slash commands `/code:feat`, `/code:fix`, `/code:review` (trampolines into the corresponding skills).
- `docs/ai-development-pipeline.md` — full methodology documentation.

### Changed (vs. the original project-level skills)

- Codex integration no longer relies on `${CLAUDE_PLUGIN_ROOT}` (which would resolve to this plugin's root, not openai-codex's). Both `code-feat` and `code-review` now auto-discover `codex-companion.mjs` under `~/.claude/plugins/cache/openai-codex/codex/*/scripts/`, overridable via `CODEX_COMPANION`.
- Removed hardcoded openai-codex path/version from `code-review` Step 3.
- Generalized project-specific review checks: removed `.glass-card`, `14px / 24px+` examples; replaced with "follow project design system conventions" and "rules defined in project CLAUDE.md".
- `code-fix` Spec impact check now references only `openspec/specs/` and "design-document locations defined in project CLAUDE.md", removing the project-specific `docs/plans/` paths.
