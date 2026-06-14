<template>
  <div class="fill-blank">
    <div class="game-header">
      <div class="header-left">
        <h2>✏️ 填空模式</h2>
        <span class="difficulty-badge" :class="difficulty">
          {{ difficultyLabel }}
        </span>
      </div>
      <div class="header-stats">
        <span class="stat">得分: {{ score }}</span>
        <span class="stat">连击: {{ currentStreak }}</span>
      </div>
    </div>

    <div v-if="!gameStarted" class="intro-panel">
      <div class="intro-icon">✏️</div>
      <h3>成语填空</h3>
      <p class="intro-desc">根据显示的不完整成语，填写缺失的字</p>
      <p class="intro-desc">每题限时 30 秒，连续答对有额外奖励！</p>

      <div class="difficulty-select">
        <h4>选择难度</h4>
        <div class="difficulty-options">
          <button 
            class="diff-btn" 
            :class="{ active: difficulty === 'easy' }"
            @click="difficulty = 'easy'"
          >
            <span class="diff-icon">🌱</span>
            <span class="diff-name">简单</span>
            <span class="diff-desc">缺 1 字</span>
          </button>
          <button 
            class="diff-btn" 
            :class="{ active: difficulty === 'medium' }"
            @click="difficulty = 'medium'"
          >
            <span class="diff-icon">🌿</span>
            <span class="diff-name">普通</span>
            <span class="diff-desc">缺 2 字</span>
          </button>
          <button 
            class="diff-btn" 
            :class="{ active: difficulty === 'hard' }"
            @click="difficulty = 'hard'"
          >
            <span class="diff-icon">🌳</span>
            <span class="diff-name">困难</span>
            <span class="diff-desc">缺 3 字</span>
          </button>
        </div>
      </div>

      <div v-if="stats" class="quick-stats">
        <div class="qs-item">
          <span class="qs-value">{{ stats.fill_blank_total_games || 0 }}</span>
          <span class="qs-label">总场次</span>
        </div>
        <div class="qs-item">
          <span class="qs-value">{{ stats.fill_blank_max_score || 0 }}</span>
          <span class="qs-label">最高分</span>
        </div>
        <div class="qs-item">
          <span class="qs-value">{{ stats.fill_blank_max_streak || 0 }}</span>
          <span class="qs-label">最高连击</span>
        </div>
      </div>

      <button class="btn btn-primary start-btn" @click="startGame">
        开始挑战 🚀
      </button>
    </div>

    <div v-else-if="!gameOver" class="game-area">
      <div class="timer-bar" :class="{ danger: timeLeft < 10 }">
        <div class="timer-fill" :style="{ width: (timeLeft / 30 * 100) + '%' }"></div>
        <span class="timer-text">{{ timeLeft }}s</span>
      </div>

      <div class="question-display">
        <div class="idiom-slots">
          <span 
            v-for="(char, i) in displayChars" 
            :key="i" 
            class="slot"
            :class="{ blank: isBlankPosition[i], filled: userAnswers[i], correct: showResult && resultCorrect, wrong: showResult && !resultCorrect && isBlankPosition[i] }"
          >
            <span v-if="!isBlankPosition[i]">{{ char }}</span>
            <span v-else-if="userAnswers[i]">{{ userAnswers[i] }}</span>
            <span v-else class="blank-placeholder">_</span>
          </span>
        </div>
        <div class="pinyin-text">{{ currentQuestion.pinyin }}</div>
      </div>

      <div v-if="!showResult" class="input-section">
        <p class="input-hint">请依次输入缺失的 <strong>{{ blankCount }}</strong> 个字</p>
        <div class="input-row">
          <input
            v-for="(_, i) in blankPositions"
            :key="i"
            v-model="userAnswers[blankPositions[i]]"
            class="char-input"
            :class="{ 'has-value': userAnswers[blankPositions[i]] }"
            maxlength="1"
            @input="onCharInput(i)"
            @keydown.backspace="onCharBackspace(i, $event)"
            :ref="el => { if (el) inputRefs[blankPositions[i]] = el }"
          />
        </div>
        <button class="btn btn-primary submit-btn" @click="submitAnswer" :disabled="!canSubmit || submitting">
          {{ submitting ? '提交中...' : '确认答案' }}
        </button>
      </div>

      <div v-else class="result-section" :class="{ correct: resultCorrect, wrong: !resultCorrect }">
        <div class="result-icon">{{ resultCorrect ? '✅' : '❌' }}</div>
        <div class="result-text">{{ resultCorrect ? '回答正确！' : '回答错误' }}</div>
        <div class="correct-answer-row">
          <span>正确答案：</span>
          <span class="answer-text">{{ correctAnswer }}</span>
        </div>
        <div v-if="currentQuestion.explanation" class="explanation">
          释义：{{ currentQuestion.explanation }}
        </div>
        <div v-if="resultCorrect" class="score-gain">
          +{{ lastScoreGain }} 分
          <span v-if="currentStreak > 1" class="streak-bonus">
            ({{ currentStreak }}连击 x{{ streakMultiplier.toFixed(1) }})
          </span>
        </div>
        <button class="btn btn-primary next-btn" @click="nextQuestion">
          下一题 →
        </button>
      </div>
    </div>

    <div v-else class="result-panel">
      <div class="result-icon-big">{{ resultEmoji }}</div>
      <h2>{{ resultTitle }}</h2>
      
      <div class="result-stats">
        <div class="rs-item">
          <span class="rs-value">{{ score }}</span>
          <span class="rs-label">总得分</span>
        </div>
        <div class="rs-item">
          <span class="rs-value">{{ correctCount }}/{{ totalRounds }}</span>
          <span class="rs-label">正确题数</span>
        </div>
        <div class="rs-item">
          <span class="rs-value">{{ maxStreak }}</span>
          <span class="rs-label">最高连击</span>
        </div>
        <div class="rs-item">
          <span class="rs-value">{{ formatDuration(gameDuration) }}</span>
          <span class="rs-label">总用时</span>
        </div>
      </div>

      <div class="result-actions">
        <button class="btn btn-primary" @click="shareResult">
          📤 分享战绩
        </button>
        <button class="btn btn-secondary" @click="restartGame">
          再来一局
        </button>
        <button class="btn btn-secondary" @click="backToHome">
          返回首页
        </button>
      </div>
    </div>

    <div v-if="showShareModal" class="modal-overlay" @click.self="showShareModal = false">
      <div class="modal share-modal">
        <h3>分享战绩</h3>
        <div class="share-card">
          <div class="share-header">
            <span class="share-title">✏️ 成语填空</span>
            <span class="share-mode">{{ difficultyLabel }}</span>
          </div>
          <div class="share-score">
            <span class="score-num">{{ score }}</span>
            <span class="score-label">分</span>
          </div>
          <div class="share-details">
            <div class="share-detail">
              <span>正确率</span>
              <span>{{ correctCount }}/{{ totalRounds }}</span>
            </div>
            <div class="share-detail">
              <span>最高连击</span>
              <span>{{ maxStreak }}</span>
            </div>
            <div class="share-detail">
              <span>用时</span>
              <span>{{ formatDuration(gameDuration) }}</span>
            </div>
          </div>
          <div class="share-footer">
            成语接龙 · 传承中华智慧
          </div>
        </div>
        <div class="share-options">
          <button class="share-btn" @click="copyToClipboard">
            📋 复制文字
          </button>
          <button class="share-btn" @click="saveAsImage">
            🖼️ 保存图片
          </button>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="showShareModal = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import {
  getFillBlankQuestion,
  verifyFillBlankAnswer,
  saveFillBlankResult,
  getFillBlankStats
} from '../api'

