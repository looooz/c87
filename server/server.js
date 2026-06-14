const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');
const { pinyin } = require('pinyin-pro');

const app = express();
const PORT = process.env.PORT || 3087;

app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'idiom.db');
let db;

function openDB() {
  return new sqlite3.Database(dbPath, sqlite3.OPEN_READWRITE, (err) => {
    if (err) {
      console.error('打开数据库失败:', err.message);
    }
  });
}

function getDB() {
  if (!db) {
    db = openDB();
  }
  return db;
}

async function ensureGuessTables() {
  const database = getDB();
  const runAsync = (sql, params = []) => new Promise((resolve, reject) => {
    database.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });

  await runAsync(`CREATE TABLE IF NOT EXISTS guess_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    score INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    total_rounds INTEGER NOT NULL DEFAULT 0,
    difficulty TEXT NOT NULL DEFAULT 'normal',
    duration INTEGER,
    wrong_idioms TEXT,
    game_type TEXT NOT NULL DEFAULT 'text',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  const tableInfo = await query(`PRAGMA table_info(guess_history)`);
  const hasGameType = tableInfo.some(col => col.name === 'game_type');
  if (!hasGameType) {
    await run(`ALTER TABLE guess_history ADD COLUMN game_type TEXT NOT NULL DEFAULT 'text'`);
  }

  await runAsync(`CREATE TABLE IF NOT EXISTS guess_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT NOT NULL
  )`);

  const defaultGuessStats = [
    { key: 'guess_total_games', value: '0' },
    { key: 'guess_total_correct', value: '0' },
    { key: 'guess_max_score', value: '0' },
    { key: 'guess_max_streak', value: '0' },
    { key: 'guess_image_total_games', value: '0' },
    { key: 'guess_image_total_correct', value: '0' },
    { key: 'guess_image_max_score', value: '0' },
    { key: 'guess_image_max_streak', value: '0' }
  ];

  for (const stat of defaultGuessStats) {
    await runAsync(
      `INSERT OR IGNORE INTO guess_stats (key, value) VALUES (?, ?)`,
      [stat.key, stat.value]
    );
  }
}

async function ensureDailyChallengeTables() {
  const database = getDB();
  const runAsync = (sql, params = []) => new Promise((resolve, reject) => {
    database.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });

  await runAsync(`CREATE TABLE IF NOT EXISTS daily_challenge_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    challenge_date TEXT NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL DEFAULT 5,
    duration INTEGER DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    answers TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  await runAsync(`CREATE TABLE IF NOT EXISTS user_streaks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    current_streak INTEGER NOT NULL DEFAULT 0,
    max_streak INTEGER NOT NULL DEFAULT 0,
    last_play_date TEXT
  )`);

  const streakCount = await query('SELECT COUNT(*) as cnt FROM user_streaks');
  if (streakCount[0].cnt === 0) {
    await runAsync('INSERT INTO user_streaks (current_streak, max_streak) VALUES (0, 0)');
  }

  await runAsync(`CREATE TABLE IF NOT EXISTS badges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    badge_key TEXT UNIQUE NOT NULL,
    badge_name TEXT NOT NULL,
    badge_desc TEXT,
    icon TEXT,
    unlocked INTEGER NOT NULL DEFAULT 0,
    unlocked_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  const defaultBadges = [
    { key: 'streak_7', name: '七日连胜', desc: '连续7天完成每日挑战', icon: '🏆' },
    { key: 'streak_30', name: '月度达人', desc: '连续30天完成每日挑战', icon: '🌟' },
    { key: 'perfect_daily', name: '完美挑战', desc: '单日挑战全部答对', icon: '💯' },
    { key: 'fill_blank_master', name: '填空大师', desc: '填空模式累计答对100题', icon: '✏️' }
  ];

  for (const badge of defaultBadges) {
    await runAsync(
      `INSERT OR IGNORE INTO badges (badge_key, badge_name, badge_desc, icon) VALUES (?, ?, ?, ?)`,
      [badge.key, badge.name, badge.desc, badge.icon]
    );
  }

  await runAsync(`CREATE TABLE IF NOT EXISTS fill_blank_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    score INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    total_rounds INTEGER NOT NULL DEFAULT 0,
    difficulty TEXT NOT NULL DEFAULT 'easy',
    duration INTEGER,
    wrong_idioms TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  await runAsync(`CREATE TABLE IF NOT EXISTS fill_blank_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    value TEXT NOT NULL
  )`);

  const defaultFillBlankStats = [
    { key: 'fill_blank_total_games', value: '0' },
    { key: 'fill_blank_total_correct', value: '0' },
    { key: 'fill_blank_max_score', value: '0' },
    { key: 'fill_blank_max_streak', value: '0' }
  ];

  for (const stat of defaultFillBlankStats) {
    await runAsync(
      `INSERT OR IGNORE INTO fill_blank_stats (key, value) VALUES (?, ?)`,
      [stat.key, stat.value]
    );
  }

  await runAsync(`CREATE TABLE IF NOT EXISTS user_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT NOT NULL
  )`);
}

function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    const database = getDB();
    database.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    const database = getDB();
    database.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function getRandomIdiom() {
  return query(`
    SELECT i.* 
    FROM idioms i
    WHERE EXISTS (
      SELECT 1 FROM idioms i2 
      WHERE i2.first_char = i.last_char
    )
    ORDER BY RANDOM() 
    LIMIT 1
  `).then(rows => rows[0]);
}

function getIdiomByFirstChar(char, excludeIds = [], usePinyin = false) {
  let sql, params;
  if (usePinyin) {
    const charPinyin = pinyin(char, { toneType: 'none' }).split(' ')[0];
    sql = `SELECT * FROM idioms WHERE first_pinyin = ? AND id NOT IN (${excludeIds.map(() => '?').join(',')}) ORDER BY RANDOM() LIMIT 1`;
    params = [charPinyin, ...excludeIds];
  } else {
    sql = `SELECT * FROM idioms WHERE first_char = ? AND id NOT IN (${excludeIds.map(() => '?').join(',')}) ORDER BY RANDOM() LIMIT 1`;
    params = [char, ...excludeIds];
  }
  return query(sql, params).then(rows => rows[0] || null);
}

function getIdiomsByFirstChar(char, usePinyin = false, limit = 100) {
  let sql, params;
  if (usePinyin) {
    const charPinyin = pinyin(char, { toneType: 'none' }).split(' ')[0];
    sql = 'SELECT * FROM idioms WHERE first_pinyin = ? LIMIT ?';
    params = [charPinyin, limit];
  } else {
    sql = 'SELECT * FROM idioms WHERE first_char = ? LIMIT ?';
    params = [char, limit];
  }
  return query(sql, params);
}

function validateIdiom(idiomText, lastChar, usedIds, usePinyin = false) {
  return new Promise((resolve, reject) => {
    const database = getDB();
    database.get('SELECT * FROM idioms WHERE idiom = ?', [idiomText], (err, idiom) => {
      if (err) reject(err);
      if (!idiom) {
        resolve({ valid: false, reason: '成语不存在' });
        return;
      }
      if (usedIds.includes(idiom.id)) {
        resolve({ valid: false, reason: '该成语已使用过' });
        return;
      }
      if (usePinyin) {
        const lastPinyin = pinyin(lastChar, { toneType: 'none' }).split(' ')[0];
        if (idiom.first_pinyin !== lastPinyin) {
          resolve({ valid: false, reason: `成语首字拼音应为 "${lastPinyin}"` });
          return;
        }
      } else {
        if (idiom.first_char !== lastChar) {
          resolve({ valid: false, reason: `成语首字应为 "${lastChar}"` });
          return;
        }
      }
      resolve({ valid: true, idiom });
    });
  });
}

app.get('/api/idioms', async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const offset = (page - 1) * limit;
    
    let sql = 'SELECT * FROM idioms';
    let countSql = 'SELECT COUNT(*) as total FROM idioms';
    let params = [];
    
    if (search) {
      sql += ' WHERE idiom LIKE ? OR explanation LIKE ?';
      countSql += ' WHERE idiom LIKE ? OR explanation LIKE ?';
      params = [`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`];
    }
    
    sql += ' ORDER BY id LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);
    
    const [idioms, countResult] = await Promise.all([
      query(sql, params),
      query(countSql, params.slice(0, -2))
    ]);
    
    res.json({
      success: true,
      data: idioms,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/idioms/:id', async (req, res) => {
  try {
    const idiom = await query('SELECT * FROM idioms WHERE id = ?', [req.params.id]);
    if (idiom.length === 0) {
      res.status(404).json({ success: false, error: '成语不存在' });
      return;
    }
    res.json({ success: true, data: idiom[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/idioms/search/:text', async (req, res) => {
  try {
    const idiom = await query('SELECT * FROM idioms WHERE idiom = ?', [req.params.text]);
    if (idiom.length === 0) {
      res.json({ success: true, data: null });
      return;
    }
    res.json({ success: true, data: idiom[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/game/start', async (req, res) => {
  try {
    const { mode = 'classic', usePinyin = false } = req.query;
    const idiom = await getRandomIdiom();
    
    res.json({
      success: true,
      data: {
        mode,
        usePinyin: usePinyin === 'true',
        currentIdiom: idiom,
        usedIds: [idiom.id],
        chain: [idiom],
        round: 1,
        hintsLeft: 3,
        startTime: Date.now()
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/game/play', async (req, res) => {
  try {
    const { userInput, usedIds, chain, lastChar, usePinyin = false, hintsLeft } = req.body;
    
    const validation = await validateIdiom(userInput, lastChar, usedIds, usePinyin);
    
    if (!validation.valid) {
      res.json({
        success: true,
        data: {
          valid: false,
          reason: validation.reason
        }
      });
      return;
    }
    
    const userIdiom = validation.idiom;
    const newUsedIds = [...usedIds, userIdiom.id];
    const newChain = [...chain, userIdiom];
    const newLastChar = userIdiom.last_char;
    
    const aiIdiom = await getIdiomByFirstChar(newLastChar, newUsedIds, usePinyin);
    
    if (!aiIdiom) {
      res.json({
        success: true,
        data: {
          valid: true,
          userIdiom,
          aiIdiom: null,
          gameOver: true,
          result: 'win',
          reason: 'AI无法接出成语，恭喜你获胜！',
          chain: newChain,
          usedIds: newUsedIds,
          chainLength: newChain.length
        }
      });
      return;
    }
    
    if (newChain.length >= 20) {
      res.json({
        success: true,
        data: {
          valid: true,
          userIdiom,
          aiIdiom,
          gameOver: true,
          result: 'draw',
          reason: '连续10回合未分胜负，平局！',
          chain: [...newChain, aiIdiom],
          usedIds: [...newUsedIds, aiIdiom.id],
          chainLength: newChain.length + 1
        }
      });
      return;
    }
    
    res.json({
      success: true,
      data: {
        valid: true,
        userIdiom,
        aiIdiom,
        gameOver: false,
        chain: [...newChain, aiIdiom],
        usedIds: [...newUsedIds, aiIdiom.id],
        lastChar: aiIdiom.last_char,
        round: Math.floor((newChain.length + 1) / 2) + 1
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/game/surrender', async (req, res) => {
  try {
    const { chain, mode, duration } = req.body;
    
    res.json({
      success: true,
      data: {
        gameOver: true,
        result: 'lose',
        reason: '你选择了认输',
        chainLength: chain.length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/game/timeout', async (req, res) => {
  try {
    const { chain, mode } = req.body;
    
    res.json({
      success: true,
      data: {
        gameOver: true,
        result: 'lose',
        reason: '超时未作答，判负！',
        chainLength: chain.length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/hint/count', async (req, res) => {
  try {
    const { char, usePinyin = false, excludeIds = '' } = req.query;
    const excludeIdsArr = excludeIds ? excludeIds.split(',').map(Number) : [];
    
    let sql, params;
    if (usePinyin === 'true') {
      const charPinyin = pinyin(char, { toneType: 'none' }).split(' ')[0];
      sql = `SELECT COUNT(*) as count FROM idioms WHERE first_pinyin = ? AND id NOT IN (${excludeIdsArr.map(() => '?').join(',')})`;
      params = [charPinyin, ...excludeIdsArr];
    } else {
      sql = `SELECT COUNT(*) as count FROM idioms WHERE first_char = ? AND id NOT IN (${excludeIdsArr.map(() => '?').join(',')})`;
      params = [char, ...excludeIdsArr];
    }
    
    const result = await query(sql, params);
    res.json({ success: true, data: { count: result[0].count } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/hint/idiom', async (req, res) => {
  try {
    const { char, usePinyin = false, excludeIds = '' } = req.query;
    const excludeIdsArr = excludeIds ? excludeIds.split(',').map(Number) : [];
    
    const idiom = await getIdiomByFirstChar(char, excludeIdsArr, usePinyin === 'true');
    
    if (!idiom) {
      res.json({ success: true, data: null });
      return;
    }
    
    res.json({ success: true, data: idiom });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/favorites', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    
    const [favorites, countResult] = await Promise.all([
      query(`SELECT i.* FROM favorites f 
             JOIN idioms i ON f.idiom_id = i.id 
             ORDER BY f.created_at DESC LIMIT ? OFFSET ?`, 
        [parseInt(limit), offset]),
      query('SELECT COUNT(*) as total FROM favorites')
    ]);
    
    res.json({
      success: true,
      data: favorites,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/favorites', async (req, res) => {
  try {
    const { idiomId } = req.body;
    
    const existing = await query('SELECT * FROM favorites WHERE idiom_id = ?', [idiomId]);
    if (existing.length > 0) {
      res.json({ success: false, error: '已收藏该成语' });
      return;
    }
    
    const result = await run('INSERT INTO favorites (idiom_id) VALUES (?)', [idiomId]);
    res.json({ success: true, data: { id: result.lastID } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/favorites/:id', async (req, res) => {
  try {
    await run('DELETE FROM favorites WHERE idiom_id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/mistakes', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    
    const [mistakes, countResult] = await Promise.all([
      query('SELECT * FROM mistakes ORDER BY created_at DESC LIMIT ? OFFSET ?', 
        [parseInt(limit), offset]),
      query('SELECT COUNT(*) as total FROM mistakes')
    ]);
    
    res.json({
      success: true,
      data: mistakes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/mistakes', async (req, res) => {
  try {
    const { idiom, expectedChar } = req.body;
    const result = await run('INSERT INTO mistakes (idiom, expected_char) VALUES (?, ?)', 
      [idiom, expectedChar]);
    res.json({ success: true, data: { id: result.lastID } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/mistakes/:id', async (req, res) => {
  try {
    await run('DELETE FROM mistakes WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    const [history, countResult] = await Promise.all([
      query('SELECT * FROM game_history ORDER BY created_at DESC LIMIT ? OFFSET ?', 
        [parseInt(limit), offset]),
      query('SELECT COUNT(*) as total FROM game_history')
    ]);
    
    res.json({
      success: true,
      data: history,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/history', async (req, res) => {
  try {
    const { mode, result, chainLength, usedIdioms, duration } = req.body;
    
    const result2 = await run(`INSERT INTO game_history 
      (mode, result, chain_length, used_idioms, duration) 
      VALUES (?, ?, ?, ?, ?)`, 
      [mode, result, chainLength, JSON.stringify(usedIdioms), duration]);
    
    if (result === 'win') {
      await run('UPDATE stats SET value = value + 1 WHERE key IN ("total_games", "total_wins")');
      const currentStreak = await query('SELECT value FROM stats WHERE key = "current_win_streak"');
      const newStreak = parseInt(currentStreak[0].value) + 1;
      await run('UPDATE stats SET value = ? WHERE key = "current_win_streak"', [newStreak.toString()]);
      
      const maxStreak = await query('SELECT value FROM stats WHERE key = "max_win_streak"');
      if (newStreak > parseInt(maxStreak[0].value)) {
        await run('UPDATE stats SET value = ? WHERE key = "max_win_streak"', [newStreak.toString()]);
      }
    } else if (result === 'lose') {
      await run('UPDATE stats SET value = value + 1 WHERE key = "total_games"');
      await run('UPDATE stats SET value = "0" WHERE key = "current_win_streak"');
    } else {
      await run('UPDATE stats SET value = value + 1 WHERE key = "total_games"');
    }
    
    const maxChain = await query('SELECT value FROM stats WHERE key = "max_chain_length"');
    if (chainLength > parseInt(maxChain[0].value)) {
      await run('UPDATE stats SET value = ? WHERE key = "max_chain_length"', [chainLength.toString()]);
    }
    
    res.json({ success: true, data: { id: result2.lastID } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const stats = await query('SELECT key, value FROM stats');
    const statsObj = {};
    stats.forEach(s => {
      statsObj[s.key] = s.value;
    });
    res.json({ success: true, data: statsObj });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

function getRandomIdiomForGuess() {
  return query(`
    SELECT * FROM idioms 
    WHERE LENGTH(idiom) = 4 
    ORDER BY RANDOM() 
    LIMIT 1
  `).then(rows => rows[0]);
}

function getRandomDistractorChars(count, excludeIdiom) {
  const excludeChars = excludeIdiom.split('');
  const placeholders = excludeChars.map(() => '?').join(',');
  return query(`
    SELECT char FROM (
      SELECT DISTINCT SUBSTR(idiom, 1, 1) as char FROM idioms
      WHERE SUBSTR(idiom, 1, 1) NOT IN (${placeholders})
      UNION
      SELECT DISTINCT SUBSTR(idiom, 2, 1) as char FROM idioms
      WHERE SUBSTR(idiom, 2, 1) NOT IN (${placeholders})
      UNION
      SELECT DISTINCT SUBSTR(idiom, 3, 1) as char FROM idioms
      WHERE SUBSTR(idiom, 3, 1) NOT IN (${placeholders})
      UNION
      SELECT DISTINCT SUBSTR(idiom, 4, 1) as char FROM idioms
      WHERE SUBSTR(idiom, 4, 1) NOT IN (${placeholders})
    )
    ORDER BY RANDOM()
    LIMIT ?
  `, [...excludeChars, ...excludeChars, ...excludeChars, ...excludeChars, count])
    .then(rows => rows.map(r => r.char));
}

function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

app.get('/api/guess/question', async (req, res) => {
  try {
    const { difficulty = 'normal' } = req.query;
    
    const idiom = await getRandomIdiomForGuess();
    if (!idiom) {
      res.status(404).json({ success: false, error: '没有可用的成语' });
      return;
    }

    let distractorCount;
    switch (difficulty) {
      case 'easy': distractorCount = 6; break;
      case 'hard': distractorCount = 14; break;
      case 'normal':
      default: distractorCount = 10; break;
    }

    const distractors = await getRandomDistractorChars(distractorCount, idiom.idiom);
    
    const answerChars = idiom.idiom.split('');
    const allChars = shuffleArray([...answerChars, ...distractors]);

    const charList = allChars.map((char, index) => ({
      id: index,
      char,
      selected: false
    }));

    const validIdioms = await query(
      `SELECT id, idiom, pinyin, explanation, source FROM idioms WHERE LENGTH(idiom) = ? AND id != ?`,
      [idiom.idiom.length, idiom.id]
    );
    
    const charPool = new Set(allChars);
    const alternativeAnswers = validIdioms.filter(item => {
      const chars = item.idiom.split('');
      return chars.every(c => charPool.has(c));
    }).map(item => item.idiom);

    res.json({
      success: true,
      data: {
        idiomId: idiom.id,
        pinyin: idiom.pinyin,
        explanation: idiom.explanation,
        source: idiom.source,
        charList,
        answerLength: idiom.idiom.length,
        alternativeAnswers
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/guess/verify', async (req, res) => {
  try {
    const { idiomId, userAnswer, charPool } = req.body;
    
    if (!idiomId || !userAnswer) {
      res.json({ success: false, error: '参数不完整' });
      return;
    }

    const idioms = await query('SELECT * FROM idioms WHERE id = ?', [idiomId]);
    if (idioms.length === 0) {
      res.json({ success: false, error: '成语不存在' });
      return;
    }

    const idiom = idioms[0];
    const isCorrect = userAnswer === idiom.idiom;

    let alternativeMatch = null;
    if (!isCorrect && charPool && charPool.length > 0) {
      const allValidIdioms = await query(
        `SELECT * FROM idioms WHERE LENGTH(idiom) = ? AND id != ?`,
        [userAnswer.length, idiomId]
      );
      const poolSet = new Set(charPool);
      alternativeMatch = allValidIdioms.find(item => {
        if (item.idiom !== userAnswer) return false;
        const chars = item.idiom.split('');
        return chars.every(c => poolSet.has(c));
      });
    }

    const matchedIdiom = isCorrect ? idiom : alternativeMatch;

    res.json({
      success: true,
      data: {
        correct: isCorrect || !!alternativeMatch,
        isPrimary: isCorrect,
        answer: idiom.idiom,
        pinyin: idiom.pinyin,
        explanation: idiom.explanation,
        source: idiom.source,
        alternativeMatch: alternativeMatch ? {
          idiom: alternativeMatch.idiom,
          pinyin: alternativeMatch.pinyin,
          explanation: alternativeMatch.explanation,
          source: alternativeMatch.source
        } : null
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/guess/hint', async (req, res) => {
  try {
    const { idiomId, type = 'first', revealedPositions = '' } = req.query;
    
    const idioms = await query('SELECT * FROM idioms WHERE id = ?', [idiomId]);
    if (idioms.length === 0) {
      res.json({ success: false, error: '成语不存在' });
      return;
    }

    const idiom = idioms[0];
    let hint = '';
    let revealed = revealedPositions ? revealedPositions.split(',').map(Number) : [];
    
    switch (type) {
      case 'pinyin':
        hint = idiom.pinyin;
        break;
      case 'position': {
        const availablePositions = [];
        for (let i = 0; i < idiom.idiom.length; i++) {
          if (!revealed.includes(i)) availablePositions.push(i);
        }
        if (availablePositions.length > 0) {
          const pos = availablePositions[Math.floor(Math.random() * availablePositions.length)];
          hint = `第${pos + 1}个字是「${idiom.idiom[pos]}」`;
          revealed.push(pos);
        } else {
          hint = idiom.pinyin;
        }
        break;
      }
      case 'first':
      default:
        hint = `首字：${idiom.idiom[0]}`;
        revealed.push(0);
        break;
    }

    res.json({
      success: true,
      data: {
        hint,
        revealedPositions: revealed,
        idiom: idiom.idiom,
        pinyin: idiom.pinyin,
        explanation: idiom.explanation
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/guess/result', async (req, res) => {
  try {
    const { score, correctCount, totalRounds, difficulty, duration, wrongIdioms } = req.body;
    
    await run(`INSERT INTO guess_history 
      (score, correct_count, total_rounds, difficulty, duration, wrong_idioms, game_type) 
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [score, correctCount, totalRounds, difficulty, duration, JSON.stringify(wrongIdioms || []), 'text']);

    await run(`UPDATE guess_stats SET value = CAST(value AS INTEGER) + 1 WHERE key = 'guess_total_games'`);
    await run(`UPDATE guess_stats SET value = CAST(value AS INTEGER) + ? WHERE key = 'guess_total_correct'`, [correctCount]);
    
    const maxScore = await query(`SELECT value FROM guess_stats WHERE key = 'guess_max_score'`);
    if (score > parseInt(maxScore[0].value)) {
      await run(`UPDATE guess_stats SET value = ? WHERE key = 'guess_max_score'`, [score.toString()]);
    }
    
    const maxStreak = await query(`SELECT value FROM guess_stats WHERE key = 'guess_max_streak'`);
    const bodyMaxStreak = req.body.maxStreak || 0;
    if (bodyMaxStreak > parseInt(maxStreak[0].value)) {
      await run(`UPDATE guess_stats SET value = ? WHERE key = 'guess_max_streak'`, [bodyMaxStreak.toString()]);
    }

    if (wrongIdioms && wrongIdioms.length > 0) {
      for (const w of wrongIdioms) {
        await run('INSERT INTO mistakes (idiom, expected_char) VALUES (?, ?)',
          [w.idiom || '', w.expectedChar || '']);
      }
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/guess/stats', async (req, res) => {
  try {
    const { game_type = 'all' } = req.query;
    const stats = await query('SELECT key, value FROM guess_stats');
    const statsObj = {};
    stats.forEach(s => {
      statsObj[s.key] = s.value;
    });
    
    let historySql = 'SELECT * FROM guess_history';
    let countSql = 'SELECT COUNT(*) as total FROM guess_history';
    let params = [];
    
    if (game_type !== 'all') {
      historySql += ' WHERE game_type = ?';
      countSql += ' WHERE game_type = ?';
      params = [game_type];
    }
    
    historySql += ' ORDER BY created_at DESC LIMIT 5';
    
    const recentHistory = await query(historySql, params);
    
    res.json({ success: true, data: { stats: statsObj, recentHistory } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/guess/history', async (req, res) => {
  try {
    const { page = 1, limit = 10, game_type = 'all' } = req.query;
    const offset = (page - 1) * limit;
    
    let historySql = 'SELECT * FROM guess_history';
    let countSql = 'SELECT COUNT(*) as total FROM guess_history';
    let params = [];
    let countParams = [];
    
    if (game_type !== 'all') {
      historySql += ' WHERE game_type = ?';
      countSql += ' WHERE game_type = ?';
      params = [game_type];
      countParams = [game_type];
    }
    
    historySql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);
    
    const [history, countResult] = await Promise.all([
      query(historySql, params),
      query(countSql, countParams)
    ]);
    
    res.json({
      success: true,
      data: history,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

const fs = require('fs');
const imageIdiomsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'imageIdioms.json'), 'utf8'));

let imageIdiomPool = [];
let usedImageIdiomIds = new Set();

function resetImageIdiomPool() {
  imageIdiomPool = [...imageIdiomsData];
  usedImageIdiomIds.clear();
  for (let i = imageIdiomPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [imageIdiomPool[i], imageIdiomPool[j]] = [imageIdiomPool[j], imageIdiomPool[i]];
  }
}

resetImageIdiomPool();

function getRandomImageDistractorChars(count, excludeIdiom) {
  const excludeChars = excludeIdiom.split('');
  const allChars = new Set();
  
  imageIdiomsData.forEach(item => {
    item.idiom.split('').forEach(c => allChars.add(c));
  });
  
  excludeChars.forEach(c => allChars.delete(c));
  
  const charArray = Array.from(allChars);
  for (let i = charArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [charArray[i], charArray[j]] = [charArray[j], charArray[i]];
  }
  
  return charArray.slice(0, Math.min(count, charArray.length));
}

app.get('/api/guess-image/question', async (req, res) => {
  try {
    const { difficulty = 'normal', reset = 'false' } = req.query;
    
    if (reset === 'true' || imageIdiomPool.length === 0) {
      resetImageIdiomPool();
    }
    
    if (imageIdiomPool.length === 0) {
      resetImageIdiomPool();
    }
    
    const idiom = imageIdiomPool.pop();
    usedImageIdiomIds.add(idiom.idiom);
    
    let distractorCount;
    switch (difficulty) {
      case 'easy': distractorCount = 6; break;
      case 'hard': distractorCount = 14; break;
      case 'normal':
      default: distractorCount = 10; break;
    }
    
    const distractors = getRandomImageDistractorChars(distractorCount, idiom.idiom);
    const answerChars = idiom.idiom.split('');
    const allChars = shuffleArray([...answerChars, ...distractors]);
    
    const charList = allChars.map((char, index) => ({
      id: index,
      char,
      selected: false
    }));
    
    res.json({
      success: true,
      data: {
        idiomId: idiom.idiom,
        idiom: idiom.idiom,
        pinyin: idiom.pinyin,
        explanation: idiom.explanation,
        source: idiom.source,
        imageEmojis: idiom.imageEmojis,
        imageDesc: idiom.imageDesc,
        charList,
        answerLength: idiom.idiom.length,
        remaining: imageIdiomPool.length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/guess-image/verify', async (req, res) => {
  try {
    const { idiomId, userAnswer } = req.body;
    
    if (!idiomId || !userAnswer) {
      res.json({ success: false, error: '参数不完整' });
      return;
    }
    
    const idiom = imageIdiomsData.find(i => i.idiom === idiomId);
    if (!idiom) {
      res.status(404).json({ success: false, error: '成语不存在' });
      return;
    }
    
    const isCorrect = userAnswer === idiom.idiom;
    
    res.json({
      success: true,
      data: {
        correct: isCorrect,
        answer: idiom.idiom,
        pinyin: idiom.pinyin,
        explanation: idiom.explanation,
        source: idiom.source
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/guess-image/hint', async (req, res) => {
  try {
    const { idiomId, type = 'first' } = req.query;
    
    const idiom = imageIdiomsData.find(i => i.idiom === idiomId);
    if (!idiom) {
      res.status(404).json({ success: false, error: '成语不存在' });
      return;
    }
    
    let hint = '';
    if (type === 'first') {
      hint = `首字是「${idiom.idiom[0]}」`;
    } else if (type === 'pinyin') {
      hint = `拼音：${idiom.pinyin}`;
    } else if (type === 'desc') {
      hint = `释义：${idiom.explanation.substring(0, 20)}...`;
    }
    
    res.json({
      success: true,
      data: { hint }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/guess-image/result', async (req, res) => {
  try {
    const { score, correctCount, totalRounds, difficulty, duration, wrongIdioms, maxStreak } = req.body;
    
    await run(`INSERT INTO guess_history 
      (score, correct_count, total_rounds, difficulty, duration, wrong_idioms, game_type) 
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [score, correctCount, totalRounds, difficulty, duration, JSON.stringify(wrongIdioms || []), 'image']);

    await run(`UPDATE guess_stats SET value = CAST(value AS INTEGER) + 1 WHERE key = 'guess_image_total_games'`);
    await run(`UPDATE guess_stats SET value = CAST(value AS INTEGER) + ? WHERE key = 'guess_image_total_correct'`, [correctCount]);
    
    const maxScore = await query(`SELECT value FROM guess_stats WHERE key = 'guess_image_max_score'`);
    if (score > parseInt(maxScore[0].value)) {
      await run(`UPDATE guess_stats SET value = ? WHERE key = 'guess_image_max_score'`, [score.toString()]);
    }
    
    const streak = maxStreak || 0;
    const maxStreakRecord = await query(`SELECT value FROM guess_stats WHERE key = 'guess_image_max_streak'`);
    if (streak > parseInt(maxStreakRecord[0].value)) {
      await run(`UPDATE guess_stats SET value = ? WHERE key = 'guess_image_max_streak'`, [streak.toString()]);
    }

    if (wrongIdioms && wrongIdioms.length > 0) {
      for (const w of wrongIdioms) {
        await run('INSERT INTO mistakes (idiom, expected_char) VALUES (?, ?)',
          [w.idiom || '', w.expectedChar || '']);
      }
    }
    
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

function getTodayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function seededRandom(seed) {
  let s = seed;
  return function() {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function getDailyChallengeIdioms(dateStr, count = 5) {
  return new Promise((resolve, reject) => {
    const database = getDB();
    database.all(`SELECT * FROM idioms WHERE LENGTH(idiom) = 4 ORDER BY id`, [], async (err, allIdioms) => {
      if (err) {
        reject(err);
        return;
      }
      const seed = dateStr.split('-').reduce((a, b) => a + parseInt(b), 0);
      const rand = seededRandom(seed);
      const shuffled = [...allIdioms];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const selected = shuffled.slice(0, count);
      const questions = selected.map(idiom => {
        const chars = idiom.idiom.split('');
        const hintText = chars.slice(0, 2).join('') + '__';
        return {
          idiomId: idiom.id,
          idiom: idiom.idiom,
          pinyin: idiom.pinyin,
          hint: hintText,
          explanation: idiom.explanation,
          source: idiom.source,
          firstChar: chars[0],
          secondChar: chars[1]
        };
      });
      resolve(questions);
    });
  });
}

app.get('/api/daily-challenge/info', async (req, res) => {
  try {
    const today = getTodayDateStr();
    const questions = await getDailyChallengeIdioms(today, 5);
    const streakRecord = await query('SELECT * FROM user_streaks LIMIT 1');
    const badges = await query('SELECT * FROM badges');
    const todayRecord = await query(
      'SELECT * FROM daily_challenge_records WHERE challenge_date = ? ORDER BY id DESC LIMIT 1',
      [today]
    );

    const questionPreviews = questions.map(q => ({
      idiomId: q.idiomId,
      hint: q.hint,
      pinyin: q.pinyin
    }));

    res.json({
      success: true,
      data: {
        date: today,
        totalQuestions: 5,
        timeLimit: 60,
        questions: questionPreviews,
        streak: streakRecord[0] || { current_streak: 0, max_streak: 0 },
        badges: badges,
        todayCompleted: todayRecord.length > 0 && todayRecord[0].completed === 1,
        todayRecord: todayRecord[0] || null
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/daily-challenge/question/:index', async (req, res) => {
  try {
    const index = parseInt(req.params.index);
    const today = getTodayDateStr();
    const questions = await getDailyChallengeIdioms(today, 5);

    if (index < 0 || index >= questions.length) {
      res.status(400).json({ success: false, error: '题目索引无效' });
      return;
    }

    const q = questions[index];
    res.json({
      success: true,
      data: {
        index,
        idiomId: q.idiomId,
        hint: q.hint,
        pinyin: q.pinyin,
        explanation: q.explanation
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/daily-challenge/verify/:index', async (req, res) => {
  try {
    const index = parseInt(req.params.index);
    const { userAnswer } = req.body;
    const today = getTodayDateStr();
    const questions = await getDailyChallengeIdioms(today, 5);

    if (index < 0 || index >= questions.length) {
      res.status(400).json({ success: false, error: '题目索引无效' });
      return;
    }

    const q = questions[index];
    const isCorrect = userAnswer && userAnswer.trim() === q.idiom;

    res.json({
      success: true,
      data: {
        index,
        correct: isCorrect,
        answer: q.idiom,
        pinyin: q.pinyin,
        explanation: q.explanation,
        source: q.source
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/daily-challenge/submit', async (req, res) => {
  try {
    const { score, correctCount, duration, answers } = req.body;
    const today = getTodayDateStr();

    const existing = await query(
      'SELECT * FROM daily_challenge_records WHERE challenge_date = ? AND completed = 1',
      [today]
    );

    let recordId;
    if (existing.length > 0) {
      const result = await run(
        'UPDATE daily_challenge_records SET score = ?, correct_count = ?, duration = ?, answers = ? WHERE id = ?',
        [score, correctCount, duration, JSON.stringify(answers || []), existing[0].id]
      );
      recordId = existing[0].id;
    } else {
      const result = await run(
        `INSERT INTO daily_challenge_records 
         (challenge_date, score, correct_count, total_questions, duration, completed, answers) 
         VALUES (?, ?, ?, 5, ?, 1, ?)`,
        [today, score, correctCount, duration, JSON.stringify(answers || [])]
      );
      recordId = result.lastID;
    }

    const streakRec = await query('SELECT * FROM user_streaks LIMIT 1');
    let currentStreak = streakRec[0] ? parseInt(streakRec[0].current_streak) : 0;
    let maxStreak = streakRec[0] ? parseInt(streakRec[0].max_streak) : 0;
    const lastPlayDate = streakRec[0] ? streakRec[0].last_play_date : null;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    let newBadges = [];

    if (lastPlayDate !== today) {
      if (lastPlayDate === yStr || !lastPlayDate) {
        currentStreak += 1;
      } else {
        currentStreak = 1;
      }

      if (currentStreak > maxStreak) {
        maxStreak = currentStreak;
      }

      await run(
        'UPDATE user_streaks SET current_streak = ?, max_streak = ?, last_play_date = ?',
        [currentStreak, maxStreak, today]
      );

      if (currentStreak >= 7) {
        const badgeCheck = await query("SELECT * FROM badges WHERE badge_key = 'streak_7'");
        if (badgeCheck.length > 0 && badgeCheck[0].unlocked === 0) {
          await run("UPDATE badges SET unlocked = 1, unlocked_at = ? WHERE badge_key = 'streak_7'", [new Date().toISOString()]);
          newBadges.push('streak_7');
        }
      }
      if (currentStreak >= 30) {
        const badgeCheck = await query("SELECT * FROM badges WHERE badge_key = 'streak_30'");
        if (badgeCheck.length > 0 && badgeCheck[0].unlocked === 0) {
          await run("UPDATE badges SET unlocked = 1, unlocked_at = ? WHERE badge_key = 'streak_30'", [new Date().toISOString()]);
          newBadges.push('streak_30');
        }
      }
    }

    if (correctCount === 5) {
      const badgeCheck = await query("SELECT * FROM badges WHERE badge_key = 'perfect_daily'");
      if (badgeCheck.length > 0 && badgeCheck[0].unlocked === 0) {
        await run("UPDATE badges SET unlocked = 1, unlocked_at = ? WHERE badge_key = 'perfect_daily'", [new Date().toISOString()]);
        newBadges.push('perfect_daily');
      }
    }

    const allBadges = await query('SELECT * FROM badges');

    res.json({
      success: true,
      data: {
        recordId,
        score,
        correctCount,
        streak: { current_streak: currentStreak, max_streak: maxStreak },
        newBadges,
        badges: allBadges
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/daily-challenge/leaderboard', async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date || getTodayDateStr();

    const records = await query(
      `SELECT * FROM daily_challenge_records 
       WHERE challenge_date = ? AND completed = 1 
       ORDER BY score DESC, duration ASC 
       LIMIT 20`,
      [targetDate]
    );

    res.json({
      success: true,
      data: {
        date: targetDate,
        records
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/daily-challenge/history', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const [records, countResult] = await Promise.all([
      query(
        'SELECT * FROM daily_challenge_records WHERE completed = 1 ORDER BY challenge_date DESC LIMIT ? OFFSET ?',
        [parseInt(limit), offset]
      ),
      query('SELECT COUNT(*) as total FROM daily_challenge_records WHERE completed = 1')
    ]);

    res.json({
      success: true,
      data: records,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult[0].total
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

function getFillBlankQuestion(difficulty = 'easy') {
  return new Promise((resolve, reject) => {
    const database = getDB();
    database.all(`SELECT * FROM idioms WHERE LENGTH(idiom) = 4 ORDER BY RANDOM() LIMIT 100`, [], (err, idioms) => {
      if (err) {
        reject(err);
        return;
      }
      if (idioms.length === 0) {
        resolve(null);
        return;
      }
      const idiom = idioms[Math.floor(Math.random() * idioms.length)];
      const chars = idiom.idiom.split('');

      let blankCount;
      switch (difficulty) {
        case 'hard': blankCount = 3; break;
        case 'medium': blankCount = 2; break;
        case 'easy':
        default: blankCount = 1; break;
      }

      const positions = [];
      while (positions.length < blankCount) {
        const pos = Math.floor(Math.random() * 4);
        if (!positions.includes(pos)) {
          positions.push(pos);
        }
      }
      positions.sort((a, b) => a - b);

      const displayChars = chars.map((c, i) => positions.includes(i) ? '_' : c);
      const answerChars = positions.map(p => chars[p]);

      resolve({
        idiomId: idiom.id,
        idiom: idiom.idiom,
        pinyin: idiom.pinyin,
        explanation: idiom.explanation,
        source: idiom.source,
        display: displayChars.join(''),
        blankPositions: positions,
        blankCount,
        answer: answerChars.join(''),
        difficulty
      });
    });
  });
}

app.get('/api/fill-blank/question', async (req, res) => {
  try {
    const { difficulty = 'easy' } = req.query;
    const question = await getFillBlankQuestion(difficulty);

    if (!question) {
      res.status(404).json({ success: false, error: '没有可用的成语' });
      return;
    }

    res.json({
      success: true,
      data: {
        idiomId: question.idiomId,
        display: question.display,
        pinyin: question.pinyin,
        explanation: question.explanation,
        blankPositions: question.blankPositions,
        blankCount: question.blankCount,
        difficulty: question.difficulty
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/fill-blank/verify', async (req, res) => {
  try {
    const { idiomId, userAnswer } = req.body;

    if (!idiomId || userAnswer === undefined) {
      res.status(400).json({ success: false, error: '参数不完整' });
      return;
    }

    const idioms = await query('SELECT * FROM idioms WHERE id = ?', [idiomId]);
    if (idioms.length === 0) {
      res.status(404).json({ success: false, error: '成语不存在' });
      return;
    }

    const idiom = idioms[0];
    const isCorrect = userAnswer.trim() === idiom.idiom;

    res.json({
      success: true,
      data: {
        correct: isCorrect,
        answer: idiom.idiom,
        pinyin: idiom.pinyin,
        explanation: idiom.explanation,
        source: idiom.source
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/fill-blank/result', async (req, res) => {
  try {
    const { score, correctCount, totalRounds, difficulty, duration, wrongIdioms, maxStreak } = req.body;

    await run(
      `INSERT INTO fill_blank_history 
       (score, correct_count, total_rounds, difficulty, duration, wrong_idioms) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [score, correctCount, totalRounds, difficulty, duration, JSON.stringify(wrongIdioms || [])]
    );

    await run("UPDATE fill_blank_stats SET value = CAST(value AS INTEGER) + 1 WHERE key = 'fill_blank_total_games'");
    await run("UPDATE fill_blank_stats SET value = CAST(value AS INTEGER) + ? WHERE key = 'fill_blank_total_correct'", [correctCount]);

    const maxScore = await query("SELECT value FROM fill_blank_stats WHERE key = 'fill_blank_max_score'");
    if (score > parseInt(maxScore[0].value)) {
      await run("UPDATE fill_blank_stats SET value = ? WHERE key = 'fill_blank_max_score'", [score.toString()]);
    }

    const streakRecord = await query("SELECT value FROM fill_blank_stats WHERE key = 'fill_blank_max_streak'");
    const bodyMaxStreak = maxStreak || 0;
    if (bodyMaxStreak > parseInt(streakRecord[0].value)) {
      await run("UPDATE fill_blank_stats SET value = ? WHERE key = 'fill_blank_max_streak'", [bodyMaxStreak.toString()]);
    }

    const totalCorrectRes = await query("SELECT value FROM fill_blank_stats WHERE key = 'fill_blank_total_correct'");
    const totalCorrect = parseInt(totalCorrectRes[0].value) + correctCount;
    if (totalCorrect >= 100) {
      const badgeCheck = await query("SELECT * FROM badges WHERE badge_key = 'fill_blank_master'");
      if (badgeCheck.length > 0 && badgeCheck[0].unlocked === 0) {
        await run("UPDATE badges SET unlocked = 1, unlocked_at = ? WHERE badge_key = 'fill_blank_master'", [new Date().toISOString()]);
      }
    }

    if (wrongIdioms && wrongIdioms.length > 0) {
      for (const w of wrongIdioms) {
        await run('INSERT INTO mistakes (idiom, expected_char) VALUES (?, ?)',
          [w.idiom || '', w.expectedChar || '']);
      }
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/fill-blank/stats', async (req, res) => {
  try {
    const stats = await query('SELECT key, value FROM fill_blank_stats');
    const statsObj = {};
    stats.forEach(s => {
      statsObj[s.key] = s.value;
    });

    const recentHistory = await query(
      'SELECT * FROM fill_blank_history ORDER BY created_at DESC LIMIT 5'
    );

    res.json({ success: true, data: { stats: statsObj, recentHistory } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/badges', async (req, res) => {
  try {
    const badges = await query('SELECT * FROM badges ORDER BY id');
    res.json({ success: true, data: badges });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, async () => {
  await ensureGuessTables();
  await ensureDailyChallengeTables();
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
