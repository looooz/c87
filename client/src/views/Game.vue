<template>
  <div class="game-page">
    <div class="game-header">
      <div class="game-info">
        <span class="info-badge" :class="mode === 'timed' ? 'badge-timed' : 'badge-classic'">
          {{ mode === 'timed' ? '限时模式' : '经典模式' }}
        </span>
        <span class="info-item">第 {{ round }} 回合</span>
        <span class="info-item">链长 {{ chain.length }}</span>
        <span class="info-item">提示 × {{ hintsLeft }}</span>
      </div>
      <div class="game-controls-top">
        <label class="pinyin-toggle">
          <input type="checkbox" v-model="usePinyin" @change="onPinyinChange" />
          <span>拼音接龙</span>
        </label>
        <div v-if="mode === 'timed'" class="timer" :class="{ 'timer-danger': timeLeft < 10 }">
          {{ formatTime(timeLeft) }}
        </div>
      </div>
    </div>

    <div class="chain-container" ref="chainContainer">
      <div class="chain-scroll">
        <transition-group name="chain-item" tag="div" class="chain-list">
          <div
            v-for="(item, index) in chain"
            :key="item.id + '-' + index"
            class="chain-idiom"
            :class="{ 'is-player': index % 2 === 1, 'is-ai': index % 2 === 0, 'is-new': index === chain.length - 1 && animateNew }"
            @click="showIdiomDetail(item)"
          >
            <span class="idiom-label">{{ index % 2 === 0 ? 'AI' : '你' }}</span>
            <span class="idiom-text">{{ item.idiom }}</span>
            <span class="idiom-pinyin">{{ item.pinyin }}</span>
          </div>
        </transition-group>
        <div v-if="!gameOver" class="chain-arrow">
          <span class="arrow-icon">→</span>
          <span class="arrow-hint">需要 "{{ lastChar }}" 开头的成语</span>
        </div>
      </div>
    </div>

    <div v-if="!gameOver" class="input-area">
      <div class="input-row">
        <input
          v-model="userInput"
          class="game-input"
          placeholder="输入成语..."
          @keyup.enter="submitAnswer"
          :disabled="submitting"
          autofocus
        />
        <button class="btn btn-primary" @click="submitAnswer" :disabled="submitting || !userInput.trim()">
          {{ submitting ? '提交中...' : '提交' }}
        </button>
      </div>
      <div class="action-row">
        <button class="btn btn-hint" @click="useHint" :disabled="hintsLeft <= 0 || submitting">
          💡 提示 ({{ hintsLeft }})
        </button>
        <button class="btn btn-danger" @click="surrender" :disabled="submitting">
          🏳️ 认输
        </button>
      </div>
      <div v-if="errorMsg" class="error-msg">{{ errorMsg }}</div>
    </div>

    <div v-if="gameOver" class="game-over-overlay" @click.self="closeGameOver">
      <div class="game-over-modal">
        <div class="result-icon">{{ resultIcon }}</div>
        <h2>{{ resultTitle }}</h2>
        <p class="result-reason">{{ resultReason }}</p>
        <div class="result-stats">
          <div class="result-stat">
            <span class="result-stat-value">{{ chain.length }}</span>
            <span class="result-stat-label">接龙长度</span>
          </div>
          <div class="result-stat">
            <span class="result-stat-value">{{ round }}</span>
            <span class="result-stat-label">回合数</span>
          </div>
          <div class="result-stat">
            <span class="result-stat-value">{{ formatDuration(gameDuration) }}</span>
            <span class="result-stat-label">用时</span>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-primary" @click="restartGame">再来一局</button>
          <button class="btn btn-share" @click="showShareModal = true">
            📤 分享
          </button>
          <button class="btn btn-secondary" @click="goHome">返回首页</button>
        </div>
      </div>
    </div>

    <div v-if="showShareModal" class="modal-overlay" @click.self="showShareModal = false">
      <div class="modal share-modal">
        <h3>分享战绩</h3>
        <div class="share-card">
          <div class="share-header">
            <span class="share-title">🐉 成语接龙</span>
            <span class="share-mode">{{ mode === 'timed' ? '限时模式' : '经典模式' }}</span>
          </div>
          <div class="share-score">
            <span class="score-num">{{ chain.length }}</span>
            <span class="score-label">接龙长度</span>
          </div>
          <div class="share-details">
            <div class="share-detail">
              <span>回合数</span>
              <span>{{ round }}</span>
            </div>
            <div class="share-detail">
              <span>用时</span>
              <span>{{ formatDuration(gameDuration) }}</span>
            </div>
            <div class="share-detail">
              <span>结果</span>
              <span>{{ gameResult === 'win' ? '胜利' : gameResult === 'lose' ? '失败' : '平局' }}</span>
            </div>
          </div>
          <div class="share-chain-preview">
            <p class="chain-label">接龙节选</p>
            <div class="chain-preview-list">
              <span v-for="(item, i) in chainPreview" :key="i" class="chain-preview-item">
                {{ item.idiom }}
              </span>
              <span v-if="chain.length > 4" class="chain-more">...等{{ chain.length }}个</span>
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
            🖼️ 生成卡片
          </button>
        </div>
        <div class="share-options">
          <button class="share-btn full" @click="generateLongImage">
            📜 生成接龙长图
          </button>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="showShareModal = false">关闭</button>
        </div>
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
        <div class="detail-row">
          <span class="detail-label">出处：</span>
          <span>{{ detailIdiom.source || '暂无' }}</span>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="detailIdiom = null">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import {
  startGame, playGame, surrenderGame, timeoutGame,
  getHintIdiom, addMistake, addHistory
} from '../api'

