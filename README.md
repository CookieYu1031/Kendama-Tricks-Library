# KTL — Kendama Trick Library（劍玉招式圖鑑）

依「球劍接觸部位」整理劍玉招式的三語（繁中／日／英）圖鑑，純靜態網站。
網站：https://cookieyu1031.github.io/Kendama-Tricks-Library/

## 快速開始
```
pip install pillow pykakasi      # pykakasi 只有新增「只有日文名」的招式時需要
python scripts/sync.py           # 整理 data/ 並自動建置網站資料
node scripts/check.mjs "#" 460 975 1 '[{"shot":"home"}]'   # 無頭 Chrome 截圖驗證（輸出到 .shots/）
```
第一次 clone 後執行 `git config core.hooksPath .githooks`（啟用提交時自動整理進度）。`.gitattributes` 強制文字檔一律 LF。
直接開 `web/index.html` 也能看（開發版）；推到 `main` 會自動發佈到 GitHub Pages。

## 文件
| 文件 | 內容 |
|---|---|
| `CLAUDE.md` | 給代理的工作規範與常見要求的標準流程 |
| `docs/規格.md` | 現行功能決定與**版面規則**（單位、網格、區段、驗收） |
| `docs/資料格式.md` | 所有資料檔的寫法、同步行為、命名規則 |
| `docs/進度.md` | 進行中／待辦／待決定／最近完成（提交時自動整理） |
| `docs/參考/SLC認定技.md` | JKA SLC No.1～18 認定技日英名（待填進檢定格子，需抽查） |

## 資料（`data/`、`images/`）
| 內容 | 路徑 | 範本 |
|---|---|---|
| 招式 | `data/tricks/<類型id>/<招式id>.md`（其他類型放 `_<id>.md` 副本；無類型在 `other/`） | `data/tricks/_template.md` |
| 部位／類型標籤 | `data/tags/<區域id>.md`（非部位類型 `type-NN-名稱.md`） | `data/tags/_template.md` |
| 檢定架構 | `data/kentei/Kentei_JKA.md`、`Kentei_GLOKEN.md` | — |
| 檢定招式 | `data/kentei/<單位>_<級別>/`（SLC：`JKA_SLC/noN/`） | — |
| 握持手勢 | `data/grip/<手勢id>.md` | `data/grip/_template.md` |
| 招式圖 | `images/<類型id>/<招式id>.svg|png`（放 `images/` 任一處會自動歸位） | — |
| 手勢圖示 | `images/grip/<手勢id>.svg|png` | — |
| 同步基準（勿動） | `scripts/.sync-state.json` | — |

## 腳本（`scripts/`）
| 檔案 | 功能 |
|---|---|
| `sync.py` | 雙向同步 `data/`（類型／檢定／副本／持法／延伸招）、補建招式檔、改名偵測、連結與影片檢查；最後呼叫 `build.py`。`--watch` 為監看模式（VS Code 開專案自動啟動） |
| `build.py` | 產生 `web/data.js`、`web/img/`（WebP）與發佈用 `dist/`（合併檔案＋`sw.js`） |
| `exams.py` | 把檢定 md 轉成網站的檢定資料（`build.py` 使用） |
| `progress.py` | 整理 `docs/進度.md`（勾選項移到已完成、只留 10 筆）＋檢查文件失效路徑；提交時由 `.githooks/pre-commit` 自動執行 |
| `check.mjs` | 驗證工具：自帶伺服器＋無頭 Chrome，截圖、點擊、量尺寸、跑 JS |

## 網站（`web/`）
| 功能 | JS | CSS |
|---|---|---|
| 啟動、點擊委派、設定切換、搜尋輸入 | `js/main.js` | — |
| 路由（hash ↔ 欄位堆疊） | `js/router.js` | — |
| 外殼：動態欄數、底部列、轉場、捲動還原、頁面快取、字級自動縮放 | `js/shell.js` | `css/layout.css`、`css/bar.css`、`css/motion.css` |
| 網格與共用元件 | — | `css/widgets.css`、`css/base.css`、`css/cards.css` |
| 主頁（部位圖、標籤、握持手勢按鈕） | `js/views/home.js`、`js/diagram.js`、`js/colors.js` | `css/home.css` |
| 部位／類型清單、招式卡 | `js/views/list.js` | `css/cards.css` |
| 招式詳情（名稱、圖、影片、備註、延伸招） | `js/views/detail.js` | `css/detail.css` |
| 搜尋 | `js/views/search.js`、`js/model.js` | `css/search.css` |
| 檢定 | `js/views/exam.js` | `css/exam.css` |
| 握持手勢（索引、詳情） | `js/views/grip.js` | `css/exam.css`、`css/detail.css` |
| 關於 | `js/views/about.js` | `css/sheet.css` |
| 設定（分段控制、加入主畫面、社群／參考資料入口） | `js/views/settings.js`、`js/prefs.js` | `css/settings.css`、`css/sheet.css` |
| 其他資料（未開放） | `js/views/info.js` | — |
| 參考資料、台灣劍玉社群、連結磚 | `js/views/links.js` | `css/sheet.css`（`.link`、`.row`） |
| 影片播放器 | `js/player.js` | `css/player.css` |
| 介面三語字串、名稱退補順序 | `js/i18n.js` | — |
| 備註 `[[ ]]` 連結、搜尋比對 | `js/model.js` | — |
| 圖示、平台判斷 | `js/icons.js` | — |
| 外部網址與清單（參考資料 `refs`、社群 `clubs`、作者） | `js/config.js` | — |
| 頁面骨架、載入順序、meta | `index.html`、`manifest.webmanifest`、`assets/` | — |

產生檔（不要手改、不進 git）：`web/data.js`、`web/img/`、`dist/`、`.shots/`。

## 部署
`.github/workflows/pages.yml`：推到 `main` → 安裝 Pillow → `python scripts/build.py` → 發佈 `dist/`。
