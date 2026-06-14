<template>
  <div class="home">
    <div class="hero">
      <div class="hero-decoration">
        <span class="deco-char" v-for="c in heroChars" :key="c.id" :style="c.style">{{ c.char }}</span>
      </div>
      <h1 class="hero-title">成语接龙</h1>
      <p class="hero-subtitle">传承中华智慧，领略成语之美</p>
      <p class="hero-desc">与AI对决成语接龙，看看谁是成语达人！选择一种模式开始挑战吧。</p>
    </div>

    <div class="mode-cards">
      <router-link to="/daily-challenge" class="mode-card daily">
        <div class="mode-icon">📅</div>
        <h2>每日挑战</h2>
        <p>每天5道成语题，连续挑战赢勋章，争夺排行榜榜首！</p>
        <span class="mode-tag">每日更新</span>
      </router-link>

      <router-link to="/game/classic" class="mode-card classic">
        <div class="mode-icon">🎮</div>
        <h2>经典模式</h2>
        <p>不限时间，从容思考。与AI轮番接龙，直到一方无法接出为止。</p>
        <span class="mode-tag">休闲挑战</span>
      </router-link>

      <router-link to="/game/timed" class="mode-card timed">
        <div class="mode-icon">⏱️</div>
        <h2>限时模式</h2>
        <p>每轮30秒倒计时，考验你的成语储备和反应速度！</p>
        <span class="mode-tag">紧张刺激</span>
      </router-link>

      <router-link to="/fill-blank" class="mode-card fillblank">
        <div class="mode-icon">✏️</div>
        <h2>填空模式</h2>
        <p>填写不完整的成语，三级难度可选，连续答对有加成！</p>
        <span class="mode-tag">益智练习</span>
      </router-link>

      <router-link to="/guess" class="mode-card guess">
        <div class="mode-icon">🧩</div>
        <h2>猜成语</h2>
        <p>根据释义猜成语，从打乱的字库中选出正确的字组成成语。</p>
        <span class="mode-tag">益智趣味</span>
      </router-link>

      <router-link to="/guess-image" class="mode-card picture">
        <div class="mode-icon">🖼️</div>
        <h2>看图猜成语</h2>
        <p>看emoji表情图猜成语，选完第4字自动提交，答对直接跳下一题！</p>
        <span class="mode-tag">趣味挑战</span>
      </router-link>
    </div>

    <div class="stats-tabs">
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'chain' }"
        @click="activeTab = 'chain'"
      >
        🎮 接龙统计
      </button>
      <button 
        class="tab-btn" 
        :class="{ active: activeTab === 'guess' }"
        @click="activeTab = 'guess'"
      >
        🧩 猜成语统计
      </button>
    </div>

    <div class="stats-section" v-if="activeTab === 'chain' && stats">
      <h3 class="stats-title">📊 接龙游戏统计</h3>
      <div class="stats-grid">
        <div class="stat-item">
          <div class="stat-value">{{ stats.total_games || 0 }}</div>
          <div class="stat-label">总对局数</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ stats.total_wins || 0 }}</div>
          <div class="stat-label">胜利次数</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ stats.max_win_streak || 0 }}</div>
          <div class="stat-label">最长连胜</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">{{ stats.max_chain_length || 0 }}</div>
          <div class="stat-label">最长链路</div>
        </div>
      </div>
    </div>

    <div class="stats-section" v-if="activeTab === 'guess' && guessStats">
      <h3 class="stats-title">📊 猜成语统计</h3>
      <div class="stats-grid">
        <div class="stat-item guess">
          <div class="stat-value">{{ guessStats.stats.guess_total_games || 0 }}</div>
          <div class="stat-label">总对局数</div>
        </div>
        <div class="stat-item guess">
          <div class="stat-value">{{ guessStats.stats.guess_total_correct || 0 }}</div>
          <div class="stat-label">答对总数</div>
        </div>
        <div class="stat-item guess">
          <div class="stat-value">{{ guessStats.stats.guess_max_score || 0 }}</div>
          <div class="stat-label">最高得分</div>
        </div>
        <div class="stat-item guess">
          <div class="stat-value">{{ guessStats.stats.guess_max_streak || 0 }}</div>
          <div class="stat-label">最高连胜</div>
        </div>
      </div>
      
      <div v-if="guessStats.recentHistory && guessStats.recentHistory.length > 0" class="recent-section">
        <h4 class="recent-title">🕐 最近记录</h4>
        <div class="recent-list">
          <div 
            v-for="(record, index) in guessStats.recentHistory" 
            :key="index"
            class="recent-item"
          >
            <div class="recent-left">
              <span class="recent-score">{{ record.score }}分</span>
              <span class="recent-detail">
                {{ record.correct_count }}/{{ record.total_rounds }}题
                · {{ getDifficultyLabel(record.difficulty) }}
              </span>
            </div>
            <div class="recent-right">
              <span class="recent-time">{{ formatDate(record.created_at) }}</span>
            </div>
          </div>
        </div>
        <router-link to="/guess-history" class="view-more">
          查看全部记录 →
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { getStats, getGuessStats } from '../api'

