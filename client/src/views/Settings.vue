<template>
  <div class="settings-page">
    <h2 class="page-title">⚙️ 个性化设置</h2>

    <div class="settings-section">
      <h3 class="section-title">🎨 主题皮肤</h3>
      <div class="theme-grid">
        <div 
          v-for="theme in themes" 
          :key="theme.key"
          class="theme-card"
          :class="{ active: currentTheme === theme.key }"
          @click="setTheme(theme.key)"
        >
          <div class="theme-preview" :style="theme.preview">
            <div class="preview-dot" :style="{ background: theme.primary }"></div>
            <div class="preview-bar" :style="{ background: theme.secondary }"></div>
          </div>
          <span class="theme-name">{{ theme.name }}</span>
          <span v-if="currentTheme === theme.key" class="theme-check">✓</span>
        </div>
      </div>
    </div>

    <div class="settings-section">
      <h3 class="section-title">🔠 字体大小</h3>
      <div class="setting-row">
        <span class="setting-label">字体缩放</span>
        <div class="font-size-control">
          <button class="size-btn" @click="decreaseFontSize" :disabled="fontSize <= 12">
            A-
          </button>
          <span class="size-value">{{ fontSize }}px</span>
          <button class="size-btn" @click="increaseFontSize" :disabled="fontSize >= 24">
            A+
          </button>
        </div>
      </div>
      <div class="font-preview">
        <p class="preview-text">这是字体预览文字，成语接龙游戏</p>
      </div>
    </div>

    <div class="settings-section">
      <h3 class="section-title">🔊 音效设置</h3>
      <div class="setting-row">
        <span class="setting-label">音效开关</span>
        <label class="toggle-switch">
          <input type="checkbox" v-model="soundEnabled" @change="onSoundChange" />
          <span class="toggle-slider"></span>
        </label>
      </div>
      <div class="setting-row">
        <span class="setting-label">音效音量</span>
        <input 
          type="range" 
          v-model="soundVolume" 
          min="0" 
          max="100" 
          class="volume-slider"
          @input="onVolumeChange"
          :disabled="!soundEnabled"
        />
      </div>
    </div>

    <div class="settings-section">
      <h3 class="section-title">✨ 动画效果</h3>
      <div class="setting-row">
        <span class="setting-label">动画开关</span>
        <label class="toggle-switch">
          <input type="checkbox" v-model="animationEnabled" @change="onAnimationChange" />
          <span class="toggle-slider"></span>
        </label>
      </div>
      <p class="setting-desc">关闭动画可提升性能，适合低配设备</p>
    </div>

    <div class="settings-section">
      <h3 class="section-title">⏰ 每日提醒</h3>
      <div class="setting-row">
        <span class="setting-label">每日挑战提醒</span>
        <label class="toggle-switch">
          <input type="checkbox" v-model="dailyReminder" @change="onReminderChange" />
          <span class="toggle-slider"></span>
        </label>
      </div>
      <div v-if="dailyReminder" class="setting-row">
        <span class="setting-label">提醒时间</span>
        <input 
          type="time" 
          v-model="reminderTime"
          class="time-input"
          @change="onReminderTimeChange"
        />
      </div>
      <p v-if="dailyReminder" class="setting-desc">
        我们会在设定时间通过浏览器通知提醒你完成每日挑战
      </p>
    </div>

    <div class="settings-section">
      <h3 class="section-title">📊 数据管理</h3>
      <div class="setting-row">
        <span class="setting-label">清除本地数据</span>
        <button class="btn btn-danger btn-sm" @click="clearLocalData">
          清除
        </button>
      </div>
      <p class="setting-desc warning">清除后所有本地设置和记录将丢失，不可恢复</p>
    </div>

    <div class="settings-section about">
      <h3 class="section-title">ℹ️ 关于</h3>
      <div class="about-info">
        <p><strong>成语接龙</strong></p>
        <p>版本 2.0.0</p>
        <p class="about-desc">传承中华智慧，领略成语之美</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'

const themes = [
  { key: 'default', name: '默认', primary: '#667eea', secondary: '#764ba2', preview: { background: 'linear-gradient(135deg, #667eea, #764ba2)' } },
  { key: 'gufeng', name: '古风', primary: '#b8860b', secondary: '#8b4513', preview: { background: 'linear-gradient(135deg, #d4a574, #8b6914)' } },
  { key: 'dark', name: '暗黑', primary: '#4f46e5', secondary: '#7c3aed', preview: { background: 'linear-gradient(135deg, #1e1b4b, #312e81)' } },
  { key: 'fresh', name: '清新', primary: '#10b981', secondary: '#06b6d4', preview: { background: 'linear-gradient(135deg, #10b981, #06b6d4)' } }
]

