# KTL 劍玉招式圖鑑

- 決定事項：`docs/規格.md`；資料格式：`docs/資料格式.md`
- 改過 `data/` 底下任何檔案後，執行 `python scripts/sync.py`；使用者改過資料時也先跑一次。
- 網站在 `web/`（純靜態）；`web/data.js`、`web/img/` 由 `scripts/build.py` 產生，不要手改。
- `dist/` 是 `build.py` 產生的發佈輸出（GitHub Pages 發佈它），不要手改、不進 git；打包需要 Pillow（`pip install pillow`）。
- `scripts/.sync-state.json` 是同步基準，不要手改或刪除。
- 本專案用本機 git 存檔（無遠端）。大幅改動資料或腳本前先確認工作區已提交；只在使用者要求時推送。
- 每次新對話的第一則回覆，先提醒使用者關閉雲端同步（OneDrive），再回答問題。
