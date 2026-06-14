<template>
  <div class="library-page">
    <div class="page-header">
      <h2>📚 成语库</h2>
      <div class="search-bar">
        <input
          v-model="searchText"
          class="search-input"
          placeholder="搜索成语或释义..."
          @input="onSearch"
        />
      </div>
    </div>

    <div v-if="loading" class="loading">加载中...</div>

    <div v-else-if="idioms.length === 0" class="empty">
      <p>暂无成语数据</p>
    </div>

    <div v-else class="idiom-list">
      <div
        v-for="item in idioms"
        :key="item.id"
        class="idiom-card"
        @click="showDetail(item)"
      >
        <div class="idiom-main">
          <span class="idiom-text">{{ item.idiom }}</span>
          <span class="idiom-pinyin">{{ item.pinyin }}</span>
        </div>
        <div class="idiom-explanation">{{ truncate(item.explanation, 60) }}</div>
        <div class="idiom-footer">
          <span class="idiom-source" v-if="item.source">出处：{{ truncate(item.source, 30) }}</span>
          <button
            class="fav-btn"
            :class="{ 'is-fav': isFavorite(item.id) }"
            @click.stop="toggleFavorite(item)"
          >
            {{ isFavorite(item.id) ? '❤️' : '🤍' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="pagination" class="pagination">
      <button class="btn btn-secondary" :disabled="pagination.page <= 1" @click="loadPage(pagination.page - 1)">
        上一页
      </button>
      <span class="page-info">
        {{ pagination.page }} / {{ totalPages }}
      </span>
      <button class="btn btn-secondary" :disabled="pagination.page >= totalPages" @click="loadPage(pagination.page + 1)">
        下一页
      </button>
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
          <button
            class="btn"
            :class="isFavorite(detailIdiom.id) ? 'btn-danger' : 'btn-primary'"
            @click="toggleFavorite(detailIdiom)"
          >
            {{ isFavorite(detailIdiom.id) ? '取消收藏' : '添加收藏' }}
          </button>
          <button class="btn btn-secondary" @click="detailIdiom = null">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getAllIdioms, addFavorite, removeFavorite, getFavorites } from '../api'

const idioms = ref([])
const pagination = ref(null)
const loading = ref(false)
const searchText = ref('')
const detailIdiom = ref(null)
const favoriteIds = ref(new Set())
let searchTimer = null

const totalPages = computed(() => {
  if (!pagination.value) return 1
  return Math.ceil(pagination.value.total / pagination.value.limit)
})

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
}

function isFavorite(id) {
  return favoriteIds.value.has(id)
}

async function loadIdioms(page = 1) {
  loading.value = true
  try {
    const res = await getAllIdioms(page, 20, searchText.value)
    if (res.success) {
      idioms.value = res.data
      pagination.value = res.pagination
    }
  } catch (e) {
    console.error('加载成语失败:', e)
  } finally {
    loading.value = false
  }
}

async function loadFavorites() {
  try {
    const res = await getFavorites(1, 1000)
    if (res.success) {
      favoriteIds.value = new Set(res.data.map(f => f.id))
    }
  } catch (e) {
    console.error('加载收藏失败:', e)
  }
}

function loadPage(page) {
  loadIdioms(page)
}

function onSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    loadIdioms(1)
  }, 300)
}

function showDetail(item) {
  detailIdiom.value = item
}

async function toggleFavorite(item) {
  try {
    if (isFavorite(item.id)) {
      await removeFavorite(item.id)
      favoriteIds.value.delete(item.id)
    } else {
      await addFavorite(item.id)
      favoriteIds.value.add(item.id)
    }
    favoriteIds.value = new Set(favoriteIds.value)
  } catch (e) {
    console.error('收藏操作失败:', e)
  }
}

onMounted(() => {
  loadIdioms()
  loadFavorites()
})
</script>

<style scoped>
.library-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 1.5rem;
}

.page-header h2 {
  color: var(--text-primary);
  margin-bottom: 1rem;
}

.search-bar {
  max-width: 400px;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 2px solid var(--border-color);
  border-radius: 10px;
  font-size: 1rem;
  transition: all 0.3s;
  background: var(--input-bg);
  color: var(--text-primary);
}

.search-input:focus {
  outline: none;
  border-color: var(--accent-color);
  box-shadow: 0 0 0 3px rgba(118, 75, 162, 0.15);
}

.search-input::placeholder {
  color: var(--text-muted);
}

.loading, .empty {
  text-align: center;
  padding: 3rem;
  color: var(--text-muted);
  font-size: 1.1rem;
}

.idiom-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.idiom-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 1.2rem;
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid var(--border-color);
  box-shadow: var(--shadow-sm);
}

.idiom-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
  border-color: rgba(118, 75, 162, 0.3);
}

.idiom-main {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.idiom-text {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 0.05em;
}

.idiom-pinyin {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.idiom-explanation {
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.6;
  margin-bottom: 0.5rem;
}

.idiom-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.idiom-source {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.fav-btn {
  background: none;
  border: none;
  font-size: 1.3rem;
  cursor: pointer;
  transition: transform 0.3s;
  padding: 0.2rem;
}

.fav-btn:hover {
  transform: scale(1.3);
}

.fav-btn.is-fav {
  animation: heartBeat 0.3s ease-in-out;
}

@keyframes heartBeat {
  0% { transform: scale(1); }
  50% { transform: scale(1.4); }
  100% { transform: scale(1); }
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
}

.page-info {
  color: var(--text-secondary);
  font-size: 0.95rem;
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
</style>
