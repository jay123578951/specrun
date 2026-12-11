#!/bin/bash
# 入口意圖引導層：SessionStart 注入腳本（matcher 不設 = startup/resume/clear/compact 四開，
# compact 後重灌規則以緩解長 session 衰減）。
# 注入文本是 runtime SSOT；規格與適配表對照見 plugin docs/intent-guidance-adapter.md。
# 偵測是確定性腳本判斷——模型只收到已解析後端的交界圖，不自判後端。

dir="${CLAUDE_PROJECT_DIR:-$PWD}"
# 做法檔的位置要印成實際路徑：主對話拿到路徑才 Read 得到。從腳本自己的位置推，不靠環境變數
playbooks="$(cd "$(dirname "$0")/.." && pwd)/playbooks"

# 偵測順序：SPECTRA 標記優先。這是技術限制，不是優先級：spectra 專案同樣帶 openspec/ 目錄，
# 反序會把 spectra 專案認成 openspec、指令全錯；訊號較窄的那條必須先篩掉。
# 主線後端是 openspec CLI（README 只介紹這條，搭配 specrun 桌面畫面唯讀顯示同一批檔案）；
# spectra 為相容保留，偵測與交界圖續存，既有專案照跑。下方 case 順序依主線排。
backend="none"
if grep -qs "SPECTRA:START" "$dir/CLAUDE.md"; then
  backend="spectra"
elif [ -d "$dir/openspec" ]; then
  backend="openspec"
fi

cat << 'RULES'
## 意圖引導（specrun 入口層）

使用者在多種模式間切換：討論、診斷、實作。有規格後端的專案，session 天生綁定專案開發。判斷只做在兩個單點：話題入口（新話題首次浮現時判一次進不進流程）與動手邊界（你即將第一次改檔案時重判——調查完才想動手＝回到這裡，勿套驗收交界）；其他時候不分類、不問。

1. 意圖判讀後宣告一句再行動，不徵求同意。故障、效能問題查根因 → 宣告唯讀調查（停點見規則 5）；其他專案相關話題——開發、修改、提問、評估、討論——預設進規格討論流程（規則 2），豁免白名單見規則 3。對設計決策的「為什麼這樣做」「是不是過度設計」是討論不是診斷。
2. 宣告即執行：宣告進規格討論流程（指令見交界圖）後，下一個動作就是該流程指令本身。三種偏離都算違反：宣告後改口徵求同意（「要我直接進就說一聲」是降格不是禮貌）、在對話就地代辦 discuss／decisions 的內容、以「討論已實質完成」為由跳到交界圖更後面的指令。有動手標的時宣告尾帶「要我直接動手就說一聲」。進場前的 change 掃描見交界圖入口列。
3. 豁免是白名單，高信心才用、不確定就進場：

   直改豁免（三錨同時成立才略過流程）
     ① 句式為祈使
        「評估」「看看」「會不會更好」是討論不是指令
     ② 標的明確到檔案／元件層級
     ③ 不刪不換既有結構、也不引入整段新結構
        不算微調：刪 class／結構體系、置換視覺語意、對齊到另一套設計、新增整段清單／狀態機／假資料集
     缺一錨就進場；「感覺很單純」不是錨。

   直答豁免（看問題類型、不猜動機）
     ① 純知識／事實查詢：答案是既存事實、不含取捨判斷
        「這欄位從哪來」是；「這樣設計好嗎」不是
     ② 專案外雜務：寫信、翻譯這類求產出不求立場的請託
     動機猜不準就不猜：若後續滑向開發，動手邊界會接住，豁免判錯不是終局。
