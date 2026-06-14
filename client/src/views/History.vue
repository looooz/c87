<template>
  <div class="history-page">
    <div class="page-header">
      <h2>🏆 历史记录</h2>
    </div>

    <div v-if="stats" class="stats-summary">
      <div class="summary-card">
        <div class="summary-value">{{ stats.total_games || 0 }}</div>
        <div class="summary-label">总对局</div>
      </div>
      <div class="summary-card">
        <div class="summary-value">{{ stats.total_wins || 0 }}</div>
        <div class="summary-label">胜场</div>
      </div>
      <div class="summary-card">
        <div class="summary-value">{{ stats.max_win_streak || 0 }}</div>
        <div class="summary-label">最长连胜</div>
      </div>
      <div class="summary-card">
        <div class="summary-value">{{ stats.max_chain_length || 0 }}</div>
        <div class="summary-label">最长链路</div>
      </div>
    </div>

    <div v-if="loading" class="loading">加载中...</div>

    <div v-else-if="history.length === 0" class="empty">
      <div class="empty-icon">🎮</div>
      <p>还没有游戏记录</p>
      <router-link to="/" class="btn btn-primary" style="margin-top: 1rem; display: inline-block;">
        开始第一局
      </router-link>
    </div>

    <div v-else class="history-list">
      <div
        v-for="item in history"
        :key="item.id"
        class="history-card"
      >
        <div class="history-top">
          <div class="history-left">
            <span class="result-badge" :class="'badge-' + item.result">
              {{ resultText(item.result) }}
            </span>
            <span class="mode-badge" :class="'mode-' + item.mode">
              {{ item.mode === 'timed' ? '限时' : '经典' }}
            </span>
          </div>
          <span class="history-date">{{ formatDate(item.created_at) }}</span>
        </div>
        <div class="history-stats">
          <div class="history-stat">
            <span class="stat-num">{{ item.chain_length }}</span>
            <span class="stat-text">接龙长度</span>
          </div>
          <div class="history-stat">
            <span class="stat-num">{{ formatDuration(item.duration) }}</span>
            <span class="stat-text">用时</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="pagination && history.length > 0" class="pagination">
      <button class="btn btn-secondary" :disabled="pagination.page <= 1" @click="loadPage(pagination.page - 1)">
        上一页
      </button>
      <span class="page-info">{{ pagination.page }} / {{ totalPages }}</span>
      <button class="btn btn-secondary" :disabled="pagination.page >= totalPages" @click="loadPage(pagination.page + 1)">
        下一页
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getHistory, getStats } from '../api'

const history = ref([])
const pagination = ref(null)
const loading = ref(false)
const stats = ref(null)

const totalPages = computed(() => {
  if (!pagination.value) return 1
  return Math.ceil(pagination.value.total / pagination.value.limit)
})

function resultText(result) {
  if (result === 'win') return '胜利'
  if (result === 'lose') return '失败'
  return '平局'
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function formatDuration(ms) {
  if (!ms) return '0秒'
  const totalSec = Math.floor(ms / 1000)
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return m > 0 ? `${m}分${s}秒` : `${s}秒`
}

async function loadHistory(page = 1) {
  loading.value = true
  try {
    const res = await getHistory(page, 10)
    if (res.success) {
      history.value = res.data
      pagination.value = res.pagination
    }
  } catch (e) {
    console.error('加载历史失败:', e)
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    const res = await getStats()
    if (res.success) {
      stats.value = res.data
    }
  } catch (e) {
    console.error('加载统计失败:', e)
  }
}

function loadPage(page) {
  loadHistory(page)
}

onMounted(() => {
  loadHistory()
  loadStats()
})
</script>

<style scoped>
.history-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 1.5rem;
}

.page-header h2 {
  color: var(--text-primary);
}

.stats-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.summary-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 1.2rem;
  text-align: center;
  transition: transform 0.3s;
  box-shadow: var(--shadow-sm);
}

.summary-card:hover {
  transform: translateY(-3px);
}

.summary-value {
  font-size: 2rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.summary-label {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-top: 0.3rem;
}

.loading, .empty {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.history-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 1.2rem 1.5rem;
  transition: all 0.3s;
  border-left: 4px solid #667eea;
  box-shadow: var(--shadow-sm);
}

.history-card:hover {
  transform: translateX(5px);
  box-shadow: var(--shadow-md);
}

.history-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.8rem;
}

.history-left {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.result-badge {
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
}

.badge-win {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.15), rgba(56, 239, 125, 0.15));
  color: #11998e;
}

.dark .badge-win {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.25), rgba(56, 239, 125, 0.25));
}

.badge-lose {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.15), rgba(244, 92, 67, 0.15));
  color: #eb3349;
}

.dark .badge-lose {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.25), rgba(244, 92, 67, 0.25));
}

.badge-draw {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(118, 75, 162, 0.15));
  color: #667eea;
}

.dark .badge-draw {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.25), rgba(118, 75, 162, 0.25));
}

.mode-badge {
  padding: 0.2rem 0.6rem;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 500;
}

.mode-classic {
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
}

.dark .mode-classic {
  background: rgba(102, 126, 234, 0.2);
}

.mode-timed {
  background: rgba(235, 51, 73, 0.1);
  color: #eb3349;
}

.dark .mode-timed {
  background: rgba(235, 51, 73, 0.2);
}

.history-date {
  color: var(--text-muted);
  font-size: 0.85rem;
}

.history-stats {
  display: flex;
  gap: 2rem;
}

.history-stat {
  display: flex;
  align-items: baseline;
  gap: 0.3rem;
}

.stat-num {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-secondary);
}

.stat-text {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1.5rem;
}

.page-info {
  color: var(--text-secondary);
  font-size: 0.95rem;
}
</style>
