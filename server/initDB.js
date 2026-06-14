const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const { pinyin } = require('pinyin-pro');

const dbPath = path.join(__dirname, 'idiom.db');

if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
  console.log('旧数据库已删除');
}

const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS idioms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    idiom TEXT NOT NULL UNIQUE,
    pinyin TEXT NOT NULL,
    explanation TEXT NOT NULL,
    source TEXT NOT NULL,
    first_char TEXT NOT NULL,
    last_char TEXT NOT NULL,
    first_pinyin TEXT NOT NULL,
    last_pinyin TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    idiom_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (idiom_id) REFERENCES idioms(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS mistakes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    idiom TEXT NOT NULL,
    expected_char TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS game_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mode TEXT NOT NULL,
    result TEXT NOT NULL,
    chain_length INTEGER NOT NULL,
    used_idioms TEXT NOT NULL,
    duration INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS guess_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    score INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    total_rounds INTEGER NOT NULL DEFAULT 0,
    difficulty TEXT NOT NULL DEFAULT 'normal',
    duration INTEGER,
    wrong_idioms TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS guess_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT NOT NULL
  )`);

  const idiomsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'idioms.json'), 'utf8'));

  const stmt = db.prepare(`INSERT INTO idioms 
    (idiom, pinyin, explanation, source, first_char, last_char, first_pinyin, last_pinyin) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

  let count = 0;
  idiomsData.forEach(item => {
    const firstChar = item.idiom[0];
    const lastChar = item.idiom[item.idiom.length - 1];
    const firstPinyin = pinyin(firstChar, { toneType: 'none' }).split(' ')[0];
    const lastPinyin = pinyin(lastChar, { toneType: 'none' }).split(' ')[0];

    try {
      stmt.run(
        item.idiom,
        item.pinyin,
        item.explanation,
        item.source,
        firstChar,
        lastChar,
        firstPinyin,
        lastPinyin
      );
      count++;
    } catch (e) {
      console.log(`跳过重复成语: ${item.idiom}`);
    }
  });

  stmt.finalize();

  const initStats = [
    { key: 'max_win_streak', value: '0' },
    { key: 'current_win_streak', value: '0' },
    { key: 'max_chain_length', value: '0' },
    { key: 'total_games', value: '0' },
    { key: 'total_wins', value: '0' }
  ];

  const statsStmt = db.prepare('INSERT INTO stats (key, value) VALUES (?, ?)');
  initStats.forEach(stat => {
    statsStmt.run(stat.key, stat.value);
  });
  statsStmt.finalize();

  const initGuessStats = [
    { key: 'guess_total_games', value: '0' },
    { key: 'guess_total_correct', value: '0' },
    { key: 'guess_max_score', value: '0' },
    { key: 'guess_max_streak', value: '0' }
  ];

  const guessStatsStmt = db.prepare('INSERT INTO guess_stats (key, value) VALUES (?, ?)');
  initGuessStats.forEach(stat => {
    guessStatsStmt.run(stat.key, stat.value);
  });
  guessStatsStmt.finalize();

  console.log(`成功导入 ${count} 个成语`);
});

db.close();
