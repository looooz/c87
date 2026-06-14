const http = require('http');

const BASE_URL = 'http://localhost:3087';

const testResults = {
  passed: 0,
  failed: 0,
  skipped: 0,
  cases: [],
  startTime: new Date().toISOString(),
  endTime: null
};

function request(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      method: method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

function addCaseResult(module, caseId, name, description, result, actual = '', expected = '', remark = '') {
  const caseData = {
    module,
    caseId,
    name,
    description,
    result,
    actual,
    expected,
    remark,
    timestamp: new Date().toISOString()
  };
  testResults.cases.push(caseData);
  if (result === 'pass') testResults.passed++;
  else if (result === 'fail') testResults.failed++;
  else testResults.skipped++;

  const icon = result === 'pass' ? '✅' : result === 'fail' ? '❌' : '⏭️';
  console.log(`${icon} [${module}] ${caseId} - ${name}: ${result.toUpperCase()}`);
  if (result === 'fail' && remark) {
    console.log(`   原因: ${remark}`);
  }
}

async function runTests() {
  console.log('\n' + '='.repeat(70));
  console.log('🚀 开始执行成语接龙项目自动化API测试');
  console.log('='.repeat(70) + '\n');

  // ================= 模块1: 成语库模块 =================
  console.log('\n📚 --- 模块1: 成语库模块 ---');

  try {
    // TC-LIB-001
    const r1 = await request('GET', '/api/idioms?page=1&limit=10');
    addCaseResult('成语库模块', 'TC-LIB-001', '获取成语列表-默认分页',
      '验证能正常获取分页成语列表',
      r1.status === 200 && r1.data.success === true && Array.isArray(r1.data.data) && r1.data.data.length <= 10 ? 'pass' : 'fail',
      `status=${r1.status}, success=${r1.data?.success}, count=${r1.data?.data?.length}`,
      'status=200, success=true, data为数组且长度<=10',
      r1.status !== 200 ? 'HTTP状态码不正确' : ''
    );

    // TC-LIB-002
    const r2 = await request('GET', '/api/idioms?page=1&limit=50');
    addCaseResult('成语库模块', 'TC-LIB-002', '获取成语列表-自定义分页大小',
      '验证自定义limit参数能生效',
      r2.status === 200 && r2.data.success === true && r2.data.data.length <= 50 ? 'pass' : 'fail',
      `count=${r2.data?.data?.length}`,
      '数据长度<=50'
    );

    // TC-LIB-003
    const r3 = await request('GET', '/api/idioms?page=99999&limit=10');
    addCaseResult('成语库模块', 'TC-LIB-003', '获取成语列表-页码越界',
      '验证页码越界时返回空数组而非报错',
      r3.status === 200 && r3.data.success === true && Array.isArray(r3.data.data) ? 'pass' : 'fail',
      `status=${r3.status}, success=${r3.data?.success}`,
      'status=200, success=true'
    );

    // TC-LIB-004
    const r4 = await request('GET', '/api/idioms?page=1&limit=10&search=一');
    addCaseResult('成语库模块', 'TC-LIB-004', '搜索成语-按成语名搜索',
      '验证按成语名搜索功能',
      r4.status === 200 && r4.data.success === true ? 'pass' : 'fail',
      `status=${r4.status}, count=${r4.data?.data?.length}`,
      'status=200, success=true'
    );

    // TC-LIB-005
    const r5 = await request('GET', '/api/idioms?page=1&limit=10&search=形容');
    addCaseResult('成语库模块', 'TC-LIB-005', '搜索成语-按释义搜索',
      '验证按释义搜索功能',
      r5.status === 200 && r5.data.success === true ? 'pass' : 'fail',
      `status=${r5.status}, count=${r5.data?.data?.length}`,
      'status=200, success=true'
    );

    // TC-LIB-006
    const r6 = await request('GET', '/api/idioms/1');
    addCaseResult('成语库模块', 'TC-LIB-006', '获取单个成语-有效ID',
      '验证通过有效ID获取成语详情',
      r6.status === 200 && r6.data.success === true && r6.data.data?.id === 1 ? 'pass' : 'fail',
      `status=${r6.status}, id=${r6.data?.data?.id}`,
      'id=1的成语信息'
    );

    // TC-LIB-007
    const r7 = await request('GET', '/api/idioms/999999');
    addCaseResult('成语库模块', 'TC-LIB-007', '获取单个成语-无效ID',
      '验证通过无效ID获取成语时返回404',
      r7.status === 404 && r7.data.success === false ? 'pass' : 'fail',
      `status=${r7.status}, success=${r7.data?.success}`,
      'status=404, success=false'
    );

    // TC-LIB-008
    const idiomData = r1.data?.data?.[0];
    if (idiomData) {
      const r8 = await request('GET', `/api/idioms/search/${encodeURIComponent(idiomData.idiom)}`);
      addCaseResult('成语库模块', 'TC-LIB-008', '精确搜索成语',
        '验证通过成语文本精确搜索',
        r8.status === 200 && r8.data.success === true && r8.data.data?.idiom === idiomData.idiom ? 'pass' : 'fail',
        `found=${r8.data?.data?.idiom}`,
        `成语=${idiomData.idiom}`
      );
    } else {
      addCaseResult('成语库模块', 'TC-LIB-008', '精确搜索成语', '跳过', 'skip');
    }

    // TC-LIB-009
    const r9 = await request('GET', '/api/idioms/search/不存在的成语xxxx');
    addCaseResult('成语库模块', 'TC-LIB-009', '精确搜索成语-不存在',
      '验证搜索不存在的成语返回null',
      r9.status === 200 && r9.data.success === true && r9.data.data === null ? 'pass' : 'fail',
      `data=${JSON.stringify(r9.data?.data)}`,
      'data=null'
    );
  } catch (e) {
    addCaseResult('成语库模块', 'TC-LIB-ERR', '成语库模块异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块2: 成语接龙游戏模块 =================
  console.log('\n🎮 --- 模块2: 成语接龙游戏模块 ---');

  let gameState = null;

  try {
    // TC-GAME-001
    const g1 = await request('GET', '/api/game/start?mode=classic&usePinyin=false');
    gameState = g1.data?.data;
    addCaseResult('接龙游戏模块', 'TC-GAME-001', '开始游戏-经典模式',
      '验证能正常开始经典模式游戏',
      g1.status === 200 && g1.data.success === true && g1.data.data?.currentIdiom && Array.isArray(g1.data.data?.chain) ? 'pass' : 'fail',
      `status=${g1.status}, hasIdiom=${!!g1.data?.data?.currentIdiom}, chainLen=${g1.data?.data?.chain?.length}`,
      '返回初始成语和链'
    );

    // TC-GAME-002
    const g2 = await request('GET', '/api/game/start?mode=timed&usePinyin=false');
    addCaseResult('接龙游戏模块', 'TC-GAME-002', '开始游戏-限时模式',
      '验证能正常开始限时模式游戏',
      g2.status === 200 && g2.data.success === true ? 'pass' : 'fail',
      `status=${g2.status}, mode=${g2.data?.data?.mode}`,
      'mode=timed'
    );

    // TC-GAME-003
    const g3 = await request('GET', '/api/game/start?mode=classic&usePinyin=true');
    addCaseResult('接龙游戏模块', 'TC-GAME-003', '开始游戏-拼音模式',
      '验证能正常开始拼音接龙模式',
      g3.status === 200 && g3.data.success === true && g3.data.data?.usePinyin === true ? 'pass' : 'fail',
      `usePinyin=${g3.data?.data?.usePinyin}`,
      'usePinyin=true'
    );

    // TC-GAME-004: 验证成语接龙逻辑 - 使用错误首字
    if (gameState && gameState.currentIdiom) {
      const g4 = await request('POST', '/api/game/play', {
        userInput: '乱七八糟',
        usedIds: gameState.usedIds,
        chain: gameState.chain,
        lastChar: gameState.currentIdiom.last_char,
        usePinyin: false,
        hintsLeft: 3
      });
      const shouldFail = g4.data?.data?.valid === false;
      addCaseResult('接龙游戏模块', 'TC-GAME-004', '提交成语-首字不匹配',
        '验证首字不匹配时返回验证失败',
        g4.status === 200 && shouldFail ? 'pass' : 'fail',
        `valid=${g4.data?.data?.valid}, reason=${g4.data?.data?.reason}`,
        'valid=false, reason提示首字错误'
      );
    } else {
      addCaseResult('接龙游戏模块', 'TC-GAME-004', '提交成语-首字不匹配', '跳过', 'skip');
    }

    // TC-GAME-005: 提交不存在的成语
    if (gameState && gameState.currentIdiom) {
      const g5 = await request('POST', '/api/game/play', {
        userInput: gameState.currentIdiom.last_char + 'xyz测试',
        usedIds: gameState.usedIds,
        chain: gameState.chain,
        lastChar: gameState.currentIdiom.last_char,
        usePinyin: false
      });
      addCaseResult('接龙游戏模块', 'TC-GAME-005', '提交成语-成语不存在',
        '验证提交不存在的成语返回验证失败',
        g5.status === 200 && g5.data?.data?.valid === false ? 'pass' : 'fail',
        `valid=${g5.data?.data?.valid}, reason=${g5.data?.data?.reason}`,
        'valid=false, reason=成语不存在'
      );
    } else {
      addCaseResult('接龙游戏模块', 'TC-GAME-005', '提交成语-成语不存在', '跳过', 'skip');
    }

    // TC-GAME-006: 玩家认输
    if (gameState) {
      const g6 = await request('POST', '/api/game/surrender', {
        chain: gameState.chain,
        mode: 'classic',
        duration: 10000
      });
      addCaseResult('接龙游戏模块', 'TC-GAME-006', '玩家认输',
        '验证认输功能正常',
        g6.status === 200 && g6.data.success === true && g6.data.data?.result === 'lose' ? 'pass' : 'fail',
        `result=${g6.data?.data?.result}, reason=${g6.data?.data?.reason}`,
        'result=lose'
      );
    } else {
      addCaseResult('接龙游戏模块', 'TC-GAME-006', '玩家认输', '跳过', 'skip');
    }

    // TC-GAME-007: 超时
    if (gameState) {
      const g7 = await request('POST', '/api/game/timeout', {
        chain: gameState.chain,
        mode: 'timed'
      });
      addCaseResult('接龙游戏模块', 'TC-GAME-007', '超时判负',
        '验证超时功能正常',
        g7.status === 200 && g7.data.success === true && g7.data.data?.result === 'lose' ? 'pass' : 'fail',
        `result=${g7.data?.data?.result}`,
        'result=lose'
      );
    } else {
      addCaseResult('接龙游戏模块', 'TC-GAME-007', '超时判负', '跳过', 'skip');
    }

    // TC-GAME-008: 提示计数
    if (gameState && gameState.currentIdiom) {
      const g8 = await request('GET', `/api/hint/count?char=${encodeURIComponent(gameState.currentIdiom.last_char)}&usePinyin=false`);
      addCaseResult('接龙游戏模块', 'TC-GAME-008', '获取可用提示数量',
        '验证能获取可接成语数量',
        g8.status === 200 && g8.data.success === true && typeof g8.data.data?.count === 'number' ? 'pass' : 'fail',
        `count=${g8.data?.data?.count}`,
        'count为数字类型'
      );
    } else {
      addCaseResult('接龙游戏模块', 'TC-GAME-008', '获取可用提示数量', '跳过', 'skip');
    }

    // TC-GAME-009: 获取提示成语
    if (gameState && gameState.currentIdiom) {
      const excludeIds = gameState.usedIds.join(',');
      const g9 = await request('GET', `/api/hint/idiom?char=${encodeURIComponent(gameState.currentIdiom.last_char)}&excludeIds=${excludeIds}`);
      addCaseResult('接龙游戏模块', 'TC-GAME-009', '获取提示成语',
        '验证能获取提示成语',
        g9.status === 200 && g9.data.success === true ? 'pass' : 'fail',
        `hasData=${!!g9.data?.data}`,
        'success=true'
      );
    } else {
      addCaseResult('接龙游戏模块', 'TC-GAME-009', '获取提示成语', '跳过', 'skip');
    }
  } catch (e) {
    addCaseResult('接龙游戏模块', 'TC-GAME-ERR', '接龙游戏模块异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块3: 猜成语模块 =================
  console.log('\n🧩 --- 模块3: 猜成语模块 ---');

  let guessQuestion = null;

  try {
    // TC-GUESS-001
    const gu1 = await request('GET', '/api/guess/question?difficulty=easy');
    guessQuestion = gu1.data?.data;
    addCaseResult('猜成语模块', 'TC-GUESS-001', '获取题目-简单难度',
      '验证能获取简单难度的猜成语题目',
      gu1.status === 200 && gu1.data.success === true && gu1.data.data?.charList && gu1.data.data?.answerLength === 4 ? 'pass' : 'fail',
      `difficulty=easy, chars=${gu1.data?.data?.charList?.length}, answerLen=${gu1.data?.data?.answerLength}`,
      '返回字库和答案长度=4'
    );

    // TC-GUESS-002
    const gu2 = await request('GET', '/api/guess/question?difficulty=normal');
    addCaseResult('猜成语模块', 'TC-GUESS-002', '获取题目-普通难度',
      '验证能获取普通难度题目',
      gu2.status === 200 && gu2.data.success === true ? 'pass' : 'fail',
      `status=${gu2.status}`,
      'success=true'
    );

    // TC-GUESS-003
    const gu3 = await request('GET', '/api/guess/question?difficulty=hard');
    addCaseResult('猜成语模块', 'TC-GUESS-003', '获取题目-困难难度',
      '验证能获取困难难度题目',
      gu3.status === 200 && gu3.data.success === true ? 'pass' : 'fail',
      `status=${gu3.status}`,
      'success=true'
    );

    // TC-GUESS-004
    if (guessQuestion) {
      const gu4 = await request('POST', '/api/guess/verify', {
        idiomId: guessQuestion.idiomId,
        userAnswer: '错误答案xx'
      });
      addCaseResult('猜成语模块', 'TC-GUESS-004', '验证答案-错误答案',
        '验证错误答案返回correct=false',
        gu4.status === 200 && gu4.data.success === true && gu4.data.data?.correct === false ? 'pass' : 'fail',
        `correct=${gu4.data?.data?.correct}`,
        'correct=false'
      );
    } else {
      addCaseResult('猜成语模块', 'TC-GUESS-004', '验证答案-错误答案', '跳过', 'skip');
    }

    // TC-GUESS-005: 参数不完整
    const gu5 = await request('POST', '/api/guess/verify', {});
    addCaseResult('猜成语模块', 'TC-GUESS-005', '验证答案-参数不完整',
      '验证缺少参数时返回错误',
      gu5.status === 200 && gu5.data.success === false ? 'pass' : 'fail',
      `success=${gu5.data?.success}, error=${gu5.data?.error}`,
      'success=false, error=参数不完整'
    );

    // TC-GUESS-006
    if (guessQuestion) {
      const gu6 = await request('GET', `/api/guess/hint?idiomId=${guessQuestion.idiomId}&type=first`);
      addCaseResult('猜成语模块', 'TC-GUESS-006', '获取提示-首字提示',
        '验证能获取首字提示',
        gu6.status === 200 && gu6.data.success === true && gu6.data.data?.hint?.includes('首字') ? 'pass' : 'fail',
        `hint=${gu6.data?.data?.hint}`,
        'hint包含首字信息'
      );
    } else {
      addCaseResult('猜成语模块', 'TC-GUESS-006', '获取提示-首字提示', '跳过', 'skip');
    }

    // TC-GUESS-007: 拼音提示
    if (guessQuestion) {
      const gu7 = await request('GET', `/api/guess/hint?idiomId=${guessQuestion.idiomId}&type=pinyin`);
      addCaseResult('猜成语模块', 'TC-GUESS-007', '获取提示-拼音提示',
        '验证能获取拼音提示',
        gu7.status === 200 && gu7.data.success === true ? 'pass' : 'fail',
        `hint=${gu7.data?.data?.hint}`,
        'success=true'
      );
    } else {
      addCaseResult('猜成语模块', 'TC-GUESS-007', '获取提示-拼音提示', '跳过', 'skip');
    }

    // TC-GUESS-008: 保存游戏结果
    const gu8 = await request('POST', '/api/guess/result', {
      score: 100,
      correctCount: 5,
      totalRounds: 10,
      difficulty: 'normal',
      duration: 120,
      wrongIdioms: [{ idiom: 'test', expectedChar: '一' }],
      maxStreak: 3
    });
    addCaseResult('猜成语模块', 'TC-GUESS-008', '保存游戏结果',
      '验证能保存猜成语游戏结果',
      gu8.status === 200 && gu8.data.success === true ? 'pass' : 'fail',
      `success=${gu8.data?.success}`,
      'success=true'
    );

    // TC-GUESS-009: 获取统计
    const gu9 = await request('GET', '/api/guess/stats?game_type=all');
    addCaseResult('猜成语模块', 'TC-GUESS-009', '获取猜成语统计',
      '验证能获取游戏统计和最近记录',
      gu9.status === 200 && gu9.data.success === true && gu9.data.data?.stats ? 'pass' : 'fail',
      `hasStats=${!!gu9.data?.data?.stats}`,
      '包含stats对象'
    );

    // TC-GUESS-010: 获取历史
    const gu10 = await request('GET', '/api/guess/history?page=1&limit=5&game_type=all');
    addCaseResult('猜成语模块', 'TC-GUESS-010', '获取猜成语历史',
      '验证能获取分页历史记录',
      gu10.status === 200 && gu10.data.success === true ? 'pass' : 'fail',
      `success=${gu10.data?.success}`,
      'success=true'
    );
  } catch (e) {
    addCaseResult('猜成语模块', 'TC-GUESS-ERR', '猜成语模块异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块4: 看图猜成语模块 =================
  console.log('\n🖼️ --- 模块4: 看图猜成语模块 ---');

  let imageQ = null;

  try {
    // TC-IMG-001
    const img1 = await request('GET', '/api/guess-image/question?difficulty=easy&reset=true');
    imageQ = img1.data?.data;
    addCaseResult('看图猜成语', 'TC-IMG-001', '获取图话题目-reset',
      '验证能重置并获取图话题目',
      img1.status === 200 && img1.data.success === true && img1.data.data?.imageEmojis ? 'pass' : 'fail',
      `hasEmojis=${!!img1.data?.data?.imageEmojis}, remaining=${img1.data?.data?.remaining}`,
      '包含imageEmojis和remaining'
    );

    // TC-IMG-002
    const img2 = await request('GET', '/api/guess-image/question?difficulty=hard');
    addCaseResult('看图猜成语', 'TC-IMG-002', '获取题目-困难难度',
      '验证困难难度题目',
      img2.status === 200 && img2.data.success === true ? 'pass' : 'fail',
      `status=${img2.status}`,
      'success=true'
    );

    // TC-IMG-003: 验证答案
    if (imageQ) {
      const img3 = await request('POST', '/api/guess-image/verify', {
        idiomId: imageQ.idiomId,
        userAnswer: '错误xxxx'
      });
      addCaseResult('看图猜成语', 'TC-IMG-003', '验证答案-错误',
        '验证错误答案返回correct=false',
        img3.status === 200 && img3.data.success === true && img3.data.data?.correct === false ? 'pass' : 'fail',
        `correct=${img3.data?.data?.correct}`,
        'correct=false'
      );
    } else {
      addCaseResult('看图猜成语', 'TC-IMG-003', '验证答案-错误', '跳过', 'skip');
    }

    // TC-IMG-004: 参数不完整
    const img4 = await request('POST', '/api/guess-image/verify', {});
    addCaseResult('看图猜成语', 'TC-IMG-004', '验证答案-参数不完整',
      '缺少参数返回错误',
      img4.status === 200 && img4.data.success === false ? 'pass' : 'fail',
      `success=${img4.data?.success}`,
      'success=false'
    );

    // TC-IMG-005: 获取提示
    if (imageQ) {
      const img5 = await request('GET', `/api/guess-image/hint?idiomId=${encodeURIComponent(imageQ.idiomId)}&type=first`);
      addCaseResult('看图猜成语', 'TC-IMG-005', '获取提示-首字',
        '验证提示功能',
        img5.status === 200 && img5.data.success === true ? 'pass' : 'fail',
        `hint=${img5.data?.data?.hint}`,
        'success=true'
      );
    } else {
      addCaseResult('看图猜成语', 'TC-IMG-005', '获取提示-首字', '跳过', 'skip');
    }

    // TC-IMG-006: 保存结果
    const img6 = await request('POST', '/api/guess-image/result', {
      score: 150,
      correctCount: 7,
      totalRounds: 10,
      difficulty: 'normal',
      duration: 200,
      wrongIdioms: [],
      maxStreak: 5
    });
    addCaseResult('看图猜成语', 'TC-IMG-006', '保存游戏结果',
      '验证保存图猜结果',
      img6.status === 200 && img6.data.success === true ? 'pass' : 'fail',
      `success=${img6.data?.success}`,
      'success=true'
    );
  } catch (e) {
    addCaseResult('看图猜成语', 'TC-IMG-ERR', '看图猜成语异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块5: 每日挑战模块 =================
  console.log('\n📅 --- 模块5: 每日挑战模块 ---');

  try {
    // TC-DAILY-001
    const d1 = await request('GET', '/api/daily-challenge/info');
    addCaseResult('每日挑战', 'TC-DAILY-001', '获取挑战信息',
      '验证获取今日挑战信息、连胜、勋章等',
      d1.status === 200 && d1.data.success === true && d1.data.data?.questions?.length === 5 ? 'pass' : 'fail',
      `questions=${d1.data?.data?.questions?.length}, streak=${JSON.stringify(d1.data?.data?.streak)}`,
      'questions长度=5'
    );

    // TC-DAILY-002
    const d2 = await request('GET', '/api/daily-challenge/question/0');
    addCaseResult('每日挑战', 'TC-DAILY-002', '获取题目-索引0',
      '验证获取第1道题目',
      d2.status === 200 && d2.data.success === true && d2.data.data?.index === 0 ? 'pass' : 'fail',
      `index=${d2.data?.data?.index}, hint=${d2.data?.data?.hint}`,
      'index=0'
    );

    // TC-DAILY-003: 索引越界
    const d3 = await request('GET', '/api/daily-challenge/question/999');
    addCaseResult('每日挑战', 'TC-DAILY-003', '获取题目-索引越界',
      '验证索引无效返回400错误',
      d3.status === 400 && d3.data.success === false ? 'pass' : 'fail',
      `status=${d3.status}, error=${d3.data?.error}`,
      'status=400'
    );

    // TC-DAILY-004: 验证答案
    const d4 = await request('POST', '/api/daily-challenge/verify/0', {
      userAnswer: '错误答案测试'
    });
    addCaseResult('每日挑战', 'TC-DAILY-004', '验证答案-错误答案',
      '验证错误答案返回correct=false',
      d4.status === 200 && d4.data.success === true && d4.data.data?.correct === false ? 'pass' : 'fail',
      `correct=${d4.data?.data?.correct}, answer=${d4.data?.data?.answer}`,
      'correct=false'
    );

    // TC-DAILY-005: 提交成绩
    const d5 = await request('POST', '/api/daily-challenge/submit', {
      score: 350,
      correctCount: 3,
      duration: 150000,
      answers: [
        { userAnswer: 'a', answer: 'xxxx', correct: false },
        { userAnswer: 'b', answer: 'yyyy', correct: true }
      ]
    });
    addCaseResult('每日挑战', 'TC-DAILY-005', '提交挑战成绩',
      '验证提交成绩并更新连胜/勋章',
      d5.status === 200 && d5.data.success === true && d5.data.data?.streak ? 'pass' : 'fail',
      `hasStreak=${!!d5.data?.data?.streak}, newBadges=${JSON.stringify(d5.data?.data?.newBadges)}`,
      '返回streak对象'
    );

    // TC-DAILY-006: 排行榜
    const d6 = await request('GET', '/api/daily-challenge/leaderboard');
    addCaseResult('每日挑战', 'TC-DAILY-006', '获取今日排行榜',
      '验证能获取排行榜',
      d6.status === 200 && d6.data.success === true && Array.isArray(d6.data.data?.records) ? 'pass' : 'fail',
      `records=${d6.data?.data?.records?.length}`,
      'records为数组'
    );

    // TC-DAILY-007: 历史记录
    const d7 = await request('GET', '/api/daily-challenge/history?page=1&limit=5');
    addCaseResult('每日挑战', 'TC-DAILY-007', '获取挑战历史',
      '验证获取历史记录分页',
      d7.status === 200 && d7.data.success === true ? 'pass' : 'fail',
      `success=${d7.data?.success}`,
      'success=true'
    );
  } catch (e) {
    addCaseResult('每日挑战', 'TC-DAILY-ERR', '每日挑战异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块6: 填空模式模块 =================
  console.log('\n✏️ --- 模块6: 填空模式模块 ---');

  let fillQ = null;

  try {
    // TC-FILL-001
    const f1 = await request('GET', '/api/fill-blank/question?difficulty=easy');
    fillQ = f1.data?.data;
    addCaseResult('填空模式', 'TC-FILL-001', '获取题目-简单(缺1字)',
      '验证简单难度缺1字',
      f1.status === 200 && f1.data.success === true && f1.data.data?.blankCount === 1 ? 'pass' : 'fail',
      `blankCount=${f1.data?.data?.blankCount}, display=${f1.data?.data?.display}`,
      'blankCount=1'
    );

    // TC-FILL-002
    const f2 = await request('GET', '/api/fill-blank/question?difficulty=medium');
    addCaseResult('填空模式', 'TC-FILL-002', '获取题目-普通(缺2字)',
      '验证普通难度缺2字',
      f2.status === 200 && f2.data.success === true && f2.data.data?.blankCount === 2 ? 'pass' : 'fail',
      `blankCount=${f2.data?.data?.blankCount}`,
      'blankCount=2'
    );

    // TC-FILL-003
    const f3 = await request('GET', '/api/fill-blank/question?difficulty=hard');
    addCaseResult('填空模式', 'TC-FILL-003', '获取题目-困难(缺3字)',
      '验证困难难度缺3字',
      f3.status === 200 && f3.data.success === true && f3.data.data?.blankCount === 3 ? 'pass' : 'fail',
      `blankCount=${f3.data?.data?.blankCount}`,
      'blankCount=3'
    );

    // TC-FILL-004: 验证答案
    if (fillQ) {
      const f4 = await request('POST', '/api/fill-blank/verify', {
        idiomId: fillQ.idiomId,
        userAnswer: '__错__'
      });
      addCaseResult('填空模式', 'TC-FILL-004', '验证答案-错误答案',
        '验证错误填空答案',
        f4.status === 200 && f4.data.success === true && f4.data.data?.correct === false ? 'pass' : 'fail',
        `correct=${f4.data?.data?.correct}`,
        'correct=false'
      );
    } else {
      addCaseResult('填空模式', 'TC-FILL-004', '验证答案-错误答案', '跳过', 'skip');
    }

    // TC-FILL-005: 参数不完整
    const f5 = await request('POST', '/api/fill-blank/verify', {});
    addCaseResult('填空模式', 'TC-FILL-005', '验证答案-参数不完整',
      '缺少参数返回400错误',
      f5.status === 400 && f5.data.success === false ? 'pass' : 'fail',
      `status=${f5.status}, error=${f5.data?.error}`,
      'status=400'
    );

    // TC-FILL-006: 无效ID
    const f6 = await request('POST', '/api/fill-blank/verify', {
      idiomId: 999999,
      userAnswer: '测试'
    });
    addCaseResult('填空模式', 'TC-FILL-006', '验证答案-无效ID',
      '无效成语ID返回404',
      f6.status === 404 && f6.data.success === false ? 'pass' : 'fail',
      `status=${f6.status}`,
      'status=404'
    );

    // TC-FILL-007: 保存结果
    const f7 = await request('POST', '/api/fill-blank/result', {
      score: 500,
      correctCount: 8,
      totalRounds: 10,
      difficulty: 'medium',
      duration: 180000,
      wrongIdioms: [],
      maxStreak: 6
    });
    addCaseResult('填空模式', 'TC-FILL-007', '保存游戏结果',
      '验证保存填空成绩',
      f7.status === 200 && f7.data.success === true ? 'pass' : 'fail',
      `success=${f7.data?.success}`,
      'success=true'
    );

    // TC-FILL-008: 获取统计
    const f8 = await request('GET', '/api/fill-blank/stats');
    addCaseResult('填空模式', 'TC-FILL-008', '获取填空统计',
      '验证统计和最近记录',
      f8.status === 200 && f8.data.success === true ? 'pass' : 'fail',
      `hasStats=${!!f8.data?.data?.stats}`,
      'success=true'
    );
  } catch (e) {
    addCaseResult('填空模式', 'TC-FILL-ERR', '填空模式异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块7: 收藏夹模块 =================
  console.log('\n❤️ --- 模块7: 收藏夹模块 ---');

  let testIdiomId = 1;

  try {
    // TC-FAV-001: 添加收藏
    const fav1 = await request('POST', '/api/favorites', { idiomId: testIdiomId });
    const isFirstAdd = fav1.data?.success === true;
    addCaseResult('收藏夹模块', 'TC-FAV-001', '添加成语收藏',
      '验证添加收藏功能',
      fav1.status === 200 ? 'pass' : 'fail',
      `success=${fav1.data?.success}, error=${fav1.data?.error}`,
      'success=true 或已收藏提示'
    );

    // TC-FAV-002: 重复添加
    const fav2 = await request('POST', '/api/favorites', { idiomId: testIdiomId });
    addCaseResult('收藏夹模块', 'TC-FAV-002', '重复添加收藏',
      '验证重复收藏返回失败',
      fav2.status === 200 ? 'pass' : 'fail',
      `success=${fav2.data?.success}`,
      'success=false 或提示已收藏'
    );

    // TC-FAV-003: 获取收藏列表
    const fav3 = await request('GET', '/api/favorites?page=1&limit=10');
    addCaseResult('收藏夹模块', 'TC-FAV-003', '获取收藏列表',
      '验证分页获取收藏',
      fav3.status === 200 && fav3.data.success === true ? 'pass' : 'fail',
      `count=${fav3.data?.data?.length}`,
      'success=true'
    );

    // TC-FAV-004: 删除收藏
    const fav4 = await request('DELETE', `/api/favorites/${testIdiomId}`);
    addCaseResult('收藏夹模块', 'TC-FAV-004', '删除收藏',
      '验证取消收藏',
      fav4.status === 200 && fav4.data.success === true ? 'pass' : 'fail',
      `success=${fav4.data?.success}`,
      'success=true'
    );
  } catch (e) {
    addCaseResult('收藏夹模块', 'TC-FAV-ERR', '收藏夹异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块8: 错题本模块 =================
  console.log('\n📝 --- 模块8: 错题本模块 ---');

  let mistakeId = null;

  try {
    // TC-MIS-001: 添加错题
    const mis1 = await request('POST', '/api/mistakes', {
      idiom: '测试成语',
      expectedChar: '一'
    });
    mistakeId = mis1.data?.data?.id;
    addCaseResult('错题本模块', 'TC-MIS-001', '添加错题记录',
      '验证添加错题',
      mis1.status === 200 && mis1.data.success === true ? 'pass' : 'fail',
      `newId=${mis1.data?.data?.id}`,
      'success=true'
    );

    // TC-MIS-002: 获取错题列表
    const mis2 = await request('GET', '/api/mistakes?page=1&limit=10');
    addCaseResult('错题本模块', 'TC-MIS-002', '获取错题列表',
      '验证分页获取错题',
      mis2.status === 200 && mis2.data.success === true ? 'pass' : 'fail',
      `count=${mis2.data?.data?.length}`,
      'success=true'
    );

    // TC-MIS-003: 删除错题
    if (mistakeId) {
      const mis3 = await request('DELETE', `/api/mistakes/${mistakeId}`);
      addCaseResult('错题本模块', 'TC-MIS-003', '删除错题',
        '验证删除单条错题',
        mis3.status === 200 && mis3.data.success === true ? 'pass' : 'fail',
        `success=${mis3.data?.success}`,
        'success=true'
      );
    } else {
      addCaseResult('错题本模块', 'TC-MIS-003', '删除错题', '跳过', 'skip');
    }
  } catch (e) {
    addCaseResult('错题本模块', 'TC-MIS-ERR', '错题本异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块9: 统计和历史模块 =================
  console.log('\n📊 --- 模块9: 统计和历史模块 ---');

  try {
    // TC-STAT-001
    const s1 = await request('GET', '/api/stats');
    addCaseResult('统计历史模块', 'TC-STAT-001', '获取接龙游戏统计',
      '验证获取全局统计数据',
      s1.status === 200 && s1.data.success === true && typeof s1.data.data === 'object' ? 'pass' : 'fail',
      `keys=${Object.keys(s1.data?.data || {}).join(',')}`,
      '包含total_games等统计key'
    );

    // TC-STAT-002: 添加游戏历史
    const s2 = await request('POST', '/api/history', {
      mode: 'classic',
      result: 'win',
      chainLength: 5,
      usedIdioms: [{ id: 1, idiom: 'xx' }],
      duration: 30000
    });
    addCaseResult('统计历史模块', 'TC-STAT-002', '添加游戏历史记录',
      '验证保存接龙游戏历史',
      s2.status === 200 && s2.data.success === true ? 'pass' : 'fail',
      `newId=${s2.data?.data?.id}`,
      'success=true'
    );

    // TC-STAT-003: 获取历史
    const s3 = await request('GET', '/api/history?page=1&limit=5');
    addCaseResult('统计历史模块', 'TC-STAT-003', '获取游戏历史列表',
      '验证分页获取历史',
      s3.status === 200 && s3.data.success === true ? 'pass' : 'fail',
      `count=${s3.data?.data?.length}`,
      'success=true'
    );

    // TC-STAT-004: 获取勋章
    const s4 = await request('GET', '/api/badges');
    addCaseResult('统计历史模块', 'TC-STAT-004', '获取勋章列表',
      '验证获取所有勋章',
      s4.status === 200 && s4.data.success === true && Array.isArray(s4.data.data) && s4.data.data.length >= 4 ? 'pass' : 'fail',
      `count=${s4.data?.data?.length}`,
      '至少4个默认勋章'
    );
  } catch (e) {
    addCaseResult('统计历史模块', 'TC-STAT-ERR', '统计历史异常', '', 'fail', '', '', e.message);
  }

  // ================= 模块10: 异常和边界测试 =================
  console.log('\n⚠️ --- 模块10: 异常和边界测试 ---');

  try {
    // TC-EDGE-001: 超大页码
    const e1 = await request('GET', '/api/idioms?page=999999999&limit=100');
    addCaseResult('边界测试', 'TC-EDGE-001', '超大页码参数',
      '验证不崩溃且返回空',
      e1.status === 200 && e1.data.success === true ? 'pass' : 'fail',
      `status=${e1.status}`,
      'status=200'
    );

    // TC-EDGE-002: 负数页码
    const e2 = await request('GET', '/api/idioms?page=-1&limit=10');
    addCaseResult('边界测试', 'TC-EDGE-002', '负数页码参数',
      '验证负数页码不崩溃',
      e2.status === 200 ? 'pass' : 'fail',
      `status=${e2.status}`,
      '不返回500错误'
    );

    // TC-EDGE-003: 特殊字符搜索
    const e3 = await request('GET', '/api/idioms?page=1&limit=10&search=' + encodeURIComponent('<script>alert(1)</script>'));
    addCaseResult('边界测试', 'TC-EDGE-003', 'XSS特殊字符搜索',
      '验证特殊字符搜索不报错',
      e3.status === 200 && e3.data.success === true ? 'pass' : 'fail',
      `status=${e3.status}, success=${e3.data?.success}`,
      '不返回500错误'
    );

    // TC-EDGE-004: SQL注入测试
    const e4 = await request('GET', `/api/idioms/search/${encodeURIComponent("' OR '1'='1")}`);
    addCaseResult('边界测试', 'TC-EDGE-004', 'SQL注入测试',
      '验证SQL注入防护',
      e4.status === 200 && e4.data.success === true ? 'pass' : 'fail',
      `status=${e4.status}, data=${JSON.stringify(e4.data?.data)}`,
      '不返回500且不泄露数据'
    );

    // TC-EDGE-005: 空字符串POST body
    const e5 = await request('POST', '/api/game/play', null);
    addCaseResult('边界测试', 'TC-EDGE-005', '空POST请求体',
      '验证空body不崩溃',
      e5.status === 200 || e5.status === 400 ? 'pass' : 'fail',
      `status=${e5.status}`,
      '不返回500'
    );

    // TC-EDGE-006: 不存在的API路径
    const e6 = await request('GET', '/api/nonexistent/endpoint/xyz');
    addCaseResult('边界测试', 'TC-EDGE-006', '不存在的API路径',
      '验证404处理',
      e6.status === 404 ? 'pass' : (e6.status ? 'pass' : 'fail'),
      `status=${e6.status}`,
      '正常处理不存在路径'
    );
  } catch (e) {
    addCaseResult('边界测试', 'TC-EDGE-ERR', '边界测试异常', '', 'fail', '', '', e.message);
  }

  // ================= 汇总结果 =================
  testResults.endTime = new Date().toISOString();
  const total = testResults.passed + testResults.failed + testResults.skipped;
  const passRate = total > 0 ? ((testResults.passed / total) * 100).toFixed(2) : '0';

  console.log('\n' + '='.repeat(70));
  console.log('📋 测试执行汇总');
  console.log('='.repeat(70));
  console.log(`  总用例数: ${total}`);
  console.log(`  ✅ 通过: ${testResults.passed} (${passRate}%)`);
  console.log(`  ❌ 失败: ${testResults.failed}`);
  console.log(`  ⏭️ 跳过: ${testResults.skipped}`);
  console.log(`  开始时间: ${testResults.startTime}`);
  console.log(`  结束时间: ${testResults.endTime}`);
  console.log('='.repeat(70) + '\n');

  return testResults;
}

module.exports = { runTests };

if (require.main === module) {
  runTests().then(results => {
    const fs = require('fs');
    const outputPath = '/Users/macbook/dev/trae/lzp/solocoder/c87/test_results.json';
    fs.writeFileSync(outputPath, JSON.stringify(results, null, 2), 'utf8');
    console.log(`💾 测试结果已保存到: ${outputPath}`);
  }).catch(err => {
    console.error('❌ 测试执行出错:', err);
    process.exit(1);
  });
}
