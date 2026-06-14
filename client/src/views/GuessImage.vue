<template>
  <div class="guess-image-page">
    <div class="game-header">
      <div class="header-left">
        <span class="game-title">🖼️ 看图猜成语</span>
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
      <div class="emoji-card">
        <div class="emoji-title">猜一猜，这是什么成语？</div>
        <div class="emoji-display">
          <span 
            v-for="(emoji, index) in questionData?.imageEmojis || []" 
            :key="index"
            class="emoji-item"
            :style="{ animationDelay: index * 0.15 + 's' }"
          >
            {{ emoji }}
          </span>
        </div>
        <div v-if="hintText && !showResult" class="hint-text">
          <span class="hint-icon">💡</span>
          {{ hintText }}
        </div>
        <div v-if="showResult" class="emoji-desc">
          <span class="desc-icon">💡</span>
          {{ questionData?.imageDesc }}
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
              'empty': !slot.char && index === nextSlotIndex,
              'auto-submitting': autoSubmitting && index === answerLength - 1
            }"
            @click="removeChar(index)"
          >
            <span v-if="slot.char" class="slot-char">{{ slot.char }}</span>
            <span v-else class="slot-placeholder">{{ index + 1 }}</span>
          </div>
        </div>
        
        <div v-if="autoSubmitting" class="auto-submit-text">
          ⚡ 自动提交中...
        </div>
        
        <div v-if="showResult" class="result-reveal">
          <span :class="isCorrect ? 'correct-text' : 'wrong-text'">
            {{ isCorrect ? '🎉 回答正确！' : '😅 回答错误' }}
          </span>
          <p class="correct-answer">{{ questionData?.idiom }}</p>
          <p class="correct-pinyin">{{ questionData?.pinyin }}</p>
          <p class="correct-explanation">{{ questionData?.explanation }}</p>
        </div>
      </div>

      <div class="char-grid">
        <button
          v-for="item in charList"
          :key="item.id"
          class="char-btn"
          :class="{ 'selected': item.selected, 'disabled': showResult || autoSubmitting }"
          @click="selectChar(item)"
          :disabled="showResult || autoSubmitting"
        >
          {{ item.char }}
        </button>
      </div>

      <div class="action-row">
        <button class="btn btn-hint" @click="useHint" :disabled="hintsLeft <= 0 || showResult || autoSubmitting">
          💡 提示 ({{ hintsLeft }})
        </button>
        <button class="btn btn-clear" @click="clearAnswer" :disabled="showResult || autoSubmitting || selectedCount === 0">
          🔄 清空
        </button>
        <button 
          v-if="showResult"
          class="btn btn-primary"
          @click="nextQuestion"
        >
          {{ currentLevel >= totalRounds ? '查看结果 →' : '下一题 →' }}
        </button>
        <button 
          v-else
          class="btn btn-submit" 
          @click="submitAnswer" 
          :disabled="selectedCount < answerLength || autoSubmitting"
        >
          {{ autoSubmitting ? '验证中...' : '✓ 提交' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getGuessImageQuestion, verifyGuessImageAnswer, saveGuessImageResult, getGuessImageHint } from '../api'

const router = useRouter()

const loading = ref(true)
const autoSubmitting = ref(false)
const questionData = ref(null)
const charList = ref([])
const answerSlots = ref([])
const answerLength = ref(4)
const showResult = ref(false)
const isCorrect = ref(false)
const hintsLeft = ref(3)
const hintText = ref('')
const score = ref(0)
const currentLevel = ref(1)
const totalRounds = ref(10)
const currentStreak = ref(0)
const maxStreak = ref(0)
const wrongIdioms = ref([])
const difficulty = ref('normal')
const gameOver = ref(false)
const correctCount = ref(0)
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

async function loadQuestion(reset = false) {
  loading.value = true
  showResult.value = false
  isCorrect.value = false
  autoSubmitting.value = false
  hintText.value = ''
  
  try {
    const res = await getGuessImageQuestion(difficulty.value, reset)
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

async function useHint() {
  if (hintsLeft.value <= 0 || showResult.value || autoSubmitting.value) return

  try {
    const hintType = hintsLeft.value > 2 ? 'first' : hintsLeft.value > 1 ? 'pinyin' : 'desc'
    const res = await getGuessImageHint(questionData.value.idiomId, hintType)
    if (res.success) {
      hintsLeft.value--
      hintText.value = res.data.hint
    }
  } catch (e) {
    console.error('获取提示失败:', e)
  }
}

function selectChar(item) {
  if (item.selected || showResult.value || autoSubmitting.value) return
  if (selectedCount.value >= answerLength.value) return

  const slotIndex = nextSlotIndex.value
  if (slotIndex === -1) return

  item.selected = true
  answerSlots.value[slotIndex].char = item.char
  answerSlots.value[slotIndex].charId = item.id

  if (selectedCount.value === answerLength.value) {
    autoSubmit()
  }
}

async function autoSubmit() {
  autoSubmitting.value = true
  
  await new Promise(resolve => setTimeout(resolve, 500))
  
  const userAnswer = answerSlots.value.map(s => s.char).join('')
  
  try {
    const res = await verifyGuessImageAnswer(questionData.value.idiomId, userAnswer)
    if (res.success) {
      isCorrect.value = res.data.correct
      showResult.value = true
      
      if (res.data.correct) {
        const basePoints = difficulty.value === 'easy' ? 10 : difficulty.value === 'hard' ? 30 : 20
        const streakBonus = Math.min(currentStreak.value * 2, 20)
        const autoBonus = 5
        const points = basePoints + streakBonus + autoBonus
        score.value += points
        correctCount.value++
        currentStreak.value++
        if (currentStreak.value > maxStreak.value) {
          maxStreak.value = currentStreak.value
        }
        
        setTimeout(() => {
          nextQuestion()
        }, 2500)
      } else {
        currentStreak.value = 0
        wrongIdioms.value.push({
          idiom: questionData.value.idiom,
          userAnswer
        })
        autoSubmitting.value = false
      }
    }
  } catch (e) {
    console.error('提交答案失败:', e)
    autoSubmitting.value = false
  }
}

function removeChar(slotIndex) {
  if (showResult.value || autoSubmitting.value) return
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
  if (showResult.value || autoSubmitting.value) return
  answerSlots.value.forEach(slot => {
    slot.char = ''
    slot.charId = null
  })
  charList.value.forEach(item => {
    item.selected = false
  })
}

async function submitAnswer() {
  if (showResult.value || autoSubmitting.value) return
  if (selectedCount.value < answerLength.value) return

  autoSubmitting.value = true
  const userAnswer = answerSlots.value.map(s => s.char).join('')
  
  try {
    const res = await verifyGuessImageAnswer(questionData.value.idiomId, userAnswer)
    if (res.success) {
      isCorrect.value = res.data.correct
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
          userAnswer
        })
      }
    }
  } catch (e) {
    console.error('提交答案失败:', e)
  } finally {
    autoSubmitting.value = false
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
    await saveGuessImageResult(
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
  loadQuestion(false)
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
  hintText.value = ''
  wrongIdioms.value = []
  gameOver.value = false
  startTime.value = Date.now()
  startTimer()
  loadQuestion(true)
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

onMounted(() => {
  startTime.value = Date.now()
  startTimer()
  loadQuestion(true)
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
})
</script>

<style scoped>
.guess-image-page {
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
  background: linear-gradient(135deg, #f093fb, #f5576c);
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
  background: linear-gradient(135deg, rgba(240, 147, 251, 0.15), rgba(245, 87, 108, 0.15));
  color: #f093fb;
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
  border-top-color: #f093fb;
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

.emoji-card {
  background: linear-gradient(135deg, #667eea 0%, var(--accent-color) 100%);
  border-radius: 20px;
  padding: 2rem 1.5rem;
  text-align: center;
  position: relative;
  overflow: hidden;
}

.emoji-card::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
  animation: float 6s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translate(0, 0); }
  50% { transform: translate(10px, -10px); }
}

.emoji-title {
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.9);
  margin-bottom: 1.5rem;
  font-weight: 500;
  position: relative;
  z-index: 1;
}

.emoji-display {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  position: relative;
  z-index: 1;
  min-height: 80px;
}

.emoji-item {
  font-size: 3rem;
  line-height: 1;
  animation: emojiBounce 0.6s ease-out both;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.2));
}

@keyframes emojiBounce {
  0% {
    opacity: 0;
    transform: translateY(30px) scale(0.5);
  }
  60% {
    transform: translateY(-10px) scale(1.1);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.emoji-desc {
  margin-top: 1.5rem;
  padding: 0.75rem 1rem;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 10px;
  color: white;
  font-size: 0.95rem;
  animation: fadeIn 0.5s ease-out;
  position: relative;
  z-index: 1;
}

.desc-icon {
  margin-right: 0.3rem;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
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

.answer-slot.auto-submitting {
  animation: autoSubmitPulse 0.5s ease-in-out infinite;
}

@keyframes autoSubmitPulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(240, 147, 251, 0.7); }
  50% { box-shadow: 0 0 0 10px rgba(240, 147, 251, 0); }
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

.auto-submit-text {
  margin-top: 0.5rem;
  font-size: 0.9rem;
  color: #f093fb;
  font-weight: 600;
  animation: flash 0.8s ease-in-out infinite;
}

@keyframes flash {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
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
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 0.15em;
  background: linear-gradient(135deg, #667eea, var(--accent-color));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.correct-pinyin {
  margin-top: 0.25rem;
  font-size: 0.9rem;
  color: var(--text-muted);
}

.correct-explanation {
  margin-top: 0.5rem;
  font-size: 0.9rem;
  color: var(--text-secondary);
  line-height: 1.6;
  padding: 0.75rem;
  background: var(--bg-tertiary);
  border-radius: 8px;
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
  background: linear-gradient(135deg, rgba(240, 147, 251, 0.1), rgba(245, 87, 108, 0.1));
  border-color: #f093fb;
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

.hint-text {
  margin-top: 1rem;
  padding: 0.75rem 1rem;
  background: rgba(255, 255, 255, 0.25);
  border-radius: 10px;
  color: white;
  font-size: 0.95rem;
  animation: fadeIn 0.3s ease-out;
  position: relative;
  z-index: 1;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.hint-icon {
  margin-right: 0.3rem;
}

.btn-submit {
  background: linear-gradient(135deg, #f093fb, #f5576c);
  color: white;
}

.btn-submit:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4);
}

.btn-primary {
  background: linear-gradient(135deg, #f093fb, #f5576c);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4);
}

.btn-lg {
  padding: 0.9rem 2.5rem;
  font-size: 1.05rem;
}

.btn-secondary {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--border-color);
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
  background: linear-gradient(135deg, #f093fb, #f5576c);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.game-over-stats {
  background: linear-gradient(135deg, rgba(240, 147, 251, 0.05), rgba(245, 87, 108, 0.05));
  border-radius: 16px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
}

.stat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0;
  border-bottom: 1px dashed rgba(240, 147, 251, 0.2);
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

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}

.dark .score-badge {
  background: linear-gradient(135deg, rgba(255, 193, 7, 0.25), rgba(255, 152, 0, 0.25));
}

.dark .level-badge {
  background: linear-gradient(135deg, rgba(240, 147, 251, 0.25), rgba(245, 87, 108, 0.25));
}

.dark .streak-badge {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.25), rgba(244, 92, 67, 0.25));
}

.dark .char-btn:hover:not(:disabled):not(.selected) {
  background: linear-gradient(135deg, rgba(240, 147, 251, 0.2), rgba(245, 87, 108, 0.2));
}

.dark .game-over-stats {
  background: linear-gradient(135deg, rgba(240, 147, 251, 0.1), rgba(245, 87, 108, 0.1));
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
  
  .emoji-item {
    font-size: 2.5rem;
  }
  
  .game-header {
    padding: 0.75rem 1rem;
  }
  
  .game-title {
    font-size: 1.1rem;
  }
}
</style>
