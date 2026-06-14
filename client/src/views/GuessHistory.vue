<template>
  <div class="guess-history-page">
    <div class="page-header">
      <div class="header-left">
        <button class="back-btn" @click="goBack">← 返回</button>
        <h1 class="page-title">📜 猜成语记录</h1>
      </div>
      <div class="header-right">
        <router-link 
          :to="activeTab === 'text' ? '/guess' : '/guess-image'" 
          class="btn btn-primary"
        >
          🎮 再玩一局
        </router-link>
      </div>
    </div>

    <div class="tabs">
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'text' }"
        @click="switchTab('text')"
      >
        🧩 普通猜成语
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'image' }"
        @click="switchTab('image')"
      >
        🖼️ 看图猜成语
      </button>
    </div>

    <div v-if="loading" class="loading-wrap">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <div v-else-if="historyData && historyData.data && historyData.data.length === 0" class="empty-wrap">
      <div class="empty-icon">📭</div>
      <p class="empty-text">暂无游戏记录</p>
      <p class="empty-desc">快去玩一局猜成语游戏，记录将在这里展示！</p>
      <router-link to="/guess" class="btn btn-primary">
        开始游戏
      </router-link>
    </div>

    <div v-else class="history-content">
      <div class="stats-summary">
        <div class="summary-card">
          <div class="summary-value">{{ getStat('total_games') }}</div>
          <div class="summary-label">总对局数</div>
        </div>
        <div class="summary-card">
          <div class="summary-value">{{ getStat('total_correct') }}</div>
          <div class="summary-label">答对总数</div>
        </div>
        <div class="summary-card highlight">
          <div class="summary-value">{{ getStat('max_score') }}</div>
          <div class="summary-label">最高得分</div>
        </div>
        <div class="summary-card">
          <div class="summary-value">{{ getStat('max_streak') }}</div>
          <div class="summary-label">最高连胜</div>
        </div>
      </div>

      <div class="history-list">
        <div 
          v-for="record in historyData?.data || []"
          :key="record.id"
          class="history-card"
          :class="{ 'high-score': record.score >= 200 }"
        >
          <div class="card-header">
            <div class="card-left">
              <span class="card-score">{{ record.score }}<span class="score-unit">分</span></span>
              <span 
                :class="['difficulty-badge', record.difficulty]"
              >
                {{ getDifficultyLabel(record.difficulty) }}
              </span>
            </div>
            <div class="card-right">
              <span class="card-date">{{ formatDate(record.created_at) }}</span>
            </div>
          </div>
          
          <div class="card-stats">
            <div class="stat">
              <span class="stat-icon">✅</span>
              <span class="stat-text">{{ record.correct_count }}/{{ record.total_rounds }}题</span>
            </div>
            <div class="stat">
              <span class="stat-icon">📊</span>
              <span class="stat-text">{{ Math.round(record.correct_count / record.total_rounds * 100) }}%正确率</span>
            </div>
            <div class="stat">
              <span class="stat-icon">⏱️</span>
              <span class="stat-text">{{ formatDuration(record.duration) }}</span>
            </div>
          </div>

          <div v-if="record.wrong_idioms && record.wrong_idioms.length > 0" class="wrong-section">
            <span class="wrong-label">错题：</span>
            <span class="wrong-list">
              {{ formatWrongIdioms(record.wrong_idioms) }}
            </span>
          </div>
        </div>
      </div>

      <div v-if="historyData?.pagination && historyData.pagination.total > historyData.pagination.limit" class="pagination">
        <button 
          class="page-btn" 
          :disabled="historyData.pagination.page <= 1"
          @click="loadPage(historyData.pagination.page - 1)"
        >
          ← 上一页
        </button>
        <span class="page-info">
          第 {{ historyData.pagination.page }} / {{ Math.ceil(historyData.pagination.total / historyData.pagination.limit) }} 页
        </span>
        <button 
          class="page-btn" 
          :disabled="historyData.pagination.page >= Math.ceil(historyData.pagination.total / historyData.pagination.limit)"
          @click="loadPage(historyData.pagination.page + 1)"
        >
          下一页 →
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getGuessHistory, getGuessStats } from '../api'

const router = useRouter()

const loading = ref(true)
const historyData = ref(null)
const guessStats = ref(null)
const activeTab = ref('text')

const prefix = computed(() => activeTab.value === 'image' ? 'guess_image_' : 'guess_')

function getStat(key) {
  const fullKey = prefix.value + key
  return guessStats.value?.stats?.[fullKey] || 0
}

function switchTab(tab) {
  activeTab.value = tab
  loadPage(1)
  loadStats()
}

function getDifficultyLabel(difficulty) {
  const map = { easy: '简单', normal: '普通', hard: '困难' }
  return map[difficulty] || '普通'
}

