const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');
const { pinyin } = require('pinyin-pro');

const app = express();
const PORT = process.env.PORT || 3000;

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

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
