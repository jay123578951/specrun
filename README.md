# specrun

## 這是什麼

specrun 是 Claude Code 的 plugin，讓 AI 照規格開發。你用平常的話說想做什麼，它先帶你把需求談成一份規格和任務清單，還沒定的細節會先問你，不讓 AI 自己猜。規格定了之後，一個指令就派出不同的 agent 寫 code、測試、審查，每一關都拿這份規格當依據，沒過的自動退回去修。該由你決定的事，流程會停下來問你。跑完給你一份報告。等你決定的事、要你親手驗的項目，會整理成一頁本機的驗收頁，由你驗收。

## 怎麼運作

下面兩張圖是概觀。每一關照什麼順序做哪些事，見 [roles.md](roles.md)。每一關的判準與理由，見 [pipeline.md](pipeline.md)。

### 入口引導

**最需要流程的時機，恰是你腦中沒有「輸入指令」意識的時刻。**

```mermaid
flowchart TD
    U["你開口"] --> J{"想做什麼？"}
    J -- "開發、提問、想討論" --> D["宣告一句<br/>帶你進規格討論"] --> P["產出規格<br/>→ /srun:feat"]
    J -- "很明確的小微調" --> E["直接改"]
    J -- "東西壞了" --> B["查完回報原因就停<br/>修不修由你決定"]
    J -- "查個資料、專案外雜事" --> S["直接回答"]
```

> 專案還沒接規格流程時，入口會改成問你想怎麼走。
>
> 有好幾題要問你時，一次只談一題：先講這題的建議和理由，等你回答再問下一題。

### 核心流程

```mermaid
flowchart LR
    A["/srun:feat"] --> Coder
    Coder["Coder<br/>Sonnet / Opus"] --> Tester["Tester<br/>Sonnet"]
    Tester -- "測試失敗退回" --> Coder
    Tester --> Reviewer["Reviewer<br/>Opus・獨立"]
    Reviewer -- "FAIL 退回" --> Coder
    Reviewer --> Full["全部測試<br/>主對話自跑"]
    Full -- "測試失敗退回" --> Coder
    Full --> Verify["操作流程驗證<br/>觸及 UI 時"]
    Verify -- "FAIL 退回" --> Coder
    Verify --> Gap["規格缺口回寫"]
```

> 每個角色都是獨立 subagent。失敗會自動退回上一關修，修好再往下走。每過一關，主對話會在對話寫一行這關的結果和下一關。派出 agent 後，再用兩行白話講現在做到哪、還剩哪幾關。tasks.md 裡「驗證畫面」「檢查完整性」這類 task 不會丟給 Coder 自己驗自己，等對應關卡過了自動幫你打勾。

## 開始使用

### 1. 裝前置工具