function formatDate(dateStr) {
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

function formatDuration(seconds) {
  if (!seconds) return '未知'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}分${secs}秒`
}

function formatWrongIdioms(wrongIdioms) {
  try {
    const parsed = typeof wrongIdioms === 'string' ? JSON.parse(wrongIdioms) : wrongIdioms
    return parsed.map(w => w.idiom).join('、')
  } catch (e) {
    return ''
  }
}

async function loadPage(page = 1) {
  loading.value = true
  try {
    const res = await getGuessHistory(page, 10, activeTab.value)
    if (res.success) {
      historyData.value = res
    }
  } catch (e) {
    console.error('加载历史记录失败:', e)
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    const res = await getGuessStats(activeTab.value)
    if (res.success) {
      guessStats.value = res.data
    }
  } catch (e) {
    console.error('加载统计数据失败:', e)
  }
}

function goBack() {
  router.push('/')
}

onMounted(() => {
  loadPage(1)
  loadStats()
})
</script>

<style scoped>
.guess-history-page {
  max-width: 800px;
  margin: 0 auto;
}

.tabs {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.tab-btn {
  flex: 1;
  padding: 0.875rem 1.25rem;
  border: 2px solid var(--border-color);
  background: var(--bg-tertiary);
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}

.tab-btn:hover {
  transform: translateY(-2px);
  border-color: var(--border-hover);
  background: var(--bg-tertiary);
  box-shadow: var(--shadow-sm);
}

.tab-btn.active {
  background: linear-gradient(135deg, #11998e, #38ef7d);
  border-color: transparent;
  color: white;
  transform: translateY(-3px) scale(1.02);
  box-shadow: 0 8px 24px rgba(17,153,142,0.35);
}

.tab-btn.active::after {
  content: '✓';
  position: absolute;
  right: 1rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: 1.1rem;
  animation: checkIn 0.4s ease-out;
}

@keyframes checkIn {
  from { opacity: 0; transform: translateY(-50%) scale(0.5); }
  to { opacity: 1; transform: translateY(-50%) scale(1); }
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.back-btn {
  padding: 0.5rem 1rem;
  border: none;
  background: var(--bg-secondary);
  border-radius: 8px;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s;
}

.back-btn:hover {
  background: var(--bg-tertiary);
  transform: translateX(-2px);
}

.page-title {
  font-size: 1.5rem;
  background: linear-gradient(135deg, #11998e, #38ef7d);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.btn {
  padding: 0.6rem 1.25rem;
  border: none;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  text-decoration: none;
  display: inline-block;
}

.btn-primary {
  background: linear-gradient(135deg, #11998e, #38ef7d);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(17, 153, 142, 0.4);
}

.loading-wrap,
.empty-wrap {
  text-align: center;
  padding: 4rem 2rem;
  background: var(--bg-secondary);
  border-radius: 16px;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid var(--border-color);
  border-top-color: #11998e;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.empty-text {
  font-size: 1.3rem;
  color: var(--text-primary);
  margin-bottom: 0.5rem;
}

.empty-desc {
  color: var(--text-muted);
  margin-bottom: 1.5rem;
}

.history-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.stats-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
}

.summary-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 1.25rem;
  text-align: center;
  transition: all 0.3s;
}

.summary-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}

.summary-card.highlight {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.1), rgba(56, 239, 125, 0.1));
  border: 2px solid rgba(17, 153, 142, 0.3);
}

.summary-value {
  font-size: 2rem;
  font-weight: 700;
  background: linear-gradient(135deg, #11998e, #38ef7d);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 0.25rem;
}

.summary-label {
  font-size: 0.9rem;
  color: var(--text-muted);
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.history-card {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 1.25rem 1.5rem;
  transition: all 0.3s;
  border-left: 4px solid var(--border-color);
}

.history-card:hover {
  transform: translateX(4px);
  box-shadow: var(--shadow-md);
}

.history-card.high-score {
  border-left-color: #f59e0b;
  background: linear-gradient(90deg, rgba(245, 158, 11, 0.05), var(--bg-secondary) 30%);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px dashed var(--border-color);
}

.card-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.card-score {
  font-size: 1.5rem;
  font-weight: 700;
  background: linear-gradient(135deg, #11998e, #38ef7d);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.score-unit {
  font-size: 0.9rem;
  font-weight: 500;
}

.difficulty-badge {
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
}

.difficulty-badge.easy {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.1));
  color: #10b981;
}

.difficulty-badge.normal {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(59, 130, 246, 0.1));
  color: #3b82f6;
}

.difficulty-badge.hard {
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(239, 68, 68, 0.1));
  color: #ef4444;
}

.card-date {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.card-stats {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.stat {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.stat-icon {
  font-size: 1rem;
}

.stat-text {
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.wrong-section {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px dashed var(--border-color);
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.wrong-label {
  font-size: 0.85rem;
  color: #ef4444;
  font-weight: 600;
}

.wrong-list {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
  flex-wrap: wrap;
}

.page-btn {
  padding: 0.5rem 1.25rem;
  border: 2px solid var(--border-color);
  background: var(--bg-secondary);
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s;
}

.page-btn:hover:not(:disabled) {
  border-color: #11998e;
  color: #11998e;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  font-size: 0.9rem;
  color: var(--text-muted);
}

:global(.dark) .difficulty-badge.easy {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.3), rgba(16, 185, 129, 0.2));
}

:global(.dark) .difficulty-badge.normal {
  background: linear-gradient(135deg, rgba(59, 130, 246, 0.3), rgba(59, 130, 246, 0.2));
}

:global(.dark) .difficulty-badge.hard {
  background: linear-gradient(135deg, rgba(239, 68, 68, 0.3), rgba(239, 68, 68, 0.2));
}

:global(.dark) .summary-card.highlight {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.2), rgba(56, 239, 125, 0.2));
  border: 2px solid rgba(17, 153, 142, 0.5);
}

:global(.dark) .history-card.high-score {
  background: linear-gradient(90deg, rgba(245, 158, 11, 0.15), var(--bg-secondary) 30%);
}

@media (max-width: 600px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .card-stats {
    gap: 1rem;
  }
  
  .stats-summary {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