const props = defineProps({
  mode: { type: String, default: 'classic' }
})

const router = useRouter()

const chain = ref([])
const usedIds = ref([])
const round = ref(1)
const hintsLeft = ref(3)
const usePinyin = ref(false)
const lastChar = ref('')
const userInput = ref('')
const submitting = ref(false)
const errorMsg = ref('')
const gameOver = ref(false)
const gameResult = ref('')
const resultReason = ref('')
const gameDuration = ref(0)
const startTime = ref(0)
const timeLeft = ref(30)
const timerInterval = ref(null)
const animateNew = ref(false)
const detailIdiom = ref(null)
const chainContainer = ref(null)
const showShareModal = ref(false)

const chainPreview = computed(() => chain.value.slice(0, 4))

const resultIcon = computed(() => {
  if (gameResult.value === 'win') return '🎉'
  if (gameResult.value === 'lose') return '😢'
  return '🤝'
})

const resultTitle = computed(() => {
  if (gameResult.value === 'win') return '恭喜获胜！'
  if (gameResult.value === 'lose') return '再接再厉！'
  return '握手言和！'
})

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function formatDuration(ms) {
  const totalSec = Math.floor(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return m > 0 ? `${m}分${s}秒` : `${s}秒`
}

function scrollToBottom() {
  nextTick(() => {
    if (chainContainer.value) {
      chainContainer.value.scrollTop = chainContainer.value.scrollHeight
    }
  })
}

async function initGame() {
  try {
    const res = await startGame(props.mode, usePinyin.value)
    if (res.success) {
      const data = res.data
      chain.value = data.chain
      usedIds.value = data.usedIds
      round.value = data.round
      hintsLeft.value = data.hintsLeft
      lastChar.value = data.currentIdiom.last_char
      startTime.value = Date.now()
      gameOver.value = false
      gameResult.value = ''
      resultReason.value = ''
      userInput.value = ''
      errorMsg.value = ''

      if (props.mode === 'timed') {
        timeLeft.value = 30
        startTimer()
      }

      nextTick(() => {
        animateNew.value = true
        scrollToBottom()
        setTimeout(() => { animateNew.value = false }, 600)
      })
    }
  } catch (e) {
    errorMsg.value = '游戏初始化失败，请重试'
  }
}

function startTimer() {
  clearInterval(timerInterval.value)
  timerInterval.value = setInterval(async () => {
    timeLeft.value--
    if (timeLeft.value <= 0) {
      clearInterval(timerInterval.value)
      await handleTimeout()
    }
  }, 1000)
}

async function handleTimeout() {
  try {
    const res = await timeoutGame(chain.value, props.mode)
    if (res.success) {
      endGame(res.data.result, res.data.reason)
    }
  } catch (e) {
    endGame('lose', '超时未作答')
  }
}

async function submitAnswer() {
  const input = userInput.value.trim()
  if (!input || submitting.value) return

  submitting.value = true
  errorMsg.value = ''

  try {
    const res = await playGame(input, usedIds.value, chain.value, lastChar.value, usePinyin.value)
    if (res.success) {
      const data = res.data
      if (!data.valid) {
        errorMsg.value = data.reason
        submitting.value = false
        return
      }

      chain.value = data.chain
      usedIds.value = data.usedIds
      round.value = data.round || round.value + 1

      if (data.gameOver) {
        endGame(data.result, data.reason)
      } else {
        lastChar.value = data.lastChar
        if (props.mode === 'timed') {
          timeLeft.value = 30
        }
      }

      userInput.value = ''
      nextTick(() => {
        animateNew.value = true
        scrollToBottom()
        setTimeout(() => { animateNew.value = false }, 600)
      })
    }
  } catch (e) {
    errorMsg.value = '提交失败，请重试'
  } finally {
    submitting.value = false
  }
}

async function useHint() {
  if (hintsLeft.value <= 0 || submitting.value) return
  submitting.value = true

  try {
    const res = await getHintIdiom(lastChar.value, usePinyin.value, usedIds.value)
    if (res.success && res.data) {
      hintsLeft.value--
      userInput.value = res.data.idiom
    } else {
      errorMsg.value = '没有可用的提示'
    }
  } catch (e) {
    errorMsg.value = '获取提示失败'
  } finally {
    submitting.value = false
  }
}

async function surrender() {
  if (submitting.value) return
  submitting.value = true

  const duration = Date.now() - startTime.value

  try {
    if (lastChar.value) {
      await addMistake('', lastChar.value)
    }
    const res = await surrenderGame(chain.value, props.mode, duration)
    if (res.success) {
      endGame(res.data.result, res.data.reason)
    }
  } catch (e) {
    endGame('lose', '你选择了认输')
  } finally {
    submitting.value = false
  }
}

async function endGame(result, reason) {
  clearInterval(timerInterval.value)
  gameOver.value = true
  gameResult.value = result
  resultReason.value = reason
  gameDuration.value = Date.now() - startTime.value

  try {
    await addHistory(
      props.mode,
      result,
      chain.value.length,
      usedIds.value,
      gameDuration.value
    )
  } catch (e) {
    console.error('保存历史失败:', e)
  }
}

function restartGame() {
  gameOver.value = false
  initGame()
}

function goHome() {
  router.push('/')
}

function onPinyinChange() {
  restartGame()
}

function showIdiomDetail(idiom) {
  detailIdiom.value = idiom
}

async function copyToClipboard() {
  const modeName = props.mode === 'timed' ? '限时模式' : '经典模式'
  const resultName = gameResult.value === 'win' ? '胜利' : gameResult.value === 'lose' ? '失败' : '平局'
  const text = `🐉 成语接龙 - ${modeName}\n`
    + `📊 结果：${resultName}\n`
    + `🔗 接龙长度：${chain.value.length} 个\n`
    + `⏱️ 回合数：${round.value} 回合\n`
    + `⏰ 用时：${formatDuration(gameDuration.value)}\n`
    + `\n📍 接龙记录：\n`
    + chain.value.slice(0, 10).map((item, i) => `${i + 1}. ${item.idiom}`).join('\n')
    + (chain.value.length > 10 ? `\n...等${chain.value.length}个成语` : '')

  try {
    await navigator.clipboard.writeText(text)
    alert('已复制到剪贴板，快去分享吧！')
  } catch (e) {
    alert('复制失败，请手动复制')
  }
}

function saveAsImage() {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const width = 400
  const height = 500
  canvas.width = width
  canvas.height = height

  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, '#667eea')
  gradient.addColorStop(1, '#764ba2')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
  roundRect(ctx, 25, 25, width - 50, height - 50, 20)
  ctx.fill()

  ctx.fillStyle = '#667eea'
  ctx.font = 'bold 24px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🐉 成语接龙', width / 2, 75)

  ctx.fillStyle = '#999'
  ctx.font = '14px sans-serif'
  ctx.fillText(props.mode === 'timed' ? '限时模式' : '经典模式', width / 2, 95)

  ctx.fillStyle = '#333'
  ctx.font = 'bold 48px sans-serif'
  ctx.fillText(chain.value.length, width / 2, 175)

  ctx.fillStyle = '#666'
  ctx.font = '16px sans-serif'
  ctx.fillText('接龙长度', width / 2, 205)

  ctx.fillStyle = '#e5e5e5'
  ctx.fillRect(50, 235, width - 100, 1)

  const detailsY = 270
  const details = [
    ['回合数', round.value],
    ['用时', formatDuration(gameDuration.value)],
    ['结果', gameResult.value === 'win' ? '胜利' : gameResult.value === 'lose' ? '失败' : '平局']
  ]
  ctx.font = '14px sans-serif'
  ctx.textAlign = 'left'
  details.forEach((item, i) => {
    const y = detailsY + i * 35
    ctx.fillStyle = '#999'
    ctx.fillText(item[0], 70, y)
    ctx.fillStyle = '#333'
    ctx.textAlign = 'right'
    ctx.fillText(item[1], width - 70, y)
    ctx.textAlign = 'left'
  })

  ctx.fillStyle = '#e5e5e5'
  ctx.fillRect(50, 380, width - 100, 1)

  ctx.fillStyle = '#666'
  ctx.font = '12px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('接龙节选', width / 2, 410)

  ctx.font = '13px sans-serif'
  ctx.fillStyle = '#333'
  const preview = chain.value.slice(0, 3).map(item => item.idiom).join(' → ')
  ctx.fillText(preview, width / 2, 435)

  ctx.fillStyle = '#999'
  ctx.font = '11px sans-serif'
  ctx.fillText('成语接龙 · 传承中华智慧', width / 2, 465)

  const link = document.createElement('a')
  link.download = `成语接龙战绩_${new Date().toLocaleDateString()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

function generateLongImage() {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const width = 400
  const itemHeight = 50
  const headerHeight = 120
  const footerHeight = 60
  const padding = 30
  const totalHeight = headerHeight + footerHeight + chain.value.length * itemHeight + padding * 2
  canvas.width = width
  canvas.height = totalHeight

  const gradient = ctx.createLinearGradient(0, 0, width, totalHeight)
  gradient.addColorStop(0, '#667eea')
  gradient.addColorStop(1, '#764ba2')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, totalHeight)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
  roundRect(ctx, 15, 15, width - 30, totalHeight - 30, 16)
  ctx.fill()

  ctx.fillStyle = '#667eea'
  ctx.font = 'bold 22px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('🐉 成语接龙记录', width / 2, 55)

  ctx.fillStyle = '#999'
  ctx.font = '13px sans-serif'
  ctx.fillText(`${props.mode === 'timed' ? '限时模式' : '经典模式'} · ${chain.value.length}个成语`, width / 2, 80)

  ctx.fillStyle = '#e5e5e5'
  ctx.fillRect(40, 105, width - 80, 1)

  let y = headerHeight + 10
  ctx.font = '14px sans-serif'
  chain.value.forEach((item, i) => {
    ctx.textAlign = 'left'
    ctx.fillStyle = '#667eea'
    ctx.fillText(`${i + 1}.`, 50, y)
    ctx.fillStyle = '#333'
    ctx.fillText(item.idiom, 80, y)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#999'
    ctx.font = '11px sans-serif'
    ctx.fillText(item.player === 'system' ? '系统' : '我', width - 50, y)
    ctx.font = '14px sans-serif'

    if (i < chain.value.length - 1) {
      ctx.fillStyle = '#f0f0f0'
      ctx.fillRect(40, y + 15, width - 80, 1)
    }
    y += itemHeight
  })

  y += 20
  ctx.fillStyle = '#e5e5e5'
  ctx.fillRect(40, y, width - 80, 1)

  ctx.fillStyle = '#666'
  ctx.font = '12px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(`用时 ${formatDuration(gameDuration.value)} · ${round.value} 回合`, width / 2, y + 30)

  ctx.fillStyle = '#999'
  ctx.font = '11px sans-serif'
  ctx.fillText('成语接龙 · 传承中华智慧', width / 2, totalHeight - 30)

  const link = document.createElement('a')
  link.download = `成语接龙记录_${new Date().toLocaleDateString()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

onMounted(() => {
  initGame()
})

onUnmounted(() => {
  clearInterval(timerInterval.value)
})
</script>

<style scoped>
.game-page {
  max-width: 800px;
  margin: 0 auto;
}

.game-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.5rem;
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 1rem 1.5rem;
}