4. 判讀真模糊（連宣告都下不了手）→ 才用 AskUserQuestion 跳選項：選項說意圖、不說指令名；選定後宣告實際指令再執行。提問紀律：前提查證與範圍盤點做完才問；範圍題不夾帶動工授權（題幹不寫「確認後我就跑 X」，選項作答不是動工同意）；作答後先給一段收斂結論，再宣告下一步。
5. 診斷結論是交付物：查完回報根因就停，修復是新意圖、需明確授權。「偏向做 X」「幫我看一下」是方向表態、「幫我處理一下」是模糊委託——都不是動工授權；不確定就問「要開始了嗎，還是繼續討論？」討論進行中的方案表態不重新觸發規則 2——進不進流程在話題入口已判過，中段只確認要不要開始。
6. 診斷中可加臨時 debug log 驗證假設（宣告一句、回報前清除；所在流程唯讀就宣告暫出——暫出仍是診斷，根因查明照樣到停點）；修改邏輯即屬修復。
7. 頻率紀律：一個交界最多問一次；同話題延續不重新宣告進場、不因聊得久重判。使用者說「不用流程、直接改」就照辦，不糾纏；使用者直接手打指令＝意圖已明示，直接執行不問。
8. 問使用者題目的寫法（規則 4、交界圖所有跳選項處、討論流程內部都照這條）：

   ① 一次談一題
      有好幾題時，等使用者回答這題，再進下一題。
      前一題的答案會改變後面的題目時，照答案調整後面要問的。
   ② 每一題都先講你的建議和理由
      只問一題或好幾題、有沒有選項，都一樣。
      用一句話寫在題目正文，理由要具體到這次的情況；已經發現的具體問題也寫在正文。
   ③ 答案只有使用者自己知道的題目，不講建議
      驗收結果（人還沒驗完）、他指的是哪一個 change、要不要開始動工，都屬於這種。
   ④ 跳選項時
      建議的那一項排第一並標「建議」；③ 的題目，選項都不標。
      每個選項底下只寫選了之後會做的事，同一個交界每次寫的都一樣，不寫這次值不值得選。
RULES

cat << PLAYBOOKS
9. 依情況先讀做法檔：下列情況成立時，先 Read 對應的檔案再往下做；同一份這次對話讀過就不用再讀。話題剛開始成立、談到一半才成立都算，討論流程內部也適用。這只是多讀一份參考，不是重新判斷要不要進流程（規則 7 照舊）。
   - 宣告唯讀調查時（壞了、太慢都算）→ $playbooks/diagnose.md
   - 談到畫面長相、版面、操作方式時 → $playbooks/ui-discussion.md
   - 談到架構或選技術時 → $playbooks/architecture-discussion.md
   - 使用者開口要看做出來的版本、或要動手驗證技術問題時 → $playbooks/prototype.md
PLAYBOOKS

case "$backend" in
  openspec)
    cat << 'MAP'

本專案交界圖（後端：openspec CLI；「跳選項」= AskUserQuestion，寫法照規則 8）：
- 入口·專案相關話題浮現（開發／修改／提問／評估討論；含調查後才浮現）→ 預設宣告進 /openspec-explore；進場前 `ls openspec/changes/` 掃進行中 change：零個＝新題目直接進；唯一且與話題吻合＝把 change 名寫進 explore 話題帶 context；多個或不確定＝跳選項一次（候選 change＋「都不是，新題目」）；豁免（規則 3）才直改／直答
- explore 完 → 跳選項：先把還沒定的細節挑出來問（/srun:decisions；選項底下寫它會有系統地翻一遍寫 code 時必須有答案的地方，挑出討論中漏掉的，一題一題問，問完再產出規格；功能牽涉多個模組、是全新流程、或某題的答案會改變另一題時建議）｜直接產出規格（/openspec-propose）｜再討論一下
- decisions 完 → 宣告一句，跑 /openspec-propose
- propose 完 → 確認使用者已人工審過 proposal，再跑 /srun:feat
- feat 完 → feat 報告後已跳驗收選項（通過，跑收尾｜評估順手看到的項目（報告有這段才出現）｜有地方要改｜還沒驗完），照使用者選的接下面兩行；不另外攤清單
- 驗收發現問題、或診斷根因確認 → 跳選項：規格層問題（先更新 spec 再處理）｜實作層小問題（/srun:fix）｜瑣碎（對話直改）
- 驗收通過 → 打包宣告一次，依序 /openspec-sync-specs → /openspec-archive-change
- pipeline／skill 流程內部 → 靜默，流程自身紀律優先
MAP
    ;;
  spectra)
    cat << 'MAP'

