# THE BOOK OF ARCANA | V2.0 Beta 01
BO-CHEN YEH · 2026-12-28 · Integrative release (front-end)
## ARC-DOC-001 系統總體架構書
核心：每日塔羅、每日星語、事件塔羅、日記與可選故事。第一人稱前傳四幕可跳過或重播。BO-CHEN 守書人使用本人原始照片（新增八張原件，背景圖為獨立圖層），Noctis 為虛構黑貓導覽。哥德式整體視覺；八文化場域沿用 V1.1，24 分支、72 結局，加前傳構成九個敘事單元。每個生活事件可入故事、牌陣與日記；不要求公開私事。不做八字、宿命式宣判或依賴性強制登入。
```mermaid
flowchart TD
 A[首頁聖堂] --> P[可略過的四幕前傳]
 A --> D[今日固定塔羅]
 A --> Z[十二星座每日星語]
 A --> T[事件塔羅]
 A --> S[八秘境]
 A --> J[日記年曆]
 P --> A
 Z --> T
 S --> T
 S --> J
 T --> |同題延伸或新題| T
 T --> |自願保存| X[私人古書]
 D --> X
 J --> X
 S --> X
 X --> DB[(D1 持久記憶)]
```
## ARC-DOC-002 資料庫與 ERD
既有 D1 保留七張資料表；本機新版 API 使用同一 schema，毋須刪改資料。
```mermaid
erDiagram
 VISITORS ||--o{ READINGS : owns
 VISITORS ||--o{ LETTERS : writes
 VISITORS ||--o{ TAROT_JOURNEYS : starts
 TAROT_JOURNEYS ||--o{ TAROT_TURNS : contains
 VISITORS ||--o{ DAILY_ENTRIES : records
 VISITORS ||--o{ STORY_ENTRIES : chooses
```
訪客識別採隨機 64 字元密鑰，服務端雜湊、逐次授權，跨訪客禁止互查；刪除全資料依訪客範圍；非端對端加密。尚未保存的文字在當前分頁處理。星座偏好與章節完成標記僅為瀏覽器本機，不存入 D1。不隱性推斷敏感特質。
## ARC-DOC-003 API 技術規格
|方法|路徑|權限／用途|
|---|---|---|
|GET|/api/health|公開，服務狀態；新版附 spreads|
|POST|/api/tarot|公開，洗牌及牌陣|
|POST|/api/visitors|明確同意建立專屬記憶|
|GET/PATCH/DELETE|/api/me|Bearer，查詢／更新偏好／刪全部|
|POST|/api/visit|Bearer，來訪一次|
|GET/POST|/api/readings|Bearer，收藏今日牌|
|DELETE|/api/readings/:id|Bearer，本人收藏|
|GET/POST|/api/letters|Bearer，手札|
|DELETE|/api/letters/:id|Bearer，本人手札|
|GET|/api/journeys|Bearer，旅程列表|
|GET/PUT/DELETE|/api/journeys/:id|Bearer，一段旅程及獨立 turn|
|GET|/api/diary?year=YYYY|Bearer，年份摘要|
|GET/PUT/DELETE|/api/diary/:day|Bearer，當日私人紀錄|
|GET|/api/stories|Bearer，故事列表|
|PUT/DELETE|/api/stories/:id|Bearer，故事保存／刪除|
新版引擎支援 one/two/three/four/five/six/seven。正式舊服務只支援 one/three/five，前端探測 health.spreads，未支援牌陣明示為測試；可下載 JSON，不冒稱雲端保存。後端待憑證問題排除後部署。
## ARC-DOC-004 前端頁面／AED
首頁三核心門、星象穹頂、塔羅提問／翻牌／解讀／續問、八大故事、年曆、書信、古書封面與書背切換、檔案室、黑貓、音樂。每次事件新洗牌且同組不重複。順境路線：辨認資源與可行機會；逆境：辨認限制、可控制／不可控制、求助及下一步。任何故事路線可回頭修改；不要求選擇特定路線。
```mermaid
stateDiagram-v2
 [*] --> Home
 Home --> Prologue
 Prologue --> Home: 完成或跳過
 Home --> Question
 Question --> Shuffled: 問題及牌陣
 Shuffled --> Revealed: 抽滿指定數量
 Shuffled --> Question: 確認重洗
 Revealed --> Question: 續問／新題
 Revealed --> Archive: 同意並保存
 Revealed --> Export: 本機自願下載
 Archive --> Question: 回顧並續問
```
資料來源：15 張可用照片素材（既有七則，新增作者原件八張）；四場原創歷史奇幻場景；既有 22 大秘儀獨立插圖與四款小秘儀底圖，數量與牌名紋章區分 56 張小秘儀。小牌尚非 56 張獨立委製油畫；需下一次美術驗收。現有五首原創音樂分配聖堂、星語、塔羅、日記／手札、古書。尚未完整委製每文化的獨立配樂或每一張照片的影片動畫。星語是日期與星座的象徵性內容，不是即時星曆或天體命盤。
痛點與驗收：首頁主入口 3 個；前傳 4 幕；牌陣 7 種、78 張 ID；星座 12 種；故事 8×3×3；原件八張不重新生成臉；日記按日期私密保存；異常時保留舊 API 及下載。新增四種牌陣正式雲端保存需待新版 API 成功發佈。完整 Instagram 匯出 ZIP 尚未到件；不宣稱已讀 206 帖。
