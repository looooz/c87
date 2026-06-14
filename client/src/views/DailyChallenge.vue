<template>
  <div class="daily-challenge">
    <div class="challenge-header">
      <div class="header-left">
        <h2>📅 每日挑战</h2>
        <p class="date-text">{{ todayDate }}</p>
      </div>
      <div class="header-stats">
        <div class="streak-badge">
          <span class="streak-icon">🔥</span>
          <span class="streak-num">{{ streak.current_streak }}</span>
          <span class="streak-label">天连胜</span>
        </div>
        <div class="streak-badge max">
          <span class="streak-icon">🏆</span>
          <span class="streak-num">{{ streak.max_streak }}</span>
          <span class="streak-label">最高</span>
        </div>
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn" :class="{ active: activeTab === 'challenge' }" @click="activeTab = 'challenge'">
        🎯 今日挑战
      </button>
      <button class="tab-btn" :class="{ active: activeTab === 'leaderboard' }" @click="activeTab = 'leaderboard'; loadLeaderboard()">
        🏅 排行榜
      </button>
      <button class="tab-btn" :class="{ active: activeTab === 'badges' }" @click="activeTab = 'badges'; loadBadges()">
        🎖️ 勋章
      </button>
    </div>

    <div v-if="activeTab === 'challenge'" class="challenge-content">
      <div v-if="!gameStarted && !todayCompleted" class="intro-panel">
        <div class="intro-icon">🌟</div>
        <h3>今日挑战</h3>
        <p class="intro-desc">每天 5 道成语题，每题限时 60 秒</p>
        <p class="intro-desc">连续 7 天完成挑战可获得「七日连胜」勋章！</p>
        <div class="question-preview">
          <div v-for="(q, i) in questionPreviews" :key="i" class="preview-item">
            <span class="preview-num">{{ i + 1 }}</span>
            <span class="preview-hint">{{ q.hint }}</span>
            <span class="preview-pinyin">{{ q.pinyin }}</span>
          </div>
        </div>
        <button class="btn btn-primary start-btn" @click="startChallenge">
          开始挑战 🚀
        </button>
      </div>

      <div v-if="todayCompleted && !gameStarted" class="completed-panel">
        <div class="completed-icon">✅</div>
        <h3>今日挑战已完成</h3>
        <div class="completed-stats">
          <div class="stat-item">
            <span class="stat-value">{{ todayRecord.score }}</span>
            <span class="stat-label">得分</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ todayRecord.correct_count }}/{{ todayRecord.total_questions }}</span>
            <span class="stat-label">正确</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ formatDuration(todayRecord.duration) }}</span>
            <span class="stat-label">用时</span>
          </div>
        </div>
        <button class="btn btn-secondary" @click="startChallenge">
          再挑战一次
        </button>
      </div>

      <div v-if="gameStarted && !gameOver" class="game-area">
        <div class="game-progress">
          <div class="progress-info">
            <span>第 {{ currentIndex + 1 }} / {{ totalQuestions }} 题</span>
            <span>得分：{{ score }}</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: ((currentIndex + 1) / totalQuestions * 100) + '%' }"></div>
          </div>
        </div>

        <div class="timer-bar" :class="{ danger: timeLeft < 10 }">
          <div class="timer-fill" :style="{ width: (timeLeft / 60 * 100) + '%' }"></div>
          <span class="timer-text">{{ timeLeft }}s</span>
        </div>

        <div class="question-card">
          <div class="question-hint">{{ currentQuestion.hint }}</div>
          <div class="question-pinyin">{{ currentQuestion.pinyin }}</div>
          <div class="question-explain" v-if="showAnswer">释义：{{ currentQuestion.explanation }}</div>
        </div>

        <div v-if="!showAnswer" class="answer-input">
          <input
            v-model="userAnswer"
            class="game-input"
            placeholder="输入完整成语..."
            @keyup.enter="submitAnswer"
            :disabled="submitting"
            maxlength="10"
            autofocus
          />
          <button class="btn btn-primary submit-btn" @click="submitAnswer" :disabled="submitting || !userAnswer.trim()">
            {{ submitting ? '提交中...' : '提交答案' }}
          </button>
        </div>

        <div v-if="showAnswer" class="answer-result" :class="{ correct: isCorrect, wrong: !isCorrect }">
          <div class="result-icon">{{ isCorrect ? '✅' : '❌' }}</div>
          <div class="result-text">{{ isCorrect ? '回答正确！' : '回答错误' }}</div>
          <div class="correct-answer">正确答案：{{ currentAnswer }}</div>
          <button class="btn btn-primary next-btn" @click="nextQuestion">
            {{ currentIndex < totalQuestions - 1 ? '下一题 →' : '查看结果' }}
          </button>
        </div>
      </div>

      <div v-if="gameOver" class="result-panel">
        <div class="result-icon-big">{{ resultEmoji }}</div>
        <h2>{{ resultTitle }}</h2>
        <div class="result-stats-grid">
          <div class="result-stat">
            <span class="result-value">{{ score }}</span>
            <span class="result-label">总得分</span>
          </div>
          <div class="result-stat">
            <span class="result-value">{{ correctCount }}/{{ totalQuestions }}</span>
            <span class="result-label">正确题数</span>
          </div>
          <div class="result-stat">
            <span class="result-value">{{ formatDuration(totalDuration) }}</span>
            <span class="result-label">总用时</span>
          </div>
        </div>

        <div v-if="newBadges && newBadges.length > 0" class="new-badges">
          <h4>🎉 恭喜获得新勋章！</h4>
          <div class="badge-list">
            <div v-for="badgeKey in newBadges" :key="badgeKey" class="badge-item new">
              <span class="badge-icon">{{ getBadgeIcon(badgeKey) }}</span>
              <span class="badge-name">{{ getBadgeName(badgeKey) }}</span>
            </div>
          </div>
        </div>

        <div class="answer-review">
          <h4>📝 答题回顾</h4>
          <div class="review-list">
            <div v-for="(ans, i) in answers" :key="i" class="review-item" :class="{ correct: ans.correct, wrong: !ans.correct }">
              <span class="review-num">{{ i + 1 }}</span>
              <span class="review-answer">{{ ans.answer }}</span>
              <span class="review-icon">{{ ans.correct ? '✓' : '✗' }}</span>
            </div>
          </div>
        </div>

        <div class="result-actions">
          <button class="btn btn-primary" @click="shareResult">
            📤 分享战绩
          </button>
          <button class="btn btn-secondary" @click="restartChallenge">
            再来一次
          </button>
        </div>
      </div>
    </div>

    <div v-if="activeTab === 'leaderboard'" class="leaderboard-panel">
      <h3>🏆 今日排行榜</h3>
      <p class="leaderboard-sub">同分按用时排序</p>
      <div v-if="leaderboard.length > 0" class="leaderboard-list">
        <div v-for="(record, i) in leaderboard" :key="i" class="leaderboard-item" :class="{ top3: i < 3 }">
          <span class="rank">{{ i + 1 }}</span>
          <span class="player-name">玩家{{ i + 1 }}</span>
          <span class="player-score">{{ record.score }}分</span>
          <span class="player-time">{{ formatDuration(record.duration) }}</span>
        </div>
      </div>
      <div v-else class="empty-state">
        <p>暂无排行数据，快来成为第一名吧！</p>
      </div>
    </div>

    <div v-if="activeTab === 'badges'" class="badges-panel">
      <h3>🎖️ 我的勋章</h3>
      <div class="badges-grid">
        <div v-for="badge in badges" :key="badge.id" class="badge-card" :class="{ unlocked: badge.unlocked }">
          <div class="badge-icon">{{ badge.icon }}</div>
          <div class="badge-name">{{ badge.badge_name }}</div>
          <div class="badge-desc">{{ badge.badge_desc }}</div>
          <div v-if="badge.unlocked" class="badge-status">已解锁 ✨</div>
          <div v-else class="badge-status locked">未解锁 🔒</div>
        </div>
      </div>
    </div>

    <div v-if="showShareModal" class="modal-overlay" @click.self="showShareModal = false">
      <div class="modal share-modal">
        <h3>分享战绩</h3>
        <div class="share-card" ref="shareCard">
          <div class="share-header">
            <span class="share-title">📅 每日挑战</span>
            <span class="share-date">{{ todayDate }}</span>
          </div>
          <div class="share-score">
            <span class="score-num">{{ score }}</span>
            <span class="score-label">分</span>
          </div>
          <div class="share-details">
            <div class="share-detail">
              <span>正确率</span>
              <span>{{ correctCount }}/{{ totalQuestions }}</span>
            </div>
            <div class="share-detail">
              <span>用时</span>
              <span>{{ formatDuration(totalDuration) }}</span>
            </div>
            <div class="share-detail">
              <span>连胜</span>
              <span>{{ streak.current_streak }}天</span>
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
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import {
  getDailyChallengeInfo,
  getDailyChallengeQuestion,
  verifyDailyChallengeAnswer,
  submitDailyChallenge,
  getDailyChallengeLeaderboard,
  getBadges
} from '../api'

