<template>
  <div class="mistakes-page">
    <div class="page-header">
      <h2>📝 错题本</h2>
      <p class="page-desc">记录你在游戏中无法接出的成语，方便复习</p>
    </div>

    <div v-if="loading" class="loading">加载中...</div>

    <div v-else-if="mistakes.length === 0" class="empty">
      <div class="empty-icon">🎉</div>
      <p>错题本为空，继续保持！</p>
      <router-link to="/" class="btn btn-primary" style="margin-top: 1rem; display: inline-block;">
        开始游戏
      </router-link>
    </div>

    <div v-else class="mistake-list">
      <div
        v-for="item in mistakes"
        :key="item.id"
        class="mistake-card"
      >
        <div class="mistake-content">
          <div class="mistake-idiom" v-if="item.idiom">
            <span class="mistake-label">未能接出：</span>
            <span class="mistake-text">{{ item.idiom }}</span>
          </div>
          <div class="mistake-expected">
            <span class="mistake-label">需要接的字：</span>
            <span class="expected-char">{{ item.expected_char }}</span>
          </div>
          <div class="mistake-date">{{ formatDate(item.created_at) }}</div>
        </div>
        <div class="mistake-actions">
          <router-link
            :to="'/library?search=' + item.expected_char"
            class="btn btn-secondary btn-sm"
          >
            🔍 搜索该字开头的成语
          </router-link>
          <button class="btn btn-danger btn-sm" @click="deleteMistake(item)">
            🗑️ 删除
          </button>
        </div>
      </div>
    </div>

    <div v-if="pagination && mistakes.length > 0" class="pagination">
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
import { getMistakes, removeMistake } from '../api'

const mistakes = ref([])
const pagination = ref(null)
const loading = ref(false)

const totalPages = computed(() => {
  if (!pagination.value) return 1
  return Math.ceil(pagination.value.total / pagination.value.limit)
})

function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

async function loadMistakes(page = 1) {
  loading.value = true
  try {
    const res = await getMistakes(page, 20)
    if (res.success) {
      mistakes.value = res.data
      pagination.value = res.pagination
    }
  } catch (e) {
    console.error('加载错题失败:', e)
  } finally {
    loading.value = false
  }
}

function loadPage(page) {
  loadMistakes(page)
}

async function deleteMistake(item) {
  try {
    await removeMistake(item.id)
    mistakes.value = mistakes.value.filter(m => m.id !== item.id)
    if (pagination.value) {
      pagination.value.total--
    }
  } catch (e) {
    console.error('删除错题失败:', e)
  }
}

onMounted(() => {
  loadMistakes()
})
</script>

<style scoped>
.mistakes-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 1.5rem;
}

.page-header h2 {
  color: var(--text-primary);
}

.page-desc {
  color: var(--text-secondary);
  margin-top: 0.5rem;
  font-size: 0.95rem;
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

.mistake-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.mistake-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 1.2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  transition: all 0.3s;
  border-left: 4px solid #f45c43;
  box-shadow: var(--shadow-sm);
}

.mistake-card:hover {
  transform: translateX(5px);
  box-shadow: var(--shadow-md);
}

.mistake-content {
  flex: 1;
}

.mistake-idiom, .mistake-expected {
  margin-bottom: 0.4rem;
}

.mistake-label {
  color: var(--text-secondary);
  font-size: 0.85rem;
}

.mistake-text {
  font-weight: 600;
  color: var(--text-primary);
  font-size: 1.05rem;
}

.expected-char {
  display: inline-block;
  width: 2rem;
  height: 2rem;
  line-height: 2rem;
  text-align: center;
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.15), rgba(244, 92, 67, 0.15));
  color: #eb3349;
  font-weight: 700;
  font-size: 1.1rem;
  border-radius: 8px;
  margin-left: 0.3rem;
  vertical-align: middle;
}

.dark .expected-char {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.25), rgba(244, 92, 67, 0.25));
}

.mistake-date {
  font-size: 0.8rem;
  color: var(--text-muted);
  margin-top: 0.3rem;
}

.mistake-actions {
  display: flex;
  gap: 0.5rem;
  flex-shrink: 0;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.btn-sm {
  padding: 0.4rem 0.8rem;
  font-size: 0.8rem;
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
