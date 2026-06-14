const fs = require('fs');
const path = require('path');
const { pinyin } = require('pinyin-pro');

const idiomMap = new Map();

// 从 genBase.js 读取成语（带拼音）
console.log('正在读取 genBase.js 中的成语...');
const genBaseContent = fs.readFileSync(path.join(__dirname, 'genBase.js'), 'utf8');
const baseIdioms = [];
const baseRegex = /\[\"([^\"]+)\",\s*\"([^\"]+)\",\s*\"([^\"]+)\",\s*\"([^\"]+)\"\]/g;
let baseMatch;
while ((baseMatch = baseRegex.exec(genBaseContent)) !== null) {
  baseIdioms.push({
    idiom: baseMatch[1],
    pinyin: baseMatch[2],
    explanation: baseMatch[3],
    source: baseMatch[4]
  });
}
console.log(`从 genBase.js 读取到 ${baseIdioms.length} 个成语`);
baseIdioms.forEach(item => idiomMap.set(item.idiom, item));

// 从 generateData.js 读取成语
console.log('正在读取 generateData.js 中的成语...');
const genDataContent = fs.readFileSync(path.join(__dirname, 'generateData.js'), 'utf8');
const genIdioms = [];
const genRegex = /A\(\"([^\"]+)\",\s*\"([^\"]+)\",\s*\"([^\"]+)\"\)/g;
let genMatch;
while ((genMatch = genRegex.exec(genDataContent)) !== null) {
  const idiom = genMatch[1];
  const explanation = genMatch[2];
  const source = genMatch[3];
  const py = pinyin(idiom, { toneType: 'symbol', separator: ' ' });
  genIdioms.push({ idiom, pinyin: py, explanation, source });
}
console.log(`从 generateData.js 读取到 ${genIdioms.length} 个成语`);
genIdioms.forEach(item => {
  if (!idiomMap.has(item.idiom)) {
    idiomMap.set(item.idiom, item);
  }
});

// 输出结果
const result = Array.from(idiomMap.values());
console.log(`合并后共有 ${result.length} 个成语（去重后）`);

// 按首字拼音排序
result.sort((a, b) => {
  const pyA = pinyin(a.idiom[0], { toneType: 'none' });
  const pyB = pinyin(b.idiom[0], { toneType: 'none' });
  return pyA.localeCompare(pyB);
});

// 保存到 idioms.json
const outputPath = path.join(__dirname, 'data', 'idioms.json');
fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), 'utf8');
console.log(`成语数据已保存到 ${outputPath}`);

// 统计信息
const firstCharCount = {};
result.forEach(item => {
  const char = item.idiom[0];
  firstCharCount[char] = (firstCharCount[char] || 0) + 1;
});
const sortedChars = Object.entries(firstCharCount).sort((a, b) => b[1] - a[1]);
console.log('\n首字统计（前10）:');
sortedChars.slice(0, 10).forEach(([char, count]) => {
  console.log(`  ${char}: ${count} 个`);
});