const todayDate = computed(() => {
  const d = new Date()
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
})

const activeTab = ref('challenge')
const gameStarted = ref(false)
const gameOver = ref(false)
const todayCompleted = ref(false)
const todayRecord = ref(null)
const questionPreviews = ref([])
const streak = ref({ current_streak: 0, max_streak: 0 })
const badges = ref([])
const leaderboard = ref([])

const currentIndex = ref(0)
const totalQuestions = 5
const currentQuestion = ref({ hint: '', pinyin: '', explanation: '' })
const currentAnswer = ref('')
const userAnswer = ref('')
const timeLeft = ref(60)
const score = ref(0)
const correctCount = ref(0)
const submitting = ref(false)
const showAnswer = ref(false)
const isCorrect = ref(false)
const answers = ref([])
const timerInterval = ref(null)
const questionStartTime = ref(0)
const totalDuration = ref(0)
const newBadges = ref([])
const showShareModal = ref(false)
const shareCard = ref(null)

const resultEmoji = computed(() => {
  const ratio = correctCount.value / totalQuestions
  if (ratio === 1) return '🏆'
  if (ratio >= 0.8) return '🎉'
  if (ratio >= 0.6) return '👍'
  return '💪'
})

const resultTitle = computed(() => {
  const ratio = correctCount.value / totalQuestions
  if (ratio === 1) return '完美通关！'
  if (ratio >= 0.8) return '表现优秀！'
  if (ratio >= 0.6) return '继续加油！'
  return '再接再厉！'
})

