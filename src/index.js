// Crypto Alert Telegram Bot
// Watches prices / % moves / news keywords and notifies users on match.
require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const { loadAlerts, saveAlerts } = require('./store');
const { getPrice, get24hChange, normalizeSymbol } = require('./prices');
const { fetchNew, matchesKeywords } = require('./news');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const POLL_INTERVAL = +(process.env.POLL_INTERVAL_MS || 60000);
const NEWS_URL = process.env.NEWS_FEED_URL || 'https://www.coindesk.com/arc/outboundfeeds/rss/';

if (!TOKEN) {
    console.error('❌ Missing TELEGRAM_BOT_TOKEN in .env');
    process.exit(1);
}

const bot = new TelegramBot(TOKEN, { polling: true });
const state = loadAlerts();

function userState(chatId) {
    if (!state[chatId]) state[chatId] = { alerts: [], keywords: [] };
    return state[chatId];
}

function persist() { saveAlerts(state); }

// ---------- Commands ----------
bot.onText(/^\/start$/, (msg) => {
    bot.sendMessage(msg.chat.id, [
        '☕ *Crypto Alert Bot*',
        '',
        'I watch crypto markets and ping you when something interesting happens.',
        '',
        '*Commands*',
        '`/price BTC`               — current price',
        '`/alert BTC > 70000`      — alert when condition hits',
        '`/alert ETH change 5`     — alert on 5% move (24h)',
        '`/list`                    — your active alerts',
        '`/delete 2`                — delete alert #2',
        '`/news`                    — latest scored headlines',
        '`/watch hack rugpull`     — watch news keywords',
        '`/unwatch hack`           — stop watching a keyword',
        '`/help`                    — this menu'
    ].join('\n'), { parse_mode: 'Markdown' });
});

bot.onText(/^\/help$/, (msg) => bot.emit('text', { ...msg, text: '/start' }));

bot.onText(/^\/price\s+(\S+)$/, async (msg, match) => {
    try {
        const symbol = normalizeSymbol(match[1]);
        const { price, changePercent } = await get24hChange(symbol);
        const sign = changePercent >= 0 ? '🟢' : '🔴';
        bot.sendMessage(msg.chat.id, `${sign} *${symbol}*: \`${price}\`  (${changePercent?.toFixed(2)}% / 24h)`, { parse_mode: 'Markdown' });
    } catch (e) {
        bot.sendMessage(msg.chat.id, `❌ ${e.message}`);
    }
});

bot.onText(/^\/alert\s+(\S+)\s+(>|<|change)\s+(\S+)$/, async (msg, match) => {
    try {
        const symbol = normalizeSymbol(match[1]);
        const op = match[2];
        const value = parseFloat(match[3]);
        if (Number.isNaN(value)) throw new Error('Invalid number');

        const u = userState(msg.chat.id);
        const alert = { symbol, op, value, createdAt: Date.now() };
        if (op === 'change') alert.basePrice = await getPrice(symbol);
        u.alerts.push(alert);
        persist();

        const desc = op === 'change'
            ? `${symbol} moves ±${value}% from current ${alert.basePrice}`
            : `${symbol} ${op} ${value}`;
        bot.sendMessage(msg.chat.id, `✅ Alert set: ${desc}`);
    } catch (e) {
        bot.sendMessage(msg.chat.id, `❌ ${e.message}`);
    }
});

bot.onText(/^\/list$/, (msg) => {
    const u = userState(msg.chat.id);
    if (!u.alerts.length && !u.keywords.length) {
        return bot.sendMessage(msg.chat.id, 'No alerts yet. Try `/alert BTC > 70000`', { parse_mode: 'Markdown' });
    }
    const lines = [];
    if (u.alerts.length) {
        lines.push('*Price alerts*');
        u.alerts.forEach((a, i) => {
            const desc = a.op === 'change'
                ? `${a.symbol} ±${a.value}% (base ${a.basePrice})`
                : `${a.symbol} ${a.op} ${a.value}`;
            lines.push(`  ${i + 1}. ${desc}`);
        });
    }
    if (u.keywords.length) {
        lines.push('', '*News keywords*', '  ' + u.keywords.join(', '));
    }
    bot.sendMessage(msg.chat.id, lines.join('\n'), { parse_mode: 'Markdown' });
});