.game-info {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}

.info-badge {
  padding: 0.35rem 0.9rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
}

.badge-classic {
  background: linear-gradient(135deg, #667eea, var(--accent-color));
  color: white;
}

.badge-timed {
  background: linear-gradient(135deg, #eb3349, #f45c43);
  color: white;
}

.info-item {
  color: var(--text-secondary);
  font-size: 0.9rem;
}

.game-controls-top {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.pinyin-toggle {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.pinyin-toggle input {
  accent-color: var(--accent-color);
  width: 16px;
  height: 16px;
}

.timer {
  font-size: 1.5rem;
  font-weight: 700;
  color: #667eea;
  min-width: 60px;
  text-align: center;
  transition: color 0.3s;
}

.timer-danger {
  color: #eb3349;
  animation: pulse 1s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.chain-container {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  max-height: 400px;
  overflow-y: auto;
  scroll-behavior: smooth;
}

.chain-container::-webkit-scrollbar {
  width: 6px;
}

.chain-container::-webkit-scrollbar-thumb {
  background: rgba(118, 75, 162, 0.3);
  border-radius: 3px;
}

.chain-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.chain-idiom {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.8rem 1.2rem;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  animation: slideIn 0.4s ease-out;
}

.chain-idiom:hover {
  transform: translateX(5px);
  box-shadow: 0 2px 8px var(--shadow-sm);
}

.chain-idiom.is-ai {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1));
  border-left: 3px solid #667eea;
}

.chain-idiom.is-player {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.1), rgba(56, 239, 125, 0.1));
  border-left: 3px solid #11998e;
  margin-left: 2rem;
}

.chain-idiom.is-new {
  animation: bounceIn 0.5s ease-out;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes bounceIn {
  0% { opacity: 0; transform: scale(0.8) translateY(-10px); }
  60% { transform: scale(1.05) translateY(0); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}

.idiom-label {
  font-size: 0.75rem;
  padding: 0.15rem 0.5rem;
  border-radius: 10px;
  font-weight: 600;
}

.is-ai .idiom-label {
  background: rgba(102, 126, 234, 0.2);
  color: #667eea;
}

.is-player .idiom-label {
  background: rgba(17, 153, 142, 0.2);
  color: #11998e;
}

.idiom-text {
  font-size: 1.2rem;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.1em;
}

.idiom-pinyin {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.chain-arrow {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem 1.2rem;
  color: var(--accent-color);
  font-weight: 500;
}

.arrow-icon {
  font-size: 1.5rem;
  animation: bounce 1.5s ease-in-out infinite;
}

@keyframes bounce {
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(8px); }
}

.arrow-hint {
  font-size: 0.95rem;
  color: var(--text-secondary);
}

.input-area {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.5rem;
}

.input-row {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.game-input {
  flex: 1;
  padding: 0.9rem 1.2rem;
  border: 2px solid var(--border-color);
  border-radius: 10px;
  font-size: 1.1rem;
  transition: border-color 0.3s;
  letter-spacing: 0.05em;
  background: var(--bg-secondary);
  color: var(--text-primary);
}

.game-input:focus {
  outline: none;
  border-color: var(--accent-color);
  box-shadow: 0 0 0 3px var(--shadow-lg);
}

.action-row {
  display: flex;
  gap: 0.75rem;
}

.btn-hint {
  background: linear-gradient(135deg, #f093fb, #f5576c);
  color: white;
  padding: 0.6rem 1.2rem;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s;
}

.btn-hint:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4);
}

.error-msg {
  color: #eb3349;
  margin-top: 0.75rem;
  font-size: 0.9rem;
  padding: 0.5rem;
  background: rgba(235, 51, 73, 0.08);
  border-radius: 6px;
  animation: shake 0.3s ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}

.game-over-overlay {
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
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.game-over-modal {
  background: var(--bg-secondary);
  border-radius: 20px;
  padding: 2.5rem;
  max-width: 420px;
  width: 90%;
  text-align: center;
  animation: scaleIn 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
}

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}

.result-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.game-over-modal h2 {
  font-size: 1.8rem;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.result-reason {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
  font-size: 0.95rem;
}

.result-stats {
  display: flex;
  justify-content: center;
  gap: 1.5rem;
  margin-bottom: 1.5rem;
}

.result-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.result-stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea, var(--accent-color));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.result-stat-label {
  font-size: 0.8rem;
  color: var(--text-muted);
  margin-top: 0.2rem;
}

.modal-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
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

:global(.dark) .chain-idiom.is-ai {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.2), rgba(118, 75, 162, 0.2));
}

:global(.dark) .chain-idiom.is-player {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.2), rgba(56, 239, 125, 0.2));
}

