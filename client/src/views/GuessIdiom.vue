<template>
  <div class="guess-page">
    <div class="game-header">
      <div class="header-left">
        <span class="game-title">🧩 猜成语</span>
        <span class="score-badge">得分：{{ score }}</span>
        <span class="level-badge">第 {{ currentLevel }}/{{ totalRounds }} 题</span>
        <span v-if="currentStreak > 0" class="streak-badge">🔥 连胜 {{ currentStreak }}</span>
      </div>
      <div class="header-right">
        <button class="btn-icon" @click="changeDifficulty" title="切换难度">
          {{ difficultyLabel }}
        </button>
        <button class="btn-icon" @click="goHome" title="返回首页">
          🏠
        </button>
      </div>
    </div>

    <div v-if="loading" class="loading-wrap">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <div v-else-if="gameOver" class="game-over-wrap">
      <div class="game-over-card">
        <div class="game-over-icon">
          {{ correctCount >= totalRounds * 0.8 ? '🏆' : correctCount >= totalRounds * 0.5 ? '🎉' : '💪' }}
        </div>
        <h2 class="game-over-title">游戏结束</h2>
        <div class="game-over-stats">
          <div class="stat-row">
            <span class="stat-label">最终得分</span>
            <span class="stat-value score">{{ score }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">正确率</span>
            <span class="stat-value">{{ Math.round(correctCount / totalRounds * 100) }}%</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">答对题数</span>
            <span class="stat-value">{{ correctCount }}/{{ totalRounds }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">最高连胜</span>
            <span class="stat-value">{{ maxStreak }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">游戏难度</span>
            <span class="stat-value">{{ difficultyLabel }}</span>
          </div>
          <div class="stat-row">
            <span class="stat-label">用时</span>
            <span class="stat-value">{{ formatDuration(gameDuration) }}</span>
          </div>
        </div>
        <div class="game-over-actions">
          <button class="btn btn-primary btn-lg" @click="restartGame">
            🔄 再来一局
          </button>
          <button class="btn btn-secondary btn-lg" @click="goHome">
            🏠 返回首页
          </button>
        </div>
      </div>
    </div>

    <div v-else class="game-content">
      <div class="question-card" @click="showIdiomDetail">
        <div class="question-label">成语释义</div>
        <div class="question-text">{{ questionData?.explanation || '暂无释义' }}</div>
        <div v-if="hintText" class="hint-text">
          <span class="hint-icon">💡</span>
          {{ hintText }}
        </div>
        <div v-if="questionData?.source" class="source-text">
          <span class="source-icon">📖</span>
          出自：{{ questionData.source }}
        </div>
      </div>

      <div class="answer-area">
        <div class="answer-slots">
          <div
            v-for="(slot, index) in answerSlots"
            :key="index"
            class="answer-slot"
            :class="{ 
              'filled': slot.char, 
              'correct': showResult && isCorrect,
              'wrong': showResult && !isCorrect,
              'empty': !slot.char && index === nextSlotIndex
            }"
            @click="removeChar(index)"
          >
            <span v-if="slot.char" class="slot-char">{{ slot.char }}</span>
            <span v-else class="slot-placeholder">{{ index + 1 }}</span>
          </div>
        </div>
        <div v-if="showResult" class="result-reveal">
          <span :class="isCorrect ? 'correct-text' : 'wrong-text'">
            {{ isCorrect ? '🎉 回答正确！' : '😅 回答错误' }}
            {{ alternativeMatch ? '（答案不唯一）' : '' }}
          </span>
          <p class="correct-answer">正确答案：{{ questionData?.idiom }}</p>
          <p class="correct-pinyin">{{ questionData?.pinyin }}</p>
          <div v-if="alternativeMatch" class="alternative-answer">
            <p class="alternative-title">你答出了另一个正确成语：</p>
            <p class="alternative-idiom">{{ alternativeMatch.idiom }}</p>
            <p class="alternative-pinyin">{{ alternativeMatch.pinyin }}</p>
            <p class="alternative-explanation">{{ alternativeMatch.explanation }}</p>
          </div>
        </div>
      </div>

      <div class="char-grid">
        <button
          v-for="item in charList"
          :key="item.id"
          class="char-btn"
          :class="{ 'selected': item.selected, 'disabled': showResult }"
          @click="selectChar(item)"
          :disabled="showResult"
        >
          {{ item.char }}
        </button>
      </div>

      <div class="action-row">
        <button class="btn btn-hint" @click="useHint" :disabled="hintsLeft <= 0 || showResult">
          💡 提示 ({{ hintsLeft }})
        </button>
        <button class="btn btn-clear" @click="clearAnswer" :disabled="showResult || selectedCount === 0">
          🔄 清空
        </button>
        <button 
          class="btn btn-submit" 
          @click="submitAnswer" 
          :disabled="selectedCount < answerLength || showResult || submitting"
        >
          {{ submitting ? '提交中...' : '✓ 提交' }}
        </button>
      </div>

      <div v-if="showResult" class="next-row">
        <button class="btn btn-primary btn-lg" @click="nextQuestion">
          {{ currentLevel >= totalRounds ? '查看结果 →' : '下一题 →' }}
        </button>
      </div>
    </div>

    <div v-if="detailIdiom" class="modal-overlay" @click.self="detailIdiom = null">
      <div class="modal">
        <h2>{{ detailIdiom.idiom }}</h2>
        <div class="detail-row">
          <span class="detail-label">拼音：</span>
          <span>{{ detailIdiom.pinyin }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">释义：</span>
          <span>{{ detailIdiom.explanation }}</span>
        </div>
        <div v-if="detailIdiom.source" class="detail-row">
          <span class="detail-label">出处：</span>
          <span>{{ detailIdiom.source }}</span>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="detailIdiom = null">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { getGuessQuestion, verifyGuessAnswer, getGuessHint, saveGuessResult } from '../api'

const router = useRouter()

const loading = ref(true)
const submitting = ref(false)
const questionData = ref(null)
const charList = ref([])
const answerSlots = ref([])
const answerLength = ref(4)
const showResult = ref(false)
const isCorrect = ref(false)
const alternativeMatch = ref(null)
const score = ref(0)
const currentLevel = ref(1)
const totalRounds = ref(10)
const hintsLeft = ref(3)
const hintText = ref('')
const detailIdiom = ref(null)
const difficulty = ref('normal')
const gameOver = ref(false)
const correctCount = ref(0)
const currentStreak = ref(0)
const maxStreak = ref(0)
const wrongIdioms = ref([])
const startTime = ref(null)
const gameDuration = ref(0)
let timer = null

const difficultyLabel = computed(() => {
  const map = { easy: '简单', normal: '普通', hard: '困难' }
  return map[difficulty.value] || '普通'
})

const selectedCount = computed(() => {
  return answerSlots.value.filter(s => s.char).length
})

const nextSlotIndex = computed(() => {
  for (let i = 0; i < answerSlots.value.length; i++) {
    if (!answerSlots.value[i].char) return i
  }
  return -1
})

const charPool = computed(() => {
  return charList.value.map(c => c.char)
})

function initSlots(length) {
  answerSlots.value = Array.from({ length }, (_, i) => ({
    index: i,
    char: '',
    charId: null
  }))
}

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}分${secs}秒`
}

async function loadQuestion() {
  loading.value = true
  showResult.value = false
  isCorrect.value = false
  alternativeMatch.value = null
  hintText.value = ''
  
  try {
    const res = await getGuessQuestion(difficulty.value)
    if (res.success) {
      questionData.value = res.data
      charList.value = res.data.charList
      answerLength.value = res.data.answerLength
      initSlots(res.data.answerLength)
    }
  } catch (e) {
    console.error('加载题目失败:', e)
  } finally {
    loading.value = false
  }
}

function selectChar(item) {
  if (item.selected || showResult.value) return
  if (selectedCount.value >= answerLength.value) return

  const slotIndex = nextSlotIndex.value
  if (slotIndex === -1) return

  item.selected = true
  answerSlots.value[slotIndex].char = item.char
  answerSlots.value[slotIndex].charId = item.id
}

function removeChar(slotIndex) {
  if (showResult.value) return
  const slot = answerSlots.value[slotIndex]
  if (!slot.char) return

  const charItem = charList.value.find(c => c.id === slot.charId)
  if (charItem) {
    charItem.selected = false
  }

  slot.char = ''
  slot.charId = null

  for (let i = slotIndex + 1; i < answerSlots.value.length; i++) {
    if (answerSlots.value[i].char) {
      answerSlots.value[i - 1].char = answerSlots.value[i].char
      answerSlots.value[i - 1].charId = answerSlots.value[i].charId
      answerSlots.value[i].char = ''
      answerSlots.value[i].charId = null
    }
  }
}

function clearAnswer() {
  if (showResult.value) return
  answerSlots.value.forEach(slot => {
    slot.char = ''
    slot.charId = null
  })
  charList.value.forEach(item => {
    item.selected = false
  })
}

async function submitAnswer() {
  if (submitting.value || showResult.value) return
  if (selectedCount.value < answerLength.value) return

  const userAnswer = answerSlots.value.map(s => s.char).join('')
  
  submitting.value = true
  try {
    const res = await verifyGuessAnswer(questionData.value.idiomId, userAnswer, charPool.value)
    if (res.success) {
      isCorrect.value = res.data.correct
      alternativeMatch.value = res.data.alternativeMatch
      showResult.value = true
      
      if (res.data.correct) {
        const basePoints = difficulty.value === 'easy' ? 10 : difficulty.value === 'hard' ? 30 : 20
        const streakBonus = Math.min(currentStreak.value * 2, 20)
        const points = basePoints + streakBonus
        score.value += points
        correctCount.value++
        currentStreak.value++
        if (currentStreak.value > maxStreak.value) {
          maxStreak.value = currentStreak.value
        }
      } else {
        currentStreak.value = 0
        wrongIdioms.value.push({
          idiom: questionData.value.idiom,
          userAnswer,
          expectedChar: questionData.value.idiom[0]
        })
      }
    }
  } catch (e) {
    console.error('提交答案失败:', e)
  } finally {
    submitting.value = false
  }
}

async function useHint() {
  if (hintsLeft.value <= 0 || showResult.value) return

  try {
    const hintType = hintsLeft.value > 1 ? 'first' : 'pinyin'
    const res = await getGuessHint(questionData.value.idiomId, hintType)
    if (res.success) {
      hintsLeft.value--
      hintText.value = res.data.hint
    }
  } catch (e) {
    console.error('获取提示失败:', e)
  }
}

async function endGame() {
  gameDuration.value = Math.floor((Date.now() - startTime.value) / 1000)
  gameOver.value = true
  
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  
  try {
    await saveGuessResult(
      score.value,
      correctCount.value,
      totalRounds.value,
      difficulty.value,
      gameDuration.value,
      wrongIdioms.value,
      maxStreak.value
    )
  } catch (e) {
    console.error('保存游戏结果失败:', e)
  }
}

function nextQuestion() {
  if (currentLevel.value >= totalRounds.value) {
    endGame()
    return
  }
  currentLevel.value++
  loadQuestion()
}

function changeDifficulty() {
  const levels = ['easy', 'normal', 'hard']
  const currentIndex = levels.indexOf(difficulty.value)
  difficulty.value = levels[(currentIndex + 1) % levels.length]
  restartGame()
}

function restartGame() {
  score.value = 0
  currentLevel.value = 1
  correctCount.value = 0
  currentStreak.value = 0
  maxStreak.value = 0
  hintsLeft.value = 3
  wrongIdioms.value = []
  gameOver.value = false
  startTime.value = Date.now()
  startTimer()
  loadQuestion()
}

function startTimer() {
  if (timer) clearInterval(timer)
  timer = setInterval(() => {
    if (!gameOver.value) {
      gameDuration.value = Math.floor((Date.now() - startTime.value) / 1000)
    }
  }, 1000)
}

function goHome() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  router.push('/')
}

function showIdiomDetail() {
  if (showResult.value && questionData.value) {
    detailIdiom.value = {
      idiom: questionData.value.idiom,
      pinyin: questionData.value.pinyin,
      explanation: questionData.value.explanation,
      source: questionData.value.source
    }
  }
}

onMounted(() => {
  startTime.value = Date.now()
  startTimer()
  loadQuestion()
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
})
</script>

<style scoped>
.guess-page {
  max-width: 600px;
  margin: 0 auto;
}

.game-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  background: var(--bg-secondary);
  border-radius: 16px;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.game-title {
  font-size: 1.3rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea, var(--accent-color));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.score-badge,
.level-badge,
.streak-badge {
  padding: 0.3rem 0.8rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
}

.score-badge {
  background: linear-gradient(135deg, rgba(255, 193, 7, 0.15), rgba(255, 152, 0, 0.15));
  color: #f59e0b;
}

.level-badge {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(118, 75, 162, 0.15));
  color: #667eea;
}

.streak-badge {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.15), rgba(244, 92, 67, 0.15));
  color: #eb3349;
  animation: pulse 1s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.header-right {
  display: flex;
  gap: 0.5rem;
}

.btn-icon {
  padding: 0.4rem 0.8rem;
  border: none;
  background: var(--bg-tertiary);
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s;
}

.btn-icon:hover {
  background: var(--border-color);
  transform: translateY(-1px);
}

.loading-wrap {
  text-align: center;
  padding: 4rem 2rem;
  color: var(--text-muted);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border-color);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.game-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.question-card {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.5rem;
  position: relative;
  cursor: pointer;
  transition: all 0.3s;
}

.question-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px var(--shadow-md);
}

.question-label {
  font-size: 0.85rem;
  color: #667eea;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.question-text {
  font-size: 1.1rem;
  color: var(--text-primary);
  line-height: 1.8;
}

.hint-text {
  margin-top: 1rem;
  padding: 0.75rem 1rem;
  background: linear-gradient(135deg, rgba(255, 193, 7, 0.1), rgba(255, 152, 0, 0.1));
  border-radius: 10px;
  color: #d97706;
  font-size: 0.95rem;
  animation: fadeIn 0.3s ease-out;
}

.hint-icon {
  margin-right: 0.3rem;
}

.source-text {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px dashed var(--border-color);
  color: var(--text-muted);
  font-size: 0.9rem;
}

.source-icon {
  margin-right: 0.3rem;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-5px); }
  to { opacity: 1; transform: translateY(0); }
}

.answer-area {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.5rem;
  text-align: center;
}

.answer-slots {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}

.answer-slot {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-tertiary);
  border-radius: 12px;
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.answer-slot.empty {
  border-color: #667eea;
  animation: pulse-border 1.5s ease-in-out infinite;
}

@keyframes pulse-border {
  0%, 100% { border-color: #667eea; }
  50% { border-color: rgba(102, 126, 234, 0.3); }
}

.answer-slot.filled {
  background: linear-gradient(135deg, #667eea, var(--accent-color));
  color: white;
  transform: scale(1.05);
}

.answer-slot.correct {
  background: linear-gradient(135deg, #10b981, #059669);
  animation: bounce 0.5s ease-out;
}

.answer-slot.wrong {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  animation: shake 0.5s ease-out;
}

.slot-placeholder {
  color: var(--text-muted);
  font-size: 1rem;
}

@keyframes bounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

.result-reveal {
  padding-top: 0.5rem;
  animation: fadeIn 0.5s ease-out;
}

.correct-text {
  font-size: 1.3rem;
  font-weight: 700;
  color: #10b981;
}

.wrong-text {
  font-size: 1.3rem;
  font-weight: 700;
  color: #ef4444;
}

.correct-answer {
  margin-top: 0.75rem;
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.1em;
}

.correct-pinyin {
  margin-top: 0.25rem;
  font-size: 0.9rem;
  color: var(--text-muted);
}

.alternative-answer {
  margin-top: 1rem;
  padding: 1rem;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1));
  border-radius: 10px;
  border-left: 4px solid #10b981;
  text-align: left;
}

.alternative-title {
  font-size: 0.9rem;
  color: #10b981;
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.alternative-idiom {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.05em;
}

.alternative-pinyin {
  font-size: 0.85rem;
  color: var(--text-muted);
  margin-top: 0.1rem;
}

.alternative-explanation {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin-top: 0.3rem;
  line-height: 1.6;
}

.char-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.5rem;
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.25rem;
}

.char-btn {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-tertiary);
  border: 2px solid var(--border-color);
  border-radius: 10px;
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.25s;
}

.char-btn:hover:not(:disabled):not(.selected) {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1));
  border-color: #667eea;
  transform: translateY(-2px);
}

.char-btn.selected {
  background: var(--border-color);
  color: var(--text-muted);
  border-color: var(--border-hover);
  cursor: not-allowed;
}

.char-btn.disabled {
  cursor: default;
}

.action-row {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
  flex-wrap: wrap;
}

.btn {
  padding: 0.7rem 1.5rem;
  border: none;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-hint {
  background: linear-gradient(135deg, #f093fb, #f5576c);
  color: white;
}

.btn-hint:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4);
}

.btn-clear {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.btn-clear:hover:not(:disabled) {
  background: var(--border-color);
}

.btn-submit {
  background: linear-gradient(135deg, #667eea, var(--accent-color));
  color: white;
}

.btn-submit:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.next-row {
  text-align: center;
}

.btn-lg {
  padding: 0.9rem 2.5rem;
  font-size: 1.05rem;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea, var(--accent-color));
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.3s ease-out;
}

.modal {
  background: var(--bg-secondary);
  border-radius: 20px;
  padding: 2rem;
  max-width: 420px;
  width: 90%;
  animation: scaleIn 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.modal h2 {
  font-size: 1.8rem;
  color: var(--text-primary);
  margin-bottom: 1rem;
  text-align: center;
  letter-spacing: 0.1em;
}

.detail-row {
  margin-bottom: 0.8rem;
  line-height: 1.7;
  color: var(--text-primary);
}

.detail-label {
  font-weight: 600;
  color: var(--accent-color);
}

.modal-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-top: 1.5rem;
}

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}

.game-over-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem 0;
}

.game-over-card {
  background: var(--bg-secondary);
  border-radius: 24px;
  padding: 2.5rem 2rem;
  text-align: center;
  width: 100%;
  max-width: 450px;
  box-shadow: 0 20px 60px var(--shadow-lg);
  animation: scaleIn 0.5s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.game-over-icon {
  font-size: 5rem;
  margin-bottom: 1rem;
  animation: bounce 1s ease-out;
}

.game-over-title {
  font-size: 2rem;
  color: var(--text-primary);
  margin-bottom: 1.5rem;
  background: linear-gradient(135deg, #667eea, var(--accent-color));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.game-over-stats {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.05), rgba(118, 75, 162, 0.05));
  border-radius: 16px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0;
  border-bottom: 1px dashed rgba(102, 126, 234, 0.2);
}

.stat-row:last-child {
  border-bottom: none;
}

.stat-label {
  color: var(--text-secondary);
  font-size: 0.95rem;
}

.stat-value {
  font-size: 1.1rem;
  font-weight: 700;
  color: var(--text-primary);
}

.stat-value.score {
  font-size: 1.5rem;
  background: linear-gradient(135deg, #f59e0b, #d97706);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.game-over-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

@media (max-width: 480px) {
  .char-grid {
    grid-template-columns: repeat(6, 1fr);
  }
  
  .answer-slot {
    width: 48px;
    height: 48px;
    font-size: 1.25rem;
  }
  
  .game-header {
    padding: 0.75rem 1rem;
  }
  
  .game-title {
    font-size: 1.1rem;
  }
}

:global(.dark) .score-badge {
  background: linear-gradient(135deg, rgba(255, 193, 7, 0.25), rgba(255, 152, 0, 0.25));
}

:global(.dark) .level-badge {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.25), rgba(118, 75, 162, 0.25));
}

:global(.dark) .streak-badge {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.25), rgba(244, 92, 67, 0.25));
}

:global(.dark) .hint-text {
  background: linear-gradient(135deg, rgba(255, 193, 7, 0.2), rgba(255, 152, 0, 0.2));
}

:global(.dark) .alternative-answer {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.2));
}

:global(.dark) .char-btn:hover:not(:disabled):not(.selected) {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.2), rgba(118, 75, 162, 0.2));
}

:global(.dark) .game-over-stats {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1));
}
</style>