const stats = ref(null)
const guessStats = ref(null)
const activeTab = ref('chain')

const heroChars = computed(() => {
  const chars = ['龙', '飞', '凤', '舞', '文', '学', '才', '艺']
  return chars.map((char, i) => ({
    id: i,
    char,
    style: {
      left: `${10 + i * 11}%`,
      top: `${15 + Math.sin(i) * 20}%`,
      animationDelay: `${i * 0.5}s`,
      fontSize: `${1.2 + Math.random() * 0.8}rem`
    }
  }))
})

function getDifficultyLabel(difficulty) {
  const map = { easy: '简单', normal: '普通', hard: '困难' }
  return map[difficulty] || '普通'
}

function formatDate(dateStr) {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now - date
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes}分钟前`
  if (hours < 24) return `${hours}小时前`
  if (days < 7) return `${days}天前`
  
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

async function loadAllStats() {
  try {
    const [chainRes, guessRes] = await Promise.all([
      getStats(),
      getGuessStats()
    ])
    if (chainRes.success) stats.value = chainRes.data
    if (guessRes.success) guessStats.value = guessRes.data
  } catch (e) {
    console.error('获取统计失败:', e)
  }
}

onMounted(() => {
  loadAllStats()
})
</script>

<style scoped>
.home {
  max-width: 900px;
  margin: 0 auto;
}

.hero {
  text-align: center;
  padding: 3rem 2rem;
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.12), rgba(118, 75, 162, 0.12));
  border-radius: 20px;
  margin-bottom: 2rem;
}

.dark .hero {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.2), rgba(118, 75, 162, 0.2));
}

.hero-decoration {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
}

.deco-char {
  position: absolute;
  color: rgba(118, 75, 162, 0.15);
  font-weight: 700;
  animation: float 6s ease-in-out infinite;
}

.dark .deco-char {
  color: rgba(167, 139, 250, 0.2);
}

@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-15px) rotate(5deg); }
}

.hero-title {
  font-size: 3.5rem;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 0.5rem;
  position: relative;
}

.hero-subtitle {
  font-size: 1.3rem;
  color: var(--accent-color);
  margin-bottom: 1rem;
  font-weight: 500;
}

.hero-desc {
  color: var(--text-secondary);
  font-size: 1rem;
  line-height: 1.8;
  max-width: 500px;
  margin: 0 auto;
}

.mode-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.mode-card {
  display: block;
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2rem;
  text-decoration: none;
  color: inherit;
  transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
  position: relative;
  overflow: hidden;
  border: 2px solid transparent;
  box-shadow: var(--shadow-sm);
}

.mode-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  border-radius: 16px 16px 0 0;
}

.mode-card.classic::before {
  background: linear-gradient(90deg, #667eea, #764ba2);
}

.mode-card.timed::before {
  background: linear-gradient(90deg, #eb3349, #f45c43);
}

.mode-card.guess::before {
  background: linear-gradient(90deg, #11998e, #38ef7d);
}

.mode-card:hover {
  transform: translateY(-8px);
  box-shadow: var(--shadow-lg);
}

.mode-card.classic:hover {
  border-color: #667eea;
}

.mode-card.timed:hover {
  border-color: #eb3349;
}

.mode-card.guess:hover {
  border-color: #11998e;
}

.mode-card.picture::before {
  background: linear-gradient(90deg, #f093fb, #f5576c);
}

.mode-card.daily::before {
  background: linear-gradient(90deg, #f59e0b, #d97706);
}

.mode-card.fillblank::before {
  background: linear-gradient(90deg, #06b6d4, #0891b2);
}

.mode-card.picture:hover {
  border-color: #f093fb;
}

.mode-card.daily:hover {
  border-color: #f59e0b;
}

.mode-card.fillblank:hover {
  border-color: #06b6d4;
}

.mode-card.picture .mode-tag {
  background: linear-gradient(135deg, rgba(240, 147, 251, 0.15), rgba(245, 87, 108, 0.15));
  color: #f093fb;
}

.dark .mode-card.picture .mode-tag {
  background: linear-gradient(135deg, rgba(240, 147, 251, 0.25), rgba(245, 87, 108, 0.25));
}

.mode-card.daily .mode-tag {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(217, 119, 6, 0.15));
  color: #f59e0b;
}

.dark .mode-card.daily .mode-tag {
  background: linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.25));
}

.mode-card.fillblank .mode-tag {
  background: linear-gradient(135deg, rgba(6, 182, 212, 0.15), rgba(8, 145, 178, 0.15));
  color: #06b6d4;
}

.dark .mode-card.fillblank .mode-tag {
  background: linear-gradient(135deg, rgba(6, 182, 212, 0.25), rgba(8, 145, 178, 0.25));
}

.mode-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.mode-card h2 {
  font-size: 1.5rem;
  color: var(--text-primary);
  margin-bottom: 0.75rem;
}

.mode-card p {
  color: var(--text-secondary);
  line-height: 1.7;
  margin-bottom: 1rem;
}

.mode-tag {
  display: inline-block;
  padding: 0.3rem 1rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 500;
}

.mode-card.classic .mode-tag {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(118, 75, 162, 0.15));
  color: #764ba2;
}

.dark .mode-card.classic .mode-tag {
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.25), rgba(118, 75, 162, 0.25));
}

.mode-card.timed .mode-tag {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.15), rgba(244, 92, 67, 0.15));
  color: #eb3349;
}

.dark .mode-card.timed .mode-tag {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.25), rgba(244, 92, 67, 0.25));
}

.mode-card.guess .mode-tag {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.15), rgba(56, 239, 125, 0.15));
  color: #11998e;
}

.dark .mode-card.guess .mode-tag {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.25), rgba(56, 239, 125, 0.25));
}

.stats-section {
  background: var(--bg-secondary);
  border-radius: 16px;
  padding: 2rem;
  box-shadow: var(--shadow-sm);
}

.stats-title {
  color: var(--text-primary);
  margin-bottom: 1.5rem;
  font-size: 1.2rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 1rem;
}

.stat-item {
  text-align: center;
  padding: 1.2rem 0.5rem;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.08), rgba(118, 75, 162, 0.08));
  border-radius: 12px;
  transition: transform 0.3s;
}

.stat-item:hover {
  transform: scale(1.05);
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.stat-label {
  color: var(--text-secondary);
  font-size: 0.9rem;
  margin-top: 0.3rem;
}

.stats-tabs {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  justify-content: center;
}

.tab-btn {
  padding: 0.75rem 2rem;
  border: 2px solid var(--border-color);
  background: var(--bg-tertiary);
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.tab-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent);
  transition: left 0.5s ease;
}

.dark .tab-btn::before {
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
}

.tab-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--border-hover);
  background: var(--card-bg-hover);
  color: var(--text-primary);
}

.tab-btn:hover::before {
  left: 100%;
}

.tab-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: transparent;
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.45);
  transform: translateY(-3px) scale(1.02);
  padding-right: 2.5rem;
}

.tab-btn.active::after {
  content: '✓';
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  font-size: 0.9rem;
  opacity: 0.9;
  animation: checkIn 0.3s ease-out;
}

@keyframes checkIn {
  from {
    opacity: 0;
    transform: translateY(-50%) scale(0.5);
  }
  to {
    opacity: 0.9;
    transform: translateY(-50%) scale(1);
  }
}

.stat-item.guess .stat-value {
  background: linear-gradient(135deg, #11998e, #38ef7d);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.recent-section {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px dashed var(--border-color);
}

.recent-title {
  color: var(--text-primary);
  font-size: 1.1rem;
  margin-bottom: 1rem;
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.recent-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.08), rgba(56, 239, 125, 0.08));
  border-radius: 12px;
  transition: all 0.3s;
}

.dark .recent-item {
  background: linear-gradient(135deg, rgba(17, 153, 142, 0.15), rgba(56, 239, 125, 0.15));
}

.recent-item:hover {
  transform: translateX(4px);
  box-shadow: var(--shadow-md);
}

.recent-left {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.recent-score {
  font-size: 1.2rem;
  font-weight: 700;
  background: linear-gradient(135deg, #11998e, #38ef7d);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.recent-detail {
  font-size: 0.85rem;
  color: var(--text-secondary);
}

.recent-time {
  font-size: 0.85rem;
  color: var(--text-muted);
}

.view-more {
  display: block;
  text-align: center;
  margin-top: 1rem;
  color: #11998e;
  text-decoration: none;
  font-weight: 600;
  font-size: 0.95rem;
  transition: all 0.3s;
}

.view-more:hover {
  color: #0e8377;
  transform: translateX(4px);
}

@media (max-width: 600px) {
  .stats-tabs {
    flex-direction: column;
  }
  
  .tab-btn {
    width: 100%;
  }
}
</style>