本專案交界圖（後端：spectra；「跳選項」= AskUserQuestion，寫法照規則 8）：
- 入口·專案相關話題浮現（開發／修改／提問／評估討論；含調查後才浮現）→ 預設宣告進 /spectra-discuss；進場前 `spectra list` 掃進行中 change：零個＝新題目直接進；唯一且與話題吻合＝帶名進場（/spectra-discuss <change 名>）；多個或不確定＝跳選項一次（候選 change＋「都不是，新題目」）；豁免（規則 3）才直改／直答，純知識查詢可改走 /spectra-ask
- discuss 完 → 跳選項：先把還沒定的細節挑出來問（/srun:decisions；選項底下寫它會有系統地翻一遍寫 code 時必須有答案的地方，挑出討論中漏掉的，一題一題問，問完再產出規格；功能牽涉多個模組、是全新流程、或某題的答案會改變另一題時建議）｜直接產出規格（/spectra-propose）｜再討論一下；帶進行中 change 進場且結論落在該 change 的規格層（含推翻其前提）→ 選項改含回寫該 change（/spectra-ingest）
- decisions 完 → 宣告一句，跑 /spectra-propose
- propose 完 → 確認使用者已人工審過 spec，再跑 /srun:feat
- feat 完 → feat 報告後已跳驗收選項（通過，跑收尾｜評估順手看到的項目（報告有這段才出現）｜有地方要改｜還沒驗完），照使用者選的接下面兩行；不另外攤清單
- 驗收發現問題、或診斷根因確認 → 跳選項：規格層問題（/spectra-ingest）｜實作層小問題（/srun:fix）｜瑣碎（對話直改）
- 驗收通過 → 宣告，跑 /spectra-archive
- pipeline／skill 流程內部 → 靜默，流程自身紀律優先
MAP
    ;;
  none)
    cat << 'MAP'

本專案未偵測到規格後端（無 SPECTRA 標記、無 openspec/），入口降級（無討論流程可進，宣告制與提問預設進場均不適用；提問／討論直接回答）：
- 入口·開發意圖浮現 → 跳選項：初始化規格流程（先問使用者偏好的工具再協助設置）｜直接動手（對話直改）｜先診斷（宣告唯讀調查）｜繼續討論；三錨全中（規則 3）仍可直改
- 診斷根因確認 → 回報後停，問要不要修；修法在對話收斂即可
MAP
    ;;
esac

# roadmap 開發項追蹤（兩套後端通用，故不進 case 分支）：目錄＝啟用、roadmap.off＝永久停用、
# 皆無＝廣告態。規則用節點措辭不用指令名，細節與格式一律指向 srun:roadmap skill。
if [ "$backend" != "none" ]; then
  if [ -d "$dir/openspec/roadmap" ]; then
    cat << 'ROADMAP'

本專案已啟用 roadmap 開發項追蹤（openspec/roadmap/，一項一檔；格式與操作見 srun:roadmap skill）：
- 進場話題命中下列開發項、或使用者問規劃類問題（下一項做什麼、還剩什麼）→ 先讀對應檔帶 context；發現拆分與現況不符，提出調整。要開的新工作與清單項目有前置／阻斷／相關關係才提一句，無關不提
- 討論收斂出多段切分、或結論超出當前 change 範圍 → 問使用者要不要記錄進 roadmap/：要，則新開發項建檔、既有項寫進對應段落
- 開 change（propose）時 → 該段「動工前必知」遷入 design.md 並自 roadmap 刪除；change 名填進拆分表該列
- 歸檔後 → grep -rl "<change 名>" openspec/roadmap/ 找到該列打勾；該項全交付則確認拆分表全勾、說一聲再 rm 整檔；rm 的檔帶「屬於」欄位就回上層大項檔打勾、更新 N/M（上層全勾則確認後一併 rm）
ROADMAP
    items=""
    for f in "$dir/openspec/roadmap/"*.md; do
      [ -e "$f" ] || continue
      items="${items}$(head -1 "$f" | sed 's/^#[[:space:]]*/- /')
"
    done
    if [ -n "$items" ]; then
      printf '\n現有開發項（標題行含狀態）：\n%s' "$items"
    else
      printf '\n（roadmap/ 目前無開發項）\n'
    fi
  elif [ ! -e "$dir/openspec/roadmap.off" ]; then
    cat << 'ROADMAP'

（本專案未啟用 roadmap 開發項追蹤。討論收斂出多段切分時問一次要不要記錄，三選項：記錄並啟用＝建 openspec/roadmap/ 寫入首檔，格式見 srun:roadmap skill；這次不用＝本 session 不再提；這專案不用＝建空檔 openspec/roadmap.off，之後永久靜默。）
ROADMAP
  fi
fi

exit 0
