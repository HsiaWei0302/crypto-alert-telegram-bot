// Pull a crypto news feed, score sentiment by keyword, deliver matches.
const Parser = require('rss-parser');
const parser = new Parser();
const { loadNewsState, saveNewsState } = require('./store');

const POSITIVE = ['adopt', 'bullish', 'launch', 'upgrade', 'support', 'integrate', 'partnership', 'approve', 'rally', 'surge', 'optimism', 'breakthrough'];
const NEGATIVE = ['hack', 'scam', 'fraud', 'ban', 'investigation', 'exploit', 'vulnerability', 'lawsuit', 'crash', 'plunge', 'slump', 'fear'];

function scoreTitle(title) {
    const t = title.toLowerCase();
    let positive = 0, negative = 0, matched = [];
    POSITIVE.forEach(kw => { if (t.includes(kw)) { positive++; matched.push(`+${kw}`); } });
    NEGATIVE.forEach(kw => { if (t.includes(kw)) { negative++; matched.push(`-${kw}`); } });
    const score = positive - negative;
    let label = 'Neutral';
    if (score >= 2) label = 'Strong Positive';
    else if (score === 1) label = 'Positive';
    else if (score === -1) label = 'Negative';
    else if (score <= -2) label = 'Strong Negative';
    return { score, label, matched };
}

async function fetchNew(feedUrl) {
    const state = loadNewsState();
    const seen = new Set(state.processedGuids);
    const feed = await parser.parseURL(feedUrl);
    const fresh = feed.items.filter(it => !seen.has(it.guid || it.link)).slice(0, 10);

    fresh.forEach(it => seen.add(it.guid || it.link));
    state.processedGuids = Array.from(seen).slice(-500); // keep last 500
    state.lastChecked = Date.now();
    saveNewsState(state);

    return fresh.map(it => ({
        title: it.title,
        link: it.link,
        pubDate: it.pubDate,
        ...scoreTitle(it.title)
    }));
}

function matchesKeywords(title, keywords) {
    if (!keywords || !keywords.length) return [];
    const t = title.toLowerCase();
    return keywords.filter(k => t.includes(k.toLowerCase()));
}

module.exports = { fetchNew, matchesKeywords, scoreTitle };