const router = useRouter()

const gameStarted = ref(false)
const gameOver = ref(false)
const difficulty = ref('easy')
const score = ref(0)
const correctCount = ref(0)
const totalRounds = ref(10)
const currentRound = ref(0)
const currentStreak = ref(0)
const maxStreak = ref(0)
const timeLeft = ref(30)
const submitting = ref(false)
const showResult = ref(false)
const resultCorrect = ref(false)
const lastScoreGain = ref(0)
const correctAnswer = ref('')
const gameDuration = ref(0)
const gameStartTime = ref(0)
const questionStartTime = ref(0)
const showShareModal = ref(false)
const stats = ref(null)
const wrongIdioms = ref([])

const currentQuestion = ref({
  idiomId: null,
  display: '',
  pinyin: '',
  explanation: '',
  blankPositions: [],
  blankCount: 0
})

const userAnswers = reactive({})
const inputRefs = reactive({})
const timerInterval = ref(null)

const difficultyLabel = computed(() => {
  const map = { easy: '简单', medium: '普通', hard: '困难' }
  return map[difficulty.value] || '普通'
})

const blankPositions = computed(() => currentQuestion.value.blankPositions || [])
const blankCount = computed(() => currentQuestion.value.blankCount || 0)

const displayChars = computed(() => {
  return currentQuestion.value.display ? currentQuestion.value.display.split('') : []
})

