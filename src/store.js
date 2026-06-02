// Tiny JSON-file persistence. No database, no fuss.
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const ALERTS_FILE = path.join(DATA_DIR, 'alerts.json');
const NEWS_STATE_FILE = path.join(DATA_DIR, 'news_state.json');

function readJSON(file, fallback) {
    if (!fs.existsSync(file)) return fallback;
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
        return fallback;
    }
}

function writeJSON(file, obj) {
    fs.writeFileSync(file, JSON.stringify(obj, null, 2));
}

function loadAlerts() {
    // shape: { [chatId]: { alerts: [...], keywords: [...] } }
    return readJSON(ALERTS_FILE, {});
}
function saveAlerts(state) { writeJSON(ALERTS_FILE, state); }

function loadNewsState() {
    // shape: { processedGuids: [], lastChecked: timestamp }
    return readJSON(NEWS_STATE_FILE, { processedGuids: [], lastChecked: 0 });
}
function saveNewsState(state) { writeJSON(NEWS_STATE_FILE, state); }

module.exports = { loadAlerts, saveAlerts, loadNewsState, saveNewsState };
