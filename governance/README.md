# Arcana 素材及開發治理 v1
基準：既有 V5-L54 Site source da6295f77431bc9f57c95fd8c55d29ca3f79b5ee（不是 GitHub main 的內容）。GitHub 只存程式、工作索引及匿名統計；實體素材留於既有 Site 來源區，完整清冊僅限私人保存，無第二份素材副本。

## 工作順序
1. 每次工作先查 work-ledger.json 的唯一工作 key、狀態與證據，已完成者先重用。
2. 先查現有素材 UID、來源 UID、父素材及授權紀錄；只在缺少的主題、文化、畫風、構圖時搜尋外部，不以重畫或換檔製造進度。
3. 候選作品先辨認館藏 ID/Commons 檔名，再下載可授權之非音樂檔案至私有暫存區。確認內容 SHA-256、來源、作者、授權、修改限制及用途；同位元即重用，同來源不同尺寸須人工決定是否為必要衍生檔。音樂只重用現有授權素材或另按允許的方式取得。
4. 未授權、未查證、私人資料不可自動公開；既有紀錄不等同法律確認，不刪除未確定的舊素材。
5. 模組先研究行為、資料契約及異常路徑；避免匯入不必要依賴、直接複製 UI 或牌面。新工具僅在實際缺口時評估。
6. 先保存舊清冊、執行必要回歸，再更新基準；保留舊版本及可回復路徑。禁止未經核對自動覆蓋基準。

## 低成本工具（Python 3.9+，無外部依賴）
從治理目錄執行；ROOT 指向實際 Site 原始碼，清冊放在私人位置，不提交公開 repo。
```sh
python asset_registry.py scan --root ROOT --output PRIVATE/registry.json
python asset_registry.py check --root ROOT --registry PRIVATE/registry.json
python asset_registry.py candidate --registry PRIVATE/registry.json --file CANDIDATE --source SOURCE_URL
python -m unittest -v test_registry
```
check 有新增、刪除或 SHA 改變即以非零退出，禁止直接刪除或寫入素材；scan 只寫指定清冊文件。candidate 不自動匯入。來源權利是舊清冊聲明，未重新查證；無來源 UID、未記錄權利、相似畫面及跨來源同作品須人工追溯，非全面視覺去重。比對可偵測檔案差異，未自動化網站 CI 或量測算力節省。

## 內部資料關聯
Asset（SHA-256）— 0..N SourceClaim（來源 UID、權利聲明、清冊）；
Asset — 0..1 ParentAsset（衍生版本）；WorkItem（唯一 key）— 證據與狀態。
正向：需求 → 舊資產 → 外部候選 → 權利與重複檢查 → 變更 → 驗收。
逆向：頁面異常 → 檔案與 SHA → 原始來源／父版本 → 回歸 → 回復。

## 既有本機手札的關聯式 API 孿生（候選，非正式服務）
`python twin/test_twin.py /path/to/site/dist`：透過既有前端 JS 的 ledger + merge API 產出合成備份，送入 SQLite 投影。五個 in-process API：PUT snapshot、GET state、record、session、timeline；實作 revision 衝突、重送冪等、原子寫入、正逆向日期/牌陣/記錄 key 追溯。僅供合成資料測試；無 HTTP listener、無雲端、無登入或實際私人手札匯入。舊版孤兒資料等嚴格檢核失敗須保留原件及人工處理，不可套用至既有網站。UI 契約以現有 L54 歸檔/返程/匯入預覽為基準，尚未接入生產前端。

## 增量驗收（不重跑未變更的測試）
`python release_gate.py --site ROOT --baseline BASE_DIST --registry PRIVATE/registry.json --cache PRIVATE/gate.json`
每次都重新計算真實素材 SHA-256，治理/孿生/UI 回歸各自以輸入內容、執行環境及日期識別；只重執行變更或失效的測試。正式發布前加 `--force` 強制全部重跑。快取僅限可信本機目錄，不提交公開 GitHub、不含私人手札；基準及檔案異動必須人工審核。基準若共用素材路徑，UI 測試不可宣稱獨立驗證歷史素材，改由私人 SHA 清冊獨立確認。仍須實機驗收、授權與回復檢查；通過不是部署核准。