const currentTheme = ref('default')
const fontSize = ref(16)
const soundEnabled = ref(true)
const soundVolume = ref(70)
const animationEnabled = ref(true)
const dailyReminder = ref(false)
const reminderTime = ref('20:00')

let audioCtx = null

function playTestSound() {
  if (!soundEnabled.value) return
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    }
    const oscillator = audioCtx.createOscillator()
    const gainNode = audioCtx.createGain()
    oscillator.connect(gainNode)
    gainNode.connect(audioCtx.destination)
    oscillator.frequency.value = 800
    gainNode.gain.value = soundVolume.value / 100 * 0.3
    oscillator.start()
    oscillator.stop(audioCtx.currentTime + 0.1)
  } catch (e) {
    console.log('音效播放失败:', e)
  }
}

function setTheme(theme) {
  currentTheme.value = theme
  localStorage.setItem('theme', theme)
  applyTheme()
}

function applyTheme() {
  const root = document.documentElement
  root.classList.remove('theme-default', 'theme-gufeng', 'theme-dark', 'theme-fresh')
  root.classList.add(`theme-${currentTheme.value}`)
  
  if (currentTheme.value === 'dark') {
    root.classList.add('dark')
    document.body.style.background = 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)'
  } else {
    root.classList.remove('dark')
    const bgGradients = {
      default: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      gufeng: 'linear-gradient(135deg, #f5e6d3 0%, #e8d4b8 100%)',
      fresh: 'linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)'
    }
    document.body.style.background = bgGradients[currentTheme.value] || bgGradients.default
  }
}

function increaseFontSize() {
  if (fontSize.value < 24) {
    fontSize.value += 2
    applyFontSize()
  }
}

function decreaseFontSize() {
  if (fontSize.value > 12) {
    fontSize.value -= 2
    applyFontSize()
  }
}

function applyFontSize() {
  document.documentElement.style.fontSize = fontSize.value + 'px'
  localStorage.setItem('fontSize', fontSize.value)
}

function onSoundChange() {
  localStorage.setItem('soundEnabled', soundEnabled.value)
  if (soundEnabled.value) {
    playTestSound()
  }
}

function onVolumeChange() {
  localStorage.setItem('soundVolume', soundVolume.value)
  playTestSound()
}

function onAnimationChange() {
  localStorage.setItem('animationEnabled', animationEnabled.value)
  if (animationEnabled.value) {
    document.documentElement.classList.remove('no-animation')
  } else {
    document.documentElement.classList.add('no-animation')
  }
}

function onReminderChange() {
  localStorage.setItem('dailyReminder', dailyReminder.value)
  if (dailyReminder.value) {
    requestNotificationPermission()
  } else {
    cancelReminder()
  }
}

function onReminderTimeChange() {
  localStorage.setItem('reminderTime', reminderTime.value)
  if (dailyReminder.value) {
    scheduleReminder()
  }
}

function requestNotificationPermission() {
  if ('Notification' in window) {
    Notification.requestPermission().then(permission => {
      if (permission !== 'granted') {
        alert('需要通知权限才能发送每日提醒')
        dailyReminder.value = false
      } else {
        scheduleReminder()
      }
    })
  } else {
    alert('您的浏览器不支持通知功能')
    dailyReminder.value = false
  }
}

function scheduleReminder() {
  console.log('每日提醒已设置:', reminderTime.value)
}

function cancelReminder() {
  console.log('已取消每日提醒')
}

function clearLocalData() {
  if (confirm('确定要清除所有本地数据吗？此操作不可恢复！')) {
    localStorage.clear()
    currentTheme.value = 'default'
    fontSize.value = 16
    soundEnabled.value = true
    soundVolume.value = 70
    animationEnabled.value = true
    dailyReminder.value = false
    reminderTime.value = '20:00'
    applyTheme()
    applyFontSize()
    onAnimationChange()
    alert('本地数据已清除')
  }
}

onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme) {
    currentTheme.value = savedTheme
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    currentTheme.value = 'dark'
  }
  applyTheme()

  const savedFontSize = localStorage.getItem('fontSize')
  if (savedFontSize) {
    fontSize.value = parseInt(savedFontSize)
    applyFontSize()
  }

  const savedSound = localStorage.getItem('soundEnabled')
  if (savedSound !== null) {
    soundEnabled.value = savedSound === 'true'
  }

  const savedVolume = localStorage.getItem('soundVolume')
  if (savedVolume) {
    soundVolume.value = parseInt(savedVolume)
  }

  const savedAnimation = localStorage.getItem('animationEnabled')
  if (savedAnimation !== null) {
    animationEnabled.value = savedAnimation === 'true'
    onAnimationChange()
  }

  const savedReminder = localStorage.getItem('dailyReminder')
  if (savedReminder !== null) {
    dailyReminder.value = savedReminder === 'true'
  }

  const savedReminderTime = localStorage.getItem('reminderTime')
  if (savedReminderTime) {
    reminderTime.value = savedReminderTime
  }
})
</script>