:global(.dark) .is-ai .idiom-label {
  background: rgba(102, 126, 234, 0.35);
}

:global(.dark) .is-player .idiom-label {
  background: rgba(17, 153, 142, 0.35);
}

:global(.dark) .error-msg {
  background: rgba(235, 51, 73, 0.18);
}

.btn-share {
  background: linear-gradient(135deg, #06b6d4, #0891b2);
  color: white;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-share:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(6, 182, 212, 0.4);
}

.share-modal {
  max-width: 420px;
  width: 90%;
}

.share-modal h3 {
  text-align: center;
  margin-bottom: 1.5rem;
  color: var(--text-primary);
}

.share-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 1.5rem;
  color: white;
  margin-bottom: 1.5rem;
}

.share-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.share-title {
  font-size: 1.25rem;
  font-weight: 700;
}

.share-mode {
  font-size: 0.85rem;
  background: rgba(255, 255, 255, 0.2);
  padding: 0.3rem 0.8rem;
  border-radius: 12px;
}

.share-score {
  text-align: center;
  margin-bottom: 1.5rem;
}

.share-score .score-num {
  font-size: 3rem;
  font-weight: 700;
  display: block;
  line-height: 1;
}

.share-score .score-label {
  font-size: 0.9rem;
  opacity: 0.9;
  margin-top: 0.3rem;
  display: block;
}

