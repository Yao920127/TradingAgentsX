# 本地公司 logo

結果頁（`GET /api/logo/{ticker}`）會**優先**使用這裡的 PNG，找不到才走網路來源
（官網 favicon → 依代碼的 logo），最後退回前端的縮寫圓章。

## 資料夾與檔名

| 市場 | 資料夾 | 檔名 | 例子 |
|---|---|---|---|
| 台股上市 | `tw/twse/` | `代碼.png` | `tw/twse/2330.png` |
| 台股上櫃 | `tw/tpex/` | `代碼.png` | `tw/tpex/6488.png` |
| 美股 | `us/` | `代碼.png`（yfinance 格式，class 股用 `-`） | `us/BRK-B.png` |

- 台股查詢時先找 `twse`、再找 `tpex`；`2330.TW`、`6488.TWO` 這類寫法也會對到。
- 資料夾下直接平放的檔案**不會被使用**。

## 規則

- 只支援 **PNG**，大小上限 200 KB；格式不對或過大會被忽略。
- 白色且透明背景的 logo 會自動貼上深色底，避免在白底方塊上消失（`ensure_visible_on_light`）。
- 來源 API 對查無資料的公司會回通用佔位圖（美國國旗、黑底房屋），已列入
  `logo_service.PLACEHOLDER_MD5`，放進來也不會被採用。
- 本地檔案優先於網路來源，所以也能拿來覆蓋品質不佳的圖。
- 公司商標有版權／商標權，正式使用前請確認授權。

## 目前的涵蓋範圍

由 `frontend/public/data/stocks-us.json`、`stocks-tw.json` 的清單批次下載而來；
約兩成的代碼（多為 OTC ADR、權證、特別股、冷門個股）查不到，會走網路來源或縮寫圓章。