const isBlankPosition = computed(() => {
  const set = new Set(blankPositions.value)
  return displayChars.value.map((_, i) => set.has(i))
})

const canSubmit = computed(() => {
  return blankPositions.value.every(pos => userAnswers[pos] && userAnswers[pos].trim())
})

const streakMultiplier = computed(() => {
  if (currentStreak.value >= 10) return 3
  if (currentStreak.value >= 5) return 2
  if (currentStreak.value >= 3) return 1.5
  return 1
})

const resultEmoji = computed(() => {
  const ratio = correctCount.value / totalRounds.value
  if (ratio >= 0.9) return '🏆'
  if (ratio >= 0.7) return '🎉'
  if (ratio >= 0.5) return '👍'
  return '💪'
})

const resultTitle = computed(() => {
  const ratio = correctCount.value / totalRounds.value
  if (ratio >= 0.9) return '太厉害了！'
  if (ratio >= 0.7) return '表现优秀！'
  if (ratio >= 0.5) return '继续加油！'
  return '再接再厉！'
})

function formatDuration(ms) {
  if (!ms) return '0秒'
  const totalSec = Math.floor(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return m > 0 ? `${m}分${s}秒` : `${s}秒`
}

async function loadStats() {
  try {
    const res = await getFillBlankStats()
    if (res.success) {
      stats.value = res.data.stats
    }
  } catch (e) {
    console.error('加载统计失败:', e)
  }
}

function startGame() {
  gameStarted.value = true
  gameOver.value = false
  score.value = 0
  correctCount.value = 0
  currentRound.value = 0
  currentStreak.value = 0
  maxStreak.value = 0
  showResult.value = false
  wrongIdioms.value = []
  gameStartTime.value = Date.now()
  gameDuration.value = 0
  loadQuestion()
}

async function loadQuestion() {
  try {
    showResult.value = false
    submitting.value = false
    resultCorrect.value = false
    lastScoreGain.value = 0
    correctAnswer.value = ''
    
    Object.keys(userAnswers).forEach(k => delete userAnswers[k])
    
    const res = await getFillBlankQuestion(difficulty.value)
    if (res.success) {
      currentQuestion.value = res.data
      timeLeft.value = 30
      questionStartTime.value = Date.now()
      startTimer()
      
      nextTick(() => {
        const firstBlank = blankPositions.value[0]
        if (inputRefs[firstBlank]) {
          inputRefs[firstBlank].focus()
        }
      })
    }
  } catch (e) {
    console.error('加载题目失败:', e)
  }
}

function startTimer() {
  clearInterval(timerInterval.value)
  timerInterval.value = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 0) {
      clearInterval(timerInterval.value)
      handleTimeout()
    }
  }, 1000)
}

function onCharInput(index) {
  const pos = blankPositions.value[index]
  if (userAnswers[pos] && userAnswers[pos].length > 0) {
    if (index < blankPositions.value.length - 1) {
      const nextPos = blankPositions.value[index + 1]
      nextTick(() => {
        if (inputRefs[nextPos]) {
          inputRefs[nextPos].focus()
        }
      })
    }
  }
}

function onCharBackspace(index, event) {
  const pos = blankPositions.value[index]
  if (!userAnswers[pos] && index > 0) {
    event.preventDefault()
    const prevPos = blankPositions.value[index - 1]
    if (inputRefs[prevPos]) {
      inputRefs[prevPos].focus()
      userAnswers[prevPos] = ''
    }
  }
}