| 工具 | 必裝 | 用途 |
| --- | --- | --- |
| [OpenSpec CLI](https://github.com/Fission-AI/OpenSpec) | 是 | 把「這次要改什麼」寫成規格與任務清單。`/openspec-*` 指令都靠它 |
| [Node.js](https://nodejs.org/)（含 npm） | 是 | 跑 srun 隨附的腳本，也用來裝 OpenSpec CLI |
| [Google Chrome](https://www.google.com/chrome/) | 否 | 操作流程驗證實際開的瀏覽器。沒裝的話這一關會跳過，改由你自己驗 |
| [specrun 桌面 App](https://github.com/jay123578951/specrun-app) | 否 | 用桌面畫面看規格與任務。不裝就用文字編輯器看 |

```bash
npm install -g --engine-strict @fission-ai/openspec@latest   # 裝 OpenSpec CLI，Node 太舊時會停下
openspec init                                                # 在你的專案裡跑一次，建出 openspec/ 目錄
```

<p align="center"><img src=".github/assets/specrun-app-icon.png" width="104" alt=""></p>

[specrun 桌面 App](https://github.com/jay123578951/specrun-app) 是另一個獨立的 repo。它把 `openspec/` 目錄裡的變更清單、規格與任務顯示成一個桌面畫面，讀的是 OpenSpec CLI 寫出來的同一批檔案。

要安裝的話，在終端機執行這一行。需要 Apple 晶片（M 系列）的 Mac：

```bash
curl -fsSL https://raw.githubusercontent.com/jay123578951/specrun-app/main/install.sh | sh
```

它會把最新版裝進「應用程式」資料夾並打開。電腦上沒有 OpenSpec CLI 的話會一起裝。想改用安裝檔，步驟見 [specrun-app 的 README](https://github.com/jay123578951/specrun-app#安裝)。

### 2. 裝 plugin

在 Claude Code 裡依序輸入。第三行依你的技術棧挑一個：

```bash
/plugin marketplace add jay123578951/specrun
/plugin install srun@specrun                 # 核心流程，所有人都要裝
/plugin install srun-stack-vue@specrun       # Vue / Nuxt 專案
/plugin install srun-stack-dotnet@specrun    # .NET / ASP.NET Core 專案
```

### 3. 確認裝好

```bash
/plugin list   # 應該看到 srun@specrun、你裝的 stack pack、srun-common
```

### 4. 開始開發

平常只會用到兩個指令：

| 指令 | 什麼時候用 |
| --- | --- |
| `/srun:feat <change-name>` | 新功能、大型重構、跨模組變更。先有規格，再跑完整流程 |
| `/srun:fix` | 對話裡已經講定的小改動：跨檔 bug、小 UI 調整、模組微調 |

```bash
/openspec-explore dark-mode    # 討論設計（可省略）
/openspec-propose dark-mode    # 產出規格與任務清單
/srun:feat dark-mode           # Coder → Tester → Reviewer → 全部測試 → 操作流程驗證
```

## 做法檔

同一種情況每次都照同一套做法。情況成立時，specrun 會先讀對應的那一份再動手，不用你下指令。對話中讀了哪一份，它會說一聲。檔案在 [`srun/playbooks/`](srun/playbooks)。

### 討論和調查時 主對話讀

| 做法檔 | 什麼時候讀 |
| --- | --- |
| [diagnose](srun/playbooks/diagnose.md) | 東西壞了或太慢，要查原因時。只查不改，查完回報就停 |
| [ui-discussion](srun/playbooks/ui-discussion.md) | 談到畫面長相、版面、操作方式時 |
| [architecture-discussion](srun/playbooks/architecture-discussion.md) | 談到架構或選技術時 |
| [prototype](srun/playbooks/prototype.md) | 你要看做出來的版本，或要動手驗證一個技術問題時 |

### 寫 code 時 Coder 讀

`feat`、`fix` 派 Coder 前判斷這次屬於哪幾種，符合的都交給 Coder。Coder 要照做法檔回報證據，證據會列在驗收頁。

| 做法檔 | 什麼時候讀 | 驗收頁上的證據 |
| --- | --- | --- |
| [bug-fix](srun/playbooks/bug-fix.md) | 修 bug。只有 `fix` 會交這一份 | 問題修好的證據 |
| [refactor](srun/playbooks/refactor.md) | 重構：行為不變，只改結構 | 行為沒變的證據 |
| [performance](srun/playbooks/performance.md) | 效能：行為不變，要變快 | 改之前和改之後的數字 |
| [new-structure](srun/playbooks/new-structure.md) | 新建：要設計新的資料結構或新的模組 | 這次新建的結構 |

## Skills

每個名字都連到它的 `SKILL.md`。流程與周邊工具在 [`srun/skills/`](srun/skills)，知識型 skill 在 [`knowledge/`](knowledge) 底下依技術棧分開放。

### 流程 `srun`

| Skill | 說明 | 來源 |
| --- | --- | --- |
| [feat](srun/skills/feat/SKILL.md) | 完整 pipeline：Coder → Tester → Reviewer → 全部測試 → 操作流程驗證 → 規格缺口回寫。 | specrun |
| [fix](srun/skills/fix/SKILL.md) | 輕量 pipeline：對話已定案、不需新 spec 的小改動。 | specrun |
| [decisions](srun/skills/decisions/SKILL.md) | 動手前把還沒定的細節一題一題問清楚，收成決策清單。 | specrun |
| [guidelines](srun/skills/guidelines/SKILL.md) | agent 寫 code 的行為守則：只寫當前 task 需要的、只改必要的地方。 | specrun |
| [review](srun/skills/review/SKILL.md) | Code review：品質、安全性、專案慣例。可單獨呼叫，也是 feat 裡 Reviewer 的標準。 | specrun |
| [verify-flow](srun/skills/verify-flow/SKILL.md) | 在真實瀏覽器把 spec 的使用者流程從頭點到尾，產生驗收頁。 | specrun |

### 周邊工具 `srun`

不在 pipeline 上。裝了 `srun` 就有，要不要用每個專案自己決定。

| Skill | 說明 | 來源 |
| --- | --- | --- |
| [roadmap](srun/skills/roadmap/SKILL.md) | 開發項追蹤（Beta）。大功能要分好幾次做時，在 `openspec/roadmap/` 記錄怎麼切、先做哪段。整項做完檔案自動刪掉。 | specrun |
| [comment](srun/skills/comment/SKILL.md) | 註解整理。對舊 code 或別人的 branch 手動跑：刪掉讀 code 就懂的註解和說明自家設計理由的註解，留下描述第三方東西行為的。 | specrun |
| [retro](srun/skills/retro/SKILL.md) | 追蹤 kit 裡的防錯規則還需不需要存在。給維護 kit 的人用。 | specrun |

### 通用知識 `srun-common`

| Skill | 說明 | 來源 |
| --- | --- | --- |
| [web-design-guidelines](knowledge/common/skills/web-design-guidelines/SKILL.md) | 介面與無障礙檢查。Reviewer 在改動碰到畫面時載入。 | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) |
| [security-review](knowledge/common/skills/security-review/SKILL.md) | 安全檢查清單：登入驗證、使用者輸入、密鑰、API endpoint。 | [affaan-m/ECC](https://github.com/affaan-m/ECC) |

### Vue & Nuxt `srun-stack-vue`

| Skill | 說明 | 來源 |
| --- | --- | --- |
| [vue-best-practices](knowledge/vue/skills/vue-best-practices/SKILL.md) | Vue 3 的寫法：Composition API、`<script setup>`、TypeScript、元件怎麼拆。 | [vuejs-ai/skills](https://github.com/vuejs-ai/skills) |
| [vue-testing-best-practices](knowledge/vue/skills/vue-testing-best-practices/SKILL.md) | Vue 的測試：Vitest、Vue Test Utils、元件測試、mock、Playwright。 | [vuejs-ai/skills](https://github.com/vuejs-ai/skills) |
| [nuxt](knowledge/vue/skills/nuxt/SKILL.md) | Nuxt：SSR、自動匯入、檔案路由、server routes、`useFetch`。 | [antfu/skills](https://github.com/antfu/skills) |
| [pinia](knowledge/vue/skills/pinia/SKILL.md) | Pinia 狀態管理：定義 store、state、getters、actions、SSR 與 Nuxt 整合、測試。 | [antfu/skills](https://github.com/antfu/skills) |

### .NET `srun-stack-dotnet`

| Skill | 說明 | 來源 |
| --- | --- | --- |
| [efcore-patterns](knowledge/dotnet/skills/efcore-patterns/SKILL.md) | Entity Framework Core：預設 NoTracking、查詢拆分、migration 管理。 | [Aaronontheweb/dotnet-skills](https://github.com/Aaronontheweb/dotnet-skills) |
| [csharp-testing](knowledge/dotnet/skills/csharp-testing/SKILL.md) | C# 測試：xUnit、FluentAssertions、mock、整合測試。 | [affaan-m/ECC](https://github.com/affaan-m/ECC) |

## Feedback

Bug 或建議請開 [GitHub Issues](https://github.com/jay123578951/specrun/issues)。

## License

MIT — 見 [LICENSE](LICENSE)。變更紀錄見 [CHANGELOG.md](CHANGELOG.md)。
