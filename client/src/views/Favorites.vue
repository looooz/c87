<template>
  <div class="favorites-page">
    <div class="page-header">
      <h2>❤️ 我的收藏</h2>
    </div>

    <div v-if="loading" class="loading">加载中...</div>

    <div v-else-if="favorites.length === 0" class="empty">
      <div class="empty-icon">📭</div>
      <p>还没有收藏任何成语</p>
      <router-link to="/library" class="btn btn-primary" style="margin-top: 1rem; display: inline-block;">
        去成语库看看
      </router-link>
    </div>

    <div v-else class="fav-list">
      <div
        v-for="item in favorites"
        :key="item.id"
        class="fav-card"
        @click="showDetail(item)"
      >
        <div class="fav-main">
          <span class="fav-text">{{ item.idiom }}</span>
          <span class="fav-pinyin">{{ item.pinyin }}</span>
        </div>
        <div class="fav-explanation">{{ truncate(item.explanation, 80) }}</div>
        <div class="fav-footer">
          <span class="fav-source" v-if="item.source">出处：{{ truncate(item.source, 30) }}</span>
          <button class="remove-btn" @click.stop="removeFav(item)">移除收藏</button>
        </div>
      </div>
    </div>

    <div v-if="pagination && favorites.length > 0" class="pagination">
      <button class="btn btn-secondary" :disabled="pagination.page <= 1" @click="loadPage(pagination.page - 1)">
        上一页
      </button>
      <span class="page-info">{{ pagination.page }} / {{ totalPages }}</span>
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
          <button class="btn btn-danger" @click="removeFav(detailIdiom); detailIdiom = null">移除收藏</button>
          <button class="btn btn-secondary" @click="detailIdiom = null">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getFavorites, removeFavorite } from '../api'

const favorites = ref([])
const pagination = ref(null)
const loading = ref(false)
const detailIdiom = ref(null)

const totalPages = computed(() => {
  if (!pagination.value) return 1
  return Math.ceil(pagination.value.total / pagination.value.limit)
})

function truncate(str, len) {
  if (!str) return ''
  return str.length > len ? str.slice(0, len) + '...' : str
}

async function loadFavorites(page = 1) {
  loading.value = true
  try {
    const res = await getFavorites(page, 20)
    if (res.success) {
      favorites.value = res.data
      pagination.value = res.pagination
    }
  } catch (e) {
    console.error('加载收藏失败:', e)
  } finally {
    loading.value = false
  }
}

function loadPage(page) {
  loadFavorites(page)
}

function showDetail(item) {
  detailIdiom.value = item
}

async function removeFav(item) {
  try {
    await removeFavorite(item.id)
    favorites.value = favorites.value.filter(f => f.id !== item.id)
    if (pagination.value) {
      pagination.value.total--
    }
  } catch (e) {
    console.error('移除收藏失败:', e)
  }
}

onMounted(() => {
  loadFavorites()
})
</script>

<style scoped>
.favorites-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 1.5rem;
}

.page-header h2 {
  color: var(--text-primary);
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

.fav-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.fav-card {
  background: var(--bg-secondary);
  border-radius: 12px;
  padding: 1.2rem;
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid var(--border-color);
  border-left: 4px solid #eb3349;
  box-shadow: var(--shadow-sm);
}

.fav-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-md);
}

.fav-main {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
}

.fav-text {
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--text-primary);
}

.fav-pinyin {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.fav-explanation {
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.6;
  margin-bottom: 0.5rem;
}

.fav-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.fav-source {
  font-size: 0.8rem;
  color: var(--text-muted);
}

.remove-btn {
  background: none;
  border: 1px solid #eb3349;
  color: #eb3349;
  padding: 0.3rem 0.8rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.8rem;
  transition: all 0.3s;
}

.remove-btn:hover {
  background: #eb3349;
  color: white;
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