function formatDuration(ms) {
  if (!ms) return '0秒'
  const totalSec = Math.floor(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return m > 0 ? `${m}分${s}秒` : `${s}秒`
}

function getBadgeIcon(key) {
  const map = {
    'streak_7': '🏆',
    'streak_30': '🌟',
    'perfect_daily': '💯',
    'fill_blank_master': '✏️'
  }
  return map[key] || '🎖️'
}

function getBadgeName(key) {
  const map = {
    'streak_7': '七日连胜',
    'streak_30': '月度达人',
    'perfect_daily': '完美挑战',
    'fill_blank_master': '填空大师'
  }
  return map[key] || '未知勋章'
}

async function loadInfo() {
  try {
    const res = await getDailyChallengeInfo()
    if (res.success) {
      const data = res.data
      questionPreviews.value = data.questions
      streak.value = data.streak
      badges.value = data.badges
      todayCompleted.value = data.todayCompleted
      todayRecord.value = data.todayRecord
    }
  } catch (e) {
    console.error('加载挑战信息失败:', e)
  }
}

async function loadLeaderboard() {
  try {
    const res = await getDailyChallengeLeaderboard()
    if (res.success) {
      leaderboard.value = res.data.records
    }
  } catch (e) {
    console.error('加载排行榜失败:', e)
  }
}

async function loadBadges() {
  try {
    const res = await getBadges()
    if (res.success) {
      badges.value = res.data
    }
  } catch (e) {
    console.error('加载勋章失败:', e)
  }
}

async function startChallenge() {
  gameStarted.value = true
  gameOver.value = false
  currentIndex.value = 0
  score.value = 0
  correctCount.value = 0
  answers.value = []
  totalDuration.value = 0
  newBadges.value = []
  await loadQuestion(0)
}

async function loadQuestion(index) {
  try {
    showAnswer.value = false
    userAnswer.value = ''
    submitting.value = false
    const res = await getDailyChallengeQuestion(index)
    if (res.success) {
      currentQuestion.value = res.data
      timeLeft.value = 60
      questionStartTime.value = Date.now()
      startTimer()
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

function handleTimeout() {
  if (showAnswer.value) return
  answers.value.push({
    question: currentQuestion.value.hint,
    userAnswer: '',
    answer: currentAnswer.value,
    correct: false
  })
  showAnswer.value = true
  isCorrect.value = false
  currentAnswer.value = ''
  loadAnswerDetail()
}

async function loadAnswerDetail() {
  try {
    const res = await verifyDailyChallengeAnswer(currentIndex.value, '__dummy__')
    if (res.success) {
      currentAnswer.value = res.data.answer
      currentQuestion.value.explanation = res.data.explanation
    }
  } catch (e) {
    console.error('获取答案失败:', e)
  }
}

async function submitAnswer() {
  if (submitting.value || !userAnswer.value.trim()) return
  submitting.value = true
  clearInterval(timerInterval.value)

  const qDuration = Date.now() - questionStartTime.value
  totalDuration.value += qDuration

  try {
    const res = await verifyDailyChallengeAnswer(currentIndex.value, userAnswer.value)
    if (res.success) {
      const data = res.data
      isCorrect.value = data.correct
      currentAnswer.value = data.answer
      currentQuestion.value.explanation = data.explanation

      if (data.correct) {
        const timeBonus = Math.max(0, timeLeft.value)
        const baseScore = 100
        score.value += baseScore + timeBonus
        correctCount.value++
      }

      answers.value.push({
        question: currentQuestion.value.hint,
        userAnswer: userAnswer.value,
        answer: data.answer,
        correct: data.correct
      })

      showAnswer.value = true
    }
  } catch (e) {
    console.error('提交答案失败:', e)
  } finally {
    submitting.value = false
  }
}

async function nextQuestion() {
  if (currentIndex.value < totalQuestions - 1) {
    currentIndex.value++
    await loadQuestion(currentIndex.value)
  } else {
    finishGame()
  }
}

async function finishGame() {
  gameOver.value = true
  clearInterval(timerInterval.value)

  try {
    const res = await submitDailyChallenge(score.value, correctCount.value, totalDuration.value, answers.value)
    if (res.success) {
      streak.value = res.data.streak
      newBadges.value = res.data.newBadges || []
      badges.value = res.data.badges
      todayCompleted.value = true
    }
  } catch (e) {
    console.error('提交成绩失败:', e)
  }
}

function restartChallenge() {
  startChallenge()
}

function shareResult() {
  showShareModal.value = true
}

function copyToClipboard() {
  const text = `【每日挑战】${todayDate.value}
得分：${score.value}分
正确率：${correctCount.value}/${totalQuestions}
用时：${formatDuration(totalDuration.value)}
连胜：${streak.value.current_streak}天
来挑战我吧！`
  
  navigator.clipboard.writeText(text).then(() => {
    alert('战绩已复制到剪贴板！')
  }).catch(() => {
    alert('复制失败，请手动复制')
  })
}

function saveAsImage() {
  if (!shareCard.value) return
  
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const width = 400
  const height = 300
  canvas.width = width
  canvas.height = height

  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#667eea')
  gradient.addColorStop(1, '#764ba2')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = 'rgba(255,255,255,0.95)'
  ctx.fillRect(20, 20, width - 40, height - 40)

  ctx.fillStyle = '#764ba2'
  ctx.font = 'bold 18px sans-serif'
  ctx.fillText('📅 每日挑战', 40, 60)

  ctx.fillStyle = '#94a3b8'
  ctx.font = '14px sans-serif'
  ctx.fillText(todayDate.value, width - 140, 60)

  ctx.fillStyle = '#667eea'
  ctx.font = 'bold 48px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(score.value + ' 分', width / 2, 130)
  ctx.textAlign = 'left'

  ctx.fillStyle = '#64748b'
  ctx.font = '14px sans-serif'
  const details = [
    `正确率: ${correctCount.value}/${totalQuestions}`,
    `用时: ${formatDuration(totalDuration.value)}`,
    `连胜: ${streak.value.current_streak}天`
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
  link.download = `daily-challenge-${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

onMounted(() => {
  loadInfo()
})

onUnmounted(() => {
  clearInterval(timerInterval.value)
})
</script>

<style scoped>
.daily-challenge {
  max-width: 700px;
  margin: 0 auto;
}

.challenge-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.5rem 2rem;
  box-shadow: var(--shadow-sm);
}

.header-left h2 {
  color: var(--text-primary);
  font-size: 1.5rem;
  margin-bottom: 0.25rem;
}

.date-text {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.header-stats {
  display: flex;
  gap: 1rem;
}

.streak-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.75rem 1.25rem;
  background: linear-gradient(135deg, #fef3c7, #fde68a);
  border-radius: 12px;
  min-width: 70px;
}

.streak-badge.max {
  background: linear-gradient(135deg, #ddd6fe, #c4b5fd);
}

.streak-icon {
  font-size: 1.25rem;
}

.streak-num {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-primary);
}

.streak-label {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  background: var(--bg-secondary);
  padding: 0.5rem;
  border-radius: 12px;
  box-shadow: var(--shadow-sm);
}

.tab-btn {
  flex: 1;
  padding: 0.75rem 1rem;
  border: none;
  background: transparent;
  color: var(--text-secondary);
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  transition: all 0.3s;
}

.tab-btn:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.tab-btn.active {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.intro-panel, .completed-panel {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2.5rem 2rem;
  text-align: center;
  box-shadow: var(--shadow-md);
}

.intro-icon, .completed-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.intro-panel h3, .completed-panel h3 {
  color: var(--text-primary);
  font-size: 1.5rem;
  margin-bottom: 0.75rem;
}

.intro-desc {
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}

.question-preview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 0.75rem;
  margin: 1.5rem 0;
}

.preview-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem 0.5rem;
  background: var(--bg-tertiary);
  border-radius: 10px;
  gap: 0.25rem;
}

.preview-num {
  width: 24px;
  height: 24px;
  line-height: 24px;
  text-align: center;
  background: var(--accent-color);
  color: white;
  border-radius: 50%;
  font-size: 0.75rem;
  font-weight: 600;
}

.preview-hint {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.1em;
}

.preview-pinyin {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.start-btn {
  padding: 0.875rem 2.5rem;
  font-size: 1.1rem;
  margin-top: 0.5rem;
}

.completed-stats {
  display: flex;
  justify-content: center;
  gap: 2rem;
  margin: 1.5rem 0;
}

.completed-stats .stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--accent-color);
}

.stat-label {
  font-size: 0.85rem;
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

.game-area {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.5rem 2rem;
  box-shadow: var(--shadow-md);
}

.game-progress {
  margin-bottom: 1rem;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
}

.progress-bar {
  height: 8px;
  background: var(--bg-tertiary);
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.timer-bar {
  position: relative;
  height: 32px;
  background: var(--bg-tertiary);
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 1.5rem;
}

.timer-fill {
  height: 100%;
  background: linear-gradient(90deg, #11998e, #38ef7d);
  border-radius: 16px;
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
  font-size: 0.9rem;
}

.question-card {
  text-align: center;
  padding: 2rem 1rem;
  background: var(--bg-tertiary);
  border-radius: 12px;
  margin-bottom: 1.5rem;
}

.question-hint {
  font-size: 2.5rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 0.15em;
  margin-bottom: 0.5rem;
}

.question-pinyin {
  font-size: 1rem;
  color: var(--text-secondary);
  margin-bottom: 1rem;
}

.question-explain {
  font-size: 0.9rem;
  color: var(--text-muted);
  padding-top: 1rem;
  border-top: 1px dashed var(--border-color);
}

.answer-input {
  display: flex;
  gap: 0.75rem;
}

.game-input {
  flex: 1;
  padding: 0.875rem 1.25rem;
  border: 2px solid var(--border-color);
  border-radius: 10px;
  font-size: 1.2rem;
  text-align: center;
  letter-spacing: 0.1em;
  background: var(--input-bg);
  color: var(--text-primary);
  transition: border-color 0.3s;
}

.game-input:focus {
  outline: none;
  border-color: var(--accent-color);
}

.submit-btn {
  padding: 0.875rem 2rem;
  font-size: 1rem;
}

.answer-result {
  text-align: center;
  padding: 1.5rem;
  border-radius: 12px;
  animation: fadeIn 0.3s ease;
}

.answer-result.correct {
  background: rgba(17, 153, 142, 0.1);
  border: 2px solid #11998e;
}

.answer-result.wrong {
  background: rgba(235, 51, 73, 0.1);
  border: 2px solid #eb3349;
}

.result-icon {
  font-size: 2.5rem;
  margin-bottom: 0.5rem;
}

.result-text {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.correct-answer {
  color: var(--text-secondary);
  margin-bottom: 1rem;
}

.correct-answer strong {
  color: var(--accent-color);
  font-size: 1.1rem;
}

.next-btn {
  padding: 0.75rem 2rem;
}

.result-panel {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2.5rem 2rem;
  text-align: center;
  box-shadow: var(--shadow-lg);
  animation: scaleIn 0.4s ease;
}

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}

.result-icon-big {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.result-panel h2 {
  color: var(--text-primary);
  font-size: 1.8rem;
  margin-bottom: 1.5rem;
}

.result-stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.result-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1rem;
  background: var(--bg-tertiary);
  border-radius: 12px;
}

.result-value {
  font-size: 1.75rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.result-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
  margin-top: 0.25rem;
}

.new-badges {
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: linear-gradient(135deg, rgba(254, 243, 199, 0.3), rgba(253, 230, 138, 0.3));
  border-radius: 12px;
}

.new-badges h4 {
  color: var(--text-primary);
  margin-bottom: 0.75rem;
}

.badge-list {
  display: flex;
  justify-content: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.badge-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.75rem 1rem;
  background: var(--bg-secondary);
  border-radius: 10px;
  animation: bounceIn 0.5s ease;
}

@keyframes bounceIn {
  0% { transform: scale(0); }
  60% { transform: scale(1.1); }
  100% { transform: scale(1); }
}

.badge-item .badge-icon {
  font-size: 2rem;
  margin-bottom: 0.25rem;
}

.badge-item .badge-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-primary);
}

.answer-review {
  text-align: left;
  margin-bottom: 1.5rem;
}

.answer-review h4 {
  color: var(--text-primary);
  margin-bottom: 0.75rem;
}

.review-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.review-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 8px;
}

.review-item.correct {
  background: rgba(17, 153, 142, 0.1);
}

.review-item.wrong {
  background: rgba(235, 51, 73, 0.1);
}

.review-num {
  width: 24px;
  height: 24px;
  line-height: 24px;
  text-align: center;
  background: var(--bg-tertiary);
  color: var(--text-secondary);
  border-radius: 50%;
  font-size: 0.75rem;
  font-weight: 600;
}

.review-answer {
  flex: 1;
  color: var(--text-primary);
  font-weight: 500;
}

.review-icon {
  font-weight: 700;
  font-size: 1.1rem;
}

.review-item.correct .review-icon {
  color: #11998e;
}

.review-item.wrong .review-icon {
  color: #eb3349;
}

.result-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.leaderboard-panel, .badges-panel {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2rem;
  box-shadow: var(--shadow-md);
}

.leaderboard-panel h3, .badges-panel h3 {
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.leaderboard-sub {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
}

.leaderboard-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.leaderboard-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.875rem 1rem;
  background: var(--bg-tertiary);
  border-radius: 10px;
  transition: all 0.3s;
}

.leaderboard-item:hover {
  transform: translateX(4px);
}

.leaderboard-item.top3 {
  background: linear-gradient(135deg, rgba(254, 243, 199, 0.3), rgba(253, 230, 138, 0.3));
}

.rank {
  width: 32px;
  height: 32px;
  line-height: 32px;
  text-align: center;
  background: var(--bg-secondary);
  color: var(--text-secondary);
  border-radius: 50%;
  font-weight: 600;
  font-size: 0.9rem;
}

.leaderboard-item.top3 .rank {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: white;
}

.player-name {
  flex: 1;
  color: var(--text-primary);
  font-weight: 500;
}

.player-score {
  font-weight: 600;
  color: var(--accent-color);
}

.player-time {
  font-size: 0.85rem;
  color: var(--text-muted);
  min-width: 60px;
  text-align: right;
}

.empty-state {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--text-muted);
}

.badges-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 1rem;
}

.badge-card {
  text-align: center;
  padding: 1.5rem 1rem;
  background: var(--bg-tertiary);
  border-radius: 12px;
  opacity: 0.5;
  transition: all 0.3s;
  filter: grayscale(1);
}

.badge-card.unlocked {
  opacity: 1;
  filter: grayscale(0);
  background: linear-gradient(135deg, rgba(254, 243, 199, 0.2), rgba(253, 230, 138, 0.2));
}

.badge-card .badge-icon {
  font-size: 2.5rem;
  margin-bottom: 0.5rem;
}

.badge-card .badge-name {
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 0.25rem;
}

.badge-card .badge-desc {
  font-size: 0.8rem;
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
}

.badge-status {
  font-size: 0.75rem;
  font-weight: 600;
  color: #11998e;
}

.badge-status.locked {
  color: var(--text-muted);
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

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2rem;
  max-width: 450px;
  width: 90%;
}

.share-modal h3 {
  color: var(--text-primary);
  margin-bottom: 1rem;
  text-align: center;
}

.share-card {
  background: linear-gradient(135deg, #667eea, #764ba2);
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

.share-date {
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

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>