<style scoped>
.settings-page {
  max-width: 600px;
  margin: 0 auto;
}

.page-title {
  color: var(--text-primary);
  font-size: 1.75rem;
  margin-bottom: 1.5rem;
}

.settings-section {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.5rem 2rem;
  margin-bottom: 1.5rem;
  box-shadow: var(--shadow-sm);
}

.section-title {
  color: var(--text-primary);
  font-size: 1.1rem;
  margin-bottom: 1.25rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border-color);
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}

.theme-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem 0.75rem;
  border: 2px solid var(--border-color);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s;
  background: var(--bg-tertiary);
}

.theme-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent-color);
}

.theme-card.active {
  border-color: var(--accent-color);
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(118, 75, 162, 0.1));
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.2);
}

.theme-preview {
  width: 100%;
  height: 50px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.preview-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.preview-bar {
  width: 30px;
  height: 4px;
  border-radius: 2px;
}

.theme-name {
  font-size: 0.85rem;
  font-weight: 500;
  color: var(--text-primary);
}

.theme-check {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 20px;
  height: 20px;
  line-height: 20px;
  text-align: center;
  background: var(--accent-color);
  color: white;
  border-radius: 50%;
  font-size: 0.7rem;
  font-weight: 700;
}

.setting-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.setting-label {
  color: var(--text-primary);
  font-weight: 500;
}

.setting-desc {
  color: var(--text-muted);
  font-size: 0.85rem;
  margin-top: -0.5rem;
  margin-bottom: 0;
}

.setting-desc.warning {
  color: #eb3349;
}

.font-size-control {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.size-btn {
  width: 36px;
  height: 36px;
  border: 2px solid var(--border-color);
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 600;
  transition: all 0.3s;
}

.size-btn:hover:not(:disabled) {
  border-color: var(--accent-color);
  color: var(--accent-color);
}

.size-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.size-value {
  min-width: 60px;
  text-align: center;
  font-weight: 600;
  color: var(--text-primary);
}

.font-preview {
  margin-top: 1rem;
  padding: 1rem;
  background: var(--bg-tertiary);
  border-radius: 10px;
  text-align: center;
}

.preview-text {
  color: var(--text-secondary);
  margin: 0;
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 52px;
  height: 28px;
  cursor: pointer;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  inset: 0;
  background: var(--bg-tertiary);
  border-radius: 28px;
  transition: 0.3s;
  border: 2px solid var(--border-color);
}

.toggle-slider::before {
  content: '';
  position: absolute;
  height: 20px;
  width: 20px;
  left: 2px;
  bottom: 2px;
  background: var(--text-muted);
  border-radius: 50%;
  transition: 0.3s;
}

.toggle-switch input:checked + .toggle-slider {
  background: var(--accent-color);
  border-color: var(--accent-color);
}

.toggle-switch input:checked + .toggle-slider::before {
  transform: translateX(24px);
  background: white;
}

.volume-slider {
  width: 200px;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: var(--bg-tertiary);
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.volume-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  background: var(--accent-color);
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.4);
}

.volume-slider::-moz-range-thumb {
  width: 18px;
  height: 18px;
  background: var(--accent-color);
  border-radius: 50%;
  cursor: pointer;
  border: none;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.4);
}

.volume-slider:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.time-input {
  padding: 0.5rem 1rem;
  border: 2px solid var(--border-color);
  border-radius: 8px;
  background: var(--input-bg);
  color: var(--text-primary);
  font-size: 1rem;
  cursor: pointer;
  transition: border-color 0.3s;
}

.time-input:focus {
  outline: none;
  border-color: var(--accent-color);
}

.btn-sm {
  padding: 0.4rem 1rem;
  font-size: 0.85rem;
}

.btn-danger {
  background: var(--gradient-danger);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.3s;
}

.btn-danger:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(235, 51, 73, 0.4);
}

.about {
  text-align: center;
}

.about-info p {
  color: var(--text-secondary);
  margin-bottom: 0.5rem;
}

.about-info strong {
  color: var(--text-primary);
  font-size: 1.1rem;
}

.about-desc {
  margin-top: 1rem !important;
  color: var(--text-muted) !important;
  font-style: italic;
}
</style>
