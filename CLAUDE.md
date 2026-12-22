# KTL 劍玉招式圖鑑 — 代理工作規範

先讀：`README.md`（功能 → 檔案路徑）、`docs/規格.md`（現行決定＋**§5 版面規則**）、`docs/資料格式.md`（資料寫法與同步）、`docs/進度.md`（待辦與待決定）。這些是唯一依據，不靠對話記憶。

## 固定規則
- 每次新對話的第一則回覆，先提醒使用者關閉雲端同步（OneDrive），再回答問題。
- 一律用繁體中文回覆，先講結論、精簡。
- 只在使用者說「推／推送」時 `git push`；每次提交後問一句「要推送嗎？」。提交訊息用中文一句話描述改了什麼。
- 刪除使用者的資料檔前先確認；大改資料或腳本前確認工作區已提交。
- 產生檔不要手改：`web/data.js`、`web/img/`、`dist/`、`.shots/`。`scripts/.sync-state.json` 不手改不刪除。
- 原始檔一律 LF；Python 讀寫檔用 `encoding="utf-8", newline=""`，避免整檔變 CRLF。
- 發佈失敗時用 `gh workflow run pages.yml` 重新觸發，不要用 `gh run rerun --failed`。
- 改了行為就同步更新 `docs/規格.md`（只寫現況）；新增檔案或功能就更新 `README.md` 的路徑表。

## 常見要求的標準流程

### A.「我改了資料／新增了招式、標籤」
1. `git status --short` 看改了哪些檔。
2. `python scripts/sync.py`，讀完所有輸出（警告、新招式、改名、移動）。
3. 檢查：新 id 是否合理；名稱與 `hold`；非部位標籤 id 是否 `type-` 開頭（否則首頁不顯示）；空段落；`[[ ]]` 連結警告。
4. 用表格回報新增內容與發現的問題，問題先問再改。
5. 使用者確認後提交（說「提交並推送」就一起推）。

### B.「推送／推」
有未提交的變更先提交 → `git push` → 回報 `舊..新` 雜湊；GitHub Pages 自動部署。

### C.「儲存」
提交目前所有變更；若這段工作有尚未寫進文件的決定或待辦，補進 `docs/規格.md` 或 `README.md` 後一起提交。

### D. 介面／排版調整
1. 先對照 `docs/規格.md` §5，找出要用的單位與既有類別（`--cell`、`--gap`、`--r`、`.w-RxC`、`.lv`、`.card`、`.panel`、`.cap.desc`、`hr.rule`、`.fixfit`、`.bottom`）。**不憑目測調 px**。
2. 實作後 `python scripts/build.py`。
3. 驗收：`node scripts/check.mjs "<hash>" 460 975 1 '[{"measure":"<選擇器>"},{"shot":"x"}]'`。量到的寬高要等於公式（1 格 89.75、1×4 寬 404×高 89.75，以 460 寬為準）；有文字的改動三種語言都看（`{"eval":"App.prefs.set('lang','en'),App.shell.render({quiet:true})"}`）；寬螢幕用 1000×750、手機用 460×975 各跑一次。
4. 回報量測數字與截圖觀察，再提交。

### E. 新功能
先確認需求中不清楚的部分 → 依 §5 實作 → 路由（`router.js` 的 `parseEntry`／`fits`／`encEntry`、`main.js` 的 `act`、`shell.js` 的 `viewFor`）→ i18n 三語字串 → 驗收（同 D）→ 更新 `docs/規格.md` 與 `README.md`。

### F. 腳本修改
改完跑 `python -m pyflakes scripts/*.py`；在專案副本（scratchpad）測情境，不在真資料上試；最後在專案跑兩次 `python scripts/sync.py`，第二次不得有任何「寫入／移動」輸出，`git status` 只剩預期的檔案。

### G.「告一段落／收工」（也在完成一個較大的需求後主動做）
1. `docs/進度.md`：做完的改 `- [x]`，新產生的待辦、待決定補上；過時的待辦直接刪。
2. `python scripts/progress.py`：自動把勾選項移到「已完成」、只留最近 10 筆，並列出文件裡失效的路徑 → 逐一修正或刪除該描述。
3. 精簡文件：`docs/規格.md` 刪掉已不成立的敘述、合併重複；不寫變更歷史（歷史在 git log）。
4. 提交（提交時 pre-commit 會再自動整理一次進度檔）。

## 自動化
- `.githooks/pre-commit` 每次提交自動執行 `scripts/progress.py --hook`。新 clone 需執行一次 `git config core.hooksPath .githooks`。

## 回報格式
結論先行；列出改了哪些檔、怎麼驗證（量測數字）、沒驗證到的部分；最後問是否推送。