.share-details {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 1rem;
  margin-bottom: 1rem;
}

.share-detail {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  font-size: 0.9rem;
}

.share-detail:first-child {
  padding-top: 0;
}

.share-detail:last-child {
  padding-bottom: 0;
}

.share-chain-preview {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 1rem;
}

.chain-label {
  font-size: 0.85rem;
  opacity: 0.9;
  margin: 0 0 0.8rem 0;
}

.chain-preview-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.chain-preview-item {
  background: rgba(255, 255, 255, 0.2);
  padding: 0.3rem 0.6rem;
  border-radius: 6px;
  font-size: 0.85rem;
}

.chain-more {
  font-size: 0.8rem;
  opacity: 0.8;
}

.share-footer {
  text-align: center;
  font-size: 0.75rem;
  opacity: 0.8;
  margin-top: 1rem;
}

.share-options {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.share-options:last-of-type {
  margin-bottom: 1.5rem;
}

.share-btn {
  flex: 1;
  padding: 0.75rem;
  border: 2px solid var(--border-color);
  border-radius: 10px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.3s;
}

.share-btn:hover {
  border-color: var(--accent-color);
  background: var(--bg-tertiary);
}

.share-btn.full {
  flex: none;
  width: 100%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  border: none;
}

.share-btn.full:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}
</style>
