# 🔔 加密貨幣警報 Telegram Bot

> 不用資料庫、單一檔案的 Telegram bot，幫你盯價格、追新聞，有事就立刻 ping 你。

[English README](./README.md) · MIT License · Node.js 18+

---

## ✨ 功能

- 💵 **價格警報** — BTC/ETH/SOL 等突破指定價格就通知
- 📈 **波動警報** — 從設定時起算 ±X% 漲跌就通知
- 📰 **新聞關鍵字** — 比對 CoinDesk RSS 標題（`hack`、`rugpull`、`etf` 等）
- 🟢🔴 **情緒評分** — 每則新聞自動標記強正向 → 強負向
- 💾 **零資料庫** — 警報存在 `data/alerts.json`，重啟也不會掉
- ⚡ **一個檔案上線** — `node src/index.js` 就跑起來

---

## 🚀 快速開始

```bash
git clone https://github.com/HsiaWei0302/crypto-alert-telegram-bot.git
cd crypto-alert-telegram-bot
npm install

# 跟 Telegram @BotFather 申請 bot token
cp .env.example .env
# 把 TELEGRAM_BOT_TOKEN 填進 .env

npm start
```

在 Telegram 找你的 bot：

```
/start
/price BTC
/alert BTC > 70000
/watch hack rugpull etf
```

---

## 🧠 指令一覽

| 指令 | 作用 |
|---|---|
| `/start` | 顯示說明選單 |
| `/price BTC` | 當前價格 + 24 小時漲跌 |
| `/alert BTC > 70000` | BTC 突破 70k 時通知 |
| `/alert ETH < 3000` | ETH 跌破 3k 時通知 |
| `/alert SOL change 5` | 從現在起算 ±5% 波動時通知 |
| `/list` | 列出所有警報與關鍵字 |
| `/delete 2` | 移除第 2 則警報 |
| `/news` | 最新 5 則新聞 + 情緒分數 |
| `/watch hack rugpull` | 監看新聞關鍵字 |
| `/unwatch hack` | 取消關鍵字 |
| `/help` | 同 `/start` |

---

## 🏗️ 架構

```
src/
├── index.js       # Telegram 指令路由 + 輪詢主迴圈
├── prices.js      # ccxt 包裝 + 5 秒記憶體快取
├── news.js        # RSS 解析 + 情緒評分
└── store.js       # JSON 檔案持久化（不用資料庫）
data/
├── alerts.json    # 每位使用者的警報狀態
└── news_state.json # 已處理過的新聞去重
```

**兩個輪詢迴圈**，預設每 60 秒跑一次：
1. 跑過所有人的價格警報，命中就觸發並刪除
2. 抓最新新聞、評分、推給有訂閱關鍵字的人

---

## ⚙️ 設定

`.env`：

```
TELEGRAM_BOT_TOKEN=...      # 必填，跟 @BotFather 拿
POLL_INTERVAL_MS=60000      # 預設 60 秒
NEWS_FEED_URL=https://www.coindesk.com/arc/outboundfeeds/rss/
```

想換新聞源（CoinTelegraph、Decrypt 等）？把網址塞進 `NEWS_FEED_URL`。

---

## 🎯 客製化方向

- 改成 Discord/Slack：把 `bot.sendMessage` 換掉就行
- 加 `/portfolio` 指令追蹤一籃子幣的總損益
- 規模大了就換成 Postgres/SQLite
- 把關鍵字情緒換成 LLM 呼叫（真正 NLP）

整個程式刻意保持精簡（約 300 行），方便接案改造。

---

## 📝 免責聲明

這個 bot **不會下單**，只會通知你。後面你想做什麼是你的事。

## 📄 授權

MIT — 詳見 [LICENSE](./LICENSE)。

---

由 **Wei** 製作 · 接案：Telegram/Discord bot、自動化、加密貨幣工具。