bot.onText(/^\/delete\s+(\d+)$/, (msg, match) => {
    const u = userState(msg.chat.id);
    const idx = parseInt(match[1], 10) - 1;
    if (idx < 0 || idx >= u.alerts.length) {
        return bot.sendMessage(msg.chat.id, '❌ Invalid index. Use /list first.');
    }
    const removed = u.alerts.splice(idx, 1)[0];
    persist();
    bot.sendMessage(msg.chat.id, `🗑️ Removed alert for ${removed.symbol}`);
});

bot.onText(/^\/watch\s+(.+)$/, (msg, match) => {
    const u = userState(msg.chat.id);
    const tokens = match[1].split(/[\s,]+/).map(s => s.toLowerCase()).filter(Boolean);
    const before = new Set(u.keywords);
    tokens.forEach(t => before.add(t));
    u.keywords = Array.from(before);
    persist();
    bot.sendMessage(msg.chat.id, `👀 Watching keywords: ${u.keywords.join(', ')}`);
});

bot.onText(/^\/unwatch\s+(.+)$/, (msg, match) => {
    const u = userState(msg.chat.id);
    const drop = new Set(match[1].split(/[\s,]+/).map(s => s.toLowerCase()).filter(Boolean));
    u.keywords = u.keywords.filter(k => !drop.has(k));
    persist();
    bot.sendMessage(msg.chat.id, u.keywords.length
        ? `👀 Still watching: ${u.keywords.join(', ')}`
        : '✓ No keywords being watched.');
});

bot.onText(/^\/news$/, async (msg) => {
    try {
        const items = await fetchNew(NEWS_URL);
        if (!items.length) return bot.sendMessage(msg.chat.id, 'No new headlines.');
        const text = items.slice(0, 5).map(n => {
            const icon = n.score > 0 ? '🟢' : n.score < 0 ? '🔴' : '⚪';
            return `${icon} *${n.label}* (${n.score})\n[${escapeMd(n.title)}](${n.link})`;
        }).join('\n\n');
        bot.sendMessage(msg.chat.id, text, { parse_mode: 'Markdown', disable_web_page_preview: true });
    } catch (e) {
        bot.sendMessage(msg.chat.id, `❌ News fetch failed: ${e.message}`);
    }
});

function escapeMd(s) { return String(s).replace(/[_*[\]()`]/g, '\\$&'); }

// ---------- Polling loop: prices ----------
async function checkPriceAlerts() {
    for (const chatId of Object.keys(state)) {
        const u = state[chatId];
        if (!u.alerts || !u.alerts.length) continue;
        const triggered = [];
        for (const a of u.alerts) {
            try {
                const price = await getPrice(a.symbol);
                let hit = false, desc = '';
                if (a.op === '>') { hit = price > a.value; desc = `${a.symbol} crossed above ${a.value} → now ${price}`; }
                else if (a.op === '<') { hit = price < a.value; desc = `${a.symbol} crossed below ${a.value} → now ${price}`; }
                else if (a.op === 'change') {
                    const pct = ((price - a.basePrice) / a.basePrice) * 100;
                    hit = Math.abs(pct) >= a.value;
                    desc = `${a.symbol} moved ${pct.toFixed(2)}% (base ${a.basePrice} → ${price})`;
                }
                if (hit) {
                    triggered.push(a);
                    bot.sendMessage(chatId, `🚨 ${desc}`);
                }
            } catch (e) { /* keep loop alive */ }
        }
        // remove triggered one-shot alerts
        if (triggered.length) {
            u.alerts = u.alerts.filter(a => !triggered.includes(a));
            persist();
        }
    }
}

// ---------- Polling loop: news ----------
async function checkNews() {
    let items = [];
    try { items = await fetchNew(NEWS_URL); } catch { return; }
    if (!items.length) return;

    for (const chatId of Object.keys(state)) {
        const u = state[chatId];
        if (!u.keywords || !u.keywords.length) continue;
        for (const n of items) {
            const hits = matchesKeywords(n.title, u.keywords);
            if (hits.length) {
                bot.sendMessage(chatId,
                    `📰 *News match* (keywords: ${hits.join(', ')})\n${escapeMd(n.title)}\n${n.link}`,
                    { parse_mode: 'Markdown', disable_web_page_preview: true });
            }
        }
    }
}

setInterval(() => {
    checkPriceAlerts().catch(() => {});
    checkNews().catch(() => {});
}, POLL_INTERVAL);

console.log(`☕ Crypto Alert Bot online. Polling every ${POLL_INTERVAL}ms.`);