async function submitAnswer() {
  if (!canSubmit.value || submitting.value) return
  submitting.value = true
  clearInterval(timerInterval.value)

  const answer = displayChars.value.map((c, i) => {
    return isBlankPosition.value[i] ? userAnswers[i] : c
  }).join('')

  try {
    const res = await verifyFillBlankAnswer(currentQuestion.value.idiomId, answer)
    if (res.success) {
      resultCorrect.value = res.data.correct
      correctAnswer.value = res.data.answer
      currentQuestion.value.explanation = res.data.explanation

      if (res.data.correct) {
        currentStreak.value++
        correctCount.value++
        if (currentStreak.value > maxStreak.value) {
          maxStreak.value = currentStreak.value
        }
        const baseScore = difficulty.value === 'hard' ? 150 : difficulty.value === 'medium' ? 100 : 50
        const timeBonus = Math.max(0, timeLeft.value)
        lastScoreGain.value = Math.round((baseScore + timeBonus) * streakMultiplier.value)
        score.value += lastScoreGain.value
      } else {
        currentStreak.value = 0
        wrongIdioms.value.push({
          idiom: res.data.answer,
          expectedChar: ''
        })
      }

      showResult.value = true
    }
  } catch (e) {
    console.error('提交答案失败:', e)
  } finally {
    submitting.value = false
  }
}

function handleTimeout() {
  if (showResult.value) return
  
  currentStreak.value = 0
  resultCorrect.value = false
  
  loadCorrectAnswer()
}

async function loadCorrectAnswer() {
  try {
    const res = await verifyFillBlankAnswer(currentQuestion.value.idiomId, '__dummy__')
    if (res.success) {
      correctAnswer.value = res.data.answer
      currentQuestion.value.explanation = res.data.explanation
      wrongIdioms.value.push({
        idiom: res.data.answer,
        expectedChar: ''
      })
      showResult.value = true
    }
  } catch (e) {
    console.error('获取答案失败:', e)
  }
}

function nextQuestion() {
  currentRound.value++
  if (currentRound.value >= totalRounds.value) {
    finishGame()
  } else {
    loadQuestion()
  }
}

async function finishGame() {
  gameOver.value = true
  gameDuration.value = Date.now() - gameStartTime.value
  clearInterval(timerInterval.value)

  try {
    await saveFillBlankResult(
      score.value,
      correctCount.value,
      totalRounds.value,
      difficulty.value,
      gameDuration.value,
      wrongIdioms.value,
      maxStreak.value
    )
  } catch (e) {
    console.error('保存成绩失败:', e)
  }
}

function restartGame() {
  startGame()
}

function backToHome() {
  router.push('/')
}

function shareResult() {
  showShareModal.value = true
}

function copyToClipboard() {
  const text = `【成语填空】${difficultyLabel.value}模式
得分：${score.value}分
正确率：${correctCount.value}/${totalRounds.value}
最高连击：${maxStreak.value}
用时：${formatDuration(gameDuration.value)}
来挑战我吧！`
  
  navigator.clipboard.writeText(text).then(() => {
    alert('战绩已复制到剪贴板！')
  }).catch(() => {
    alert('复制失败，请手动复制')
  })
}

