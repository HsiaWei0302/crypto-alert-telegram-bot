// Thin wrapper over ccxt + a tiny in-memory cache (avoids hammering the API)
const ccxt = require('ccxt');

const exchange = new ccxt.binance({ enableRateLimit: true });
const cache = new Map();
const TTL = 5000;

async function getPrice(symbol) {
    const now = Date.now();
    const hit = cache.get(symbol);
    if (hit && now - hit.ts < TTL) return hit.price;
    const ticker = await exchange.fetchTicker(symbol);
    const price = ticker.last;
    cache.set(symbol, { price, ts: now });
    return price;
}

async function get24hChange(symbol) {
    const t = await exchange.fetchTicker(symbol);
    return { price: t.last, changePercent: t.percentage };
}

function normalizeSymbol(input) {
    const s = input.trim().toUpperCase();
    if (s.includes('/')) return s;
    if (s.endsWith('USDT')) return `${s.slice(0, -4)}/USDT`;
    return `${s}/USDT`;
}

module.exports = { getPrice, get24hChange, normalizeSymbol };
