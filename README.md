# 🔔 Crypto Alert Telegram Bot

> A no-database, single-file Telegram bot that watches crypto prices and news, and pings you when something interesting happens.

[繁體中文 README](./README.zh-TW.md) · MIT License · Node.js 18+

---

## ✨ Features

- 💵 **Price alerts** — get pinged when BTC, ETH, SOL etc. crosses a level
- 📈 **Move alerts** — alert on ±X% intraday move from when you set the alert
- 📰 **News keyword watch** — match keywords (e.g. `hack`, `rugpull`, `etf`) in CoinDesk RSS headlines
- 🟢🔴 **Sentiment scoring** — every news item is auto-labeled (Strong Positive → Strong Negative)
- 💾 **Zero-DB persistence** — alerts live in `data/alerts.json`, survives restarts
- ⚡ **One file, zero deploys** — `node src/index.js` and you're live

---

## 🚀 Quick start

```bash
git clone https://github.com/HsiaWei0302/crypto-alert-telegram-bot.git
cd crypto-alert-telegram-bot
npm install

# Get a bot token from @BotFather on Telegram
cp .env.example .env
# edit .env, paste your TELEGRAM_BOT_TOKEN

npm start
```

Then on Telegram, message your bot:

```
/start
/price BTC
/alert BTC > 70000
/watch hack rugpull etf
```

---

## 🧠 Commands

| Command | What it does |
|---|---|
| `/start` | Show help menu |
| `/price BTC` | Current price + 24h change |
| `/alert BTC > 70000` | Alert when BTC crosses above 70k |
| `/alert ETH < 3000` | Alert when ETH falls below 3k |
| `/alert SOL change 5` | Alert on a ±5% move from now |
| `/list` | Show your active alerts + keywords |
| `/delete 2` | Remove alert #2 from list |
| `/news` | Latest 5 headlines + sentiment scores |
| `/watch hack rugpull` | Watch news for keywords |
| `/unwatch hack` | Stop watching a keyword |
| `/help` | Same as `/start` |

---

## 🏗️ Architecture

```
src/
├── index.js       # Telegram command router + polling loops
├── prices.js      # ccxt wrapper with 5s in-memory cache
├── news.js        # RSS parsing + sentiment scoring
└── store.js       # JSON file persistence (no database)
data/
├── alerts.json    # Per-user alert state
└── news_state.json # Dedup of already-processed headlines
```

**Two polling loops** run every `POLL_INTERVAL_MS` (default 60s):
1. Loop through every user's price alerts, fire & remove the matched ones
2. Pull new headlines, score them, send matches to users watching those keywords

---

## ⚙️ Configuration

`.env`:

```
TELEGRAM_BOT_TOKEN=...      # required, from @BotFather
POLL_INTERVAL_MS=60000      # default 60s
NEWS_FEED_URL=https://www.coindesk.com/arc/outboundfeeds/rss/
```

Want a different feed (CoinTelegraph, Decrypt, etc.)? Drop the URL into `NEWS_FEED_URL`.

---

## 🎯 Customization ideas

- Add Discord / Slack output by swapping `bot.sendMessage`
- Add a `/portfolio` command tracking a watchlist's combined PnL
- Push to a database (Postgres, SQLite) if you outgrow `data/alerts.json`
- Replace keyword sentiment with an LLM call for actual NLP

The code is intentionally small (≈300 lines) so it's easy to fork.

---

## 📝 Disclaimer

This bot does **not** trade. It just pings you. What you do after is your business.

## 📄 License

MIT — see [LICENSE](./LICENSE).

---

Built by **Wei** · Available for freelance Telegram/Discord bot, automation, and crypto tooling work.