function saveAsImage() {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const width = 400
  const height = 320
  canvas.width = width
  canvas.height = height

  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#11998e')
  gradient.addColorStop(1, '#38ef7d')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.fillRect(20, 20, width - 40, height - 40)

  ctx.fillStyle = '#11998e'
  ctx.font = 'bold 18px sans-serif'
  ctx.fillText('✏️ 成语填空', 40, 60)

  ctx.fillStyle = '#94a3b8'
  ctx.font = '14px sans-serif'
  ctx.fillText(difficultyLabel.value + '模式', width - 120, 60)

  ctx.fillStyle = '#11998e'
  ctx.font = 'bold 48px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(score.value + ' 分', width / 2, 130)
  ctx.textAlign = 'left'

  ctx.fillStyle = '#64748b'
  ctx.font = '14px sans-serif'
  const details = [
    `正确率: ${correctCount.value}/${totalRounds.value}`,
    `最高连击: ${maxStreak.value}`,
    `用时: ${formatDuration(gameDuration.value)}`
  ]
  details.forEach((d, i) => {
    ctx.fillText(d, 60, 170 + i * 25)
  })

  ctx.fillStyle = '#94a3b8'
  ctx.font = '12px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('成语接龙 · 传承中华智慧', width / 2, height - 50)
  ctx.textAlign = 'left'

  const link = document.createElement('a')
  link.download = `fill-blank-${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

onMounted(() => {
  loadStats()
})

onUnmounted(() => {
  clearInterval(timerInterval.value)
})
</script>

<style scoped>
.fill-blank {
  max-width: 600px;
  margin: 0 auto;
}

.game-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1rem 1.5rem;
  box-shadow: var(--shadow-sm);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.header-left h2 {
  color: var(--text-primary);
  font-size: 1.25rem;
  margin: 0;
}

.difficulty-badge {
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
}

.difficulty-badge.easy {
  background: rgba(17, 153, 142, 0.15);
  color: #11998e;
}

.difficulty-badge.medium {
  background: rgba(245, 158, 11, 0.15);
  color: #f59e0b;
}

.difficulty-badge.hard {
  background: rgba(235, 51, 73, 0.15);
  color: #eb3349;
}

.header-stats {
  display: flex;
  gap: 1rem;
}

.stat {
  color: var(--text-secondary);
  font-size: 0.9rem;
  font-weight: 500;
}

.intro-panel, .result-panel {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2.5rem 2rem;
  text-align: center;
  box-shadow: var(--shadow-md);
}

.intro-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.intro-panel h3, .result-panel h2 {
  color: var(--text-primary);
  font-size: 1.5rem;
  margin-bottom: 0.75rem;
}

.intro-desc {
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}

.difficulty-select {
  margin: 2rem 0;
}

.difficulty-select h4 {
  color: var(--text-primary);
  margin-bottom: 1rem;
}

.difficulty-options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
}

.diff-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1.25rem 0.75rem;
  border: 2px solid var(--border-color);
  background: var(--bg-tertiary);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.diff-btn:hover {
  transform: translateY(-2px);
  border-color: var(--accent-color);
}

.diff-btn.active {
  border-color: var(--accent-color);
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1));
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.2);
}

.diff-icon {
  font-size: 2rem;
}

.diff-name {
  font-weight: 600;
  color: var(--text-primary);
}

.diff-desc {
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.quick-stats {
  display: flex;
  justify-content: center;
  gap: 2rem;
  margin-bottom: 2rem;
  padding: 1rem;
  background: var(--bg-tertiary);
  border-radius: 12px;
}

.qs-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.qs-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--accent-color);
}

.qs-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

.start-btn {
  padding: 0.875rem 2.5rem;
  font-size: 1.1rem;
}

.game-area {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2rem;
  box-shadow: var(--shadow-md);
}

.timer-bar {
  position: relative;
  height: 28px;
  background: var(--bg-tertiary);
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 2rem;
}

.timer-fill {
  height: 100%;
  background: linear-gradient(90deg, #11998e, #38ef7d);
  border-radius: 14px;
  transition: width 1s linear;
}

.timer-bar.danger .timer-fill {
  background: linear-gradient(90deg, #eb3349, #f45c43);
}

.timer-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-weight: 600;
  color: var(--text-primary);
  font-size: 0.85rem;
}

.question-display {
  text-align: center;
  margin-bottom: 2rem;
}

.idiom-slots {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.slot {
  width: 60px;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  font-weight: 700;
  border-radius: 12px;
  background: var(--bg-tertiary);
  color: var(--text-primary);
  transition: all 0.3s;
}

.slot.blank {
  border: 3px dashed var(--border-color);
  background: var(--bg-secondary);
}

.slot.filled {
  border-color: var(--accent-color);
  background: rgba(102, 126, 234, 0.1);
}

.slot.correct {
  border-color: #11998e;
  background: rgba(17, 153, 142, 0.15);
  color: #11998e;
}

.slot.wrong {
  border-color: #eb3349;
  background: rgba(235, 51, 73, 0.15);
  color: #eb3349;
}

.blank-placeholder {
  color: var(--text-muted);
  font-weight: 400;
}

.pinyin-text {
  font-size: 1rem;
  color: var(--text-secondary);
}

.input-section {
  text-align: center;
}

.input-hint {
  color: var(--text-secondary);
  margin-bottom: 1rem;
}

.input-hint strong {
  color: var(--accent-color);
}

.input-row {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.char-input {
  width: 60px;
  height: 60px;
  text-align: center;
  font-size: 1.5rem;
  font-weight: 600;
  border: 2px solid var(--border-color);
  border-radius: 10px;
  background: var(--input-bg);
  color: var(--text-primary);
  transition: all 0.3s;
}

.char-input:focus {
  outline: none;
  border-color: var(--accent-color);
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.2);
}

.char-input.has-value {
  border-color: var(--accent-color);
  background: rgba(102, 126, 234, 0.05);
}

.submit-btn {
  padding: 0.75rem 3rem;
  font-size: 1rem;
}

.result-section {
  text-align: center;
  padding: 1.5rem;
  border-radius: 12px;
  animation: fadeIn 0.3s ease;
}

.result-section.correct {
  background: rgba(17, 153, 142, 0.1);
  border: 2px solid #11998e;
}

.result-section.wrong {
  background: rgba(235, 51, 73, 0.1);
  border: 2px solid #eb3349;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

.result-icon {
  font-size: 2.5rem;
  margin-bottom: 0.5rem;
}

.result-text {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0.75rem;
}

.correct-answer-row {
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
}

.answer-text {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--accent-color);
  letter-spacing: 0.1em;
}

.explanation {
  font-size: 0.9rem;
  color: var(--text-muted);
  margin-bottom: 1rem;
  padding-top: 0.75rem;
  border-top: 1px dashed var(--border-color);
}

.score-gain {
  font-size: 1.2rem;
  font-weight: 700;
  color: #11998e;
  margin-bottom: 1rem;
}

.streak-bonus {
  font-size: 0.9rem;
  color: #f59e0b;
  margin-left: 0.5rem;
}

.next-btn {
  padding: 0.75rem 2rem;
}

.result-icon-big {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.result-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.75rem;
  margin: 1.5rem 0;
}

.rs-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem 0.5rem;
  background: var(--bg-tertiary);
  border-radius: 10px;
}

.rs-value {
  font-size: 1.25rem;
  font-weight: 700;
  background: linear-gradient(135deg, #11998e, #38ef7d);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.rs-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

.result-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--modal-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease;
}

.modal {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2rem;
  max-width: 420px;
  width: 90%;
}

.share-modal h3 {
  color: var(--text-primary);
  margin-bottom: 1rem;
  text-align: center;
}

.share-card {
  background: linear-gradient(135deg, #11998e, #38ef7d);
  border-radius: 12px;
  padding: 1.5rem;
  color: white;
  margin-bottom: 1.5rem;
}

.share-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.share-title {
  font-size: 1rem;
  font-weight: 600;
}

.share-mode {
  font-size: 0.85rem;
  opacity: 0.9;
}

.share-score {
  text-align: center;
  padding: 1rem 0;
  border-bottom: 1px solid rgba(255,255,255,0.2);
  margin-bottom: 1rem;
}

.score-num {
  font-size: 3rem;
  font-weight: 700;
}

.score-label {
  font-size: 1.2rem;
  opacity: 0.9;
}

.share-details {
  display: flex;
  justify-content: space-around;
  margin-bottom: 1rem;
}

.share-detail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.85rem;
}

.share-detail span:first-child {
  opacity: 0.8;
}

.share-detail span:last-child {
  font-weight: 600;
}

.share-footer {
  text-align: center;
  font-size: 0.75rem;
  opacity: 0.7;
}

.share-options {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.share-btn {
  flex: 1;
  padding: 0.875rem;
  border: 2px solid var(--border-color);
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border-radius: 10px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  transition: all 0.3s;
}

.share-btn:hover {
  border-color: var(--accent-color);
  background: var(--bg-secondary);
  transform: translateY(-2px);
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
