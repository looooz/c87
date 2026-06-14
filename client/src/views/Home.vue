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
    </div>

    <div class="stats-section" v-if="stats">
      <h3 class="stats-title">📊 游戏统计</h3>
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
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { getStats } from '../api'

const stats = ref(null)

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

onMounted(async () => {
  try {
    const res = await getStats()
    if (res.success) stats.value = res.data
  } catch (e) {
    console.error('获取统计失败:', e)
  }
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
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.15), rgba(118, 75, 162, 0.15));
  border-radius: 20px;
  margin-bottom: 2rem;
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
  color: rgba(118, 75, 162, 0.1);
  font-weight: 700;
  animation: float 6s ease-in-out infinite;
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
  color: #764ba2;
  margin-bottom: 1rem;
  font-weight: 500;
}

.hero-desc {
  color: #666;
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
  background: white;
  border-radius: 16px;
  padding: 2rem;
  text-decoration: none;
  color: inherit;
  transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
  position: relative;
  overflow: hidden;
  border: 2px solid transparent;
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

.mode-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 20px 60px rgba(118, 75, 162, 0.25);
}

.mode-card.classic:hover {
  border-color: #667eea;
}

.mode-card.timed:hover {
  border-color: #eb3349;
}

.mode-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.mode-card h2 {
  font-size: 1.5rem;
  color: #333;
  margin-bottom: 0.75rem;
}

.mode-card p {
  color: #666;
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

.mode-card.timed .mode-tag {
  background: linear-gradient(135deg, rgba(235, 51, 73, 0.15), rgba(244, 92, 67, 0.15));
  color: #eb3349;
}

.stats-section {
  background: white;
  border-radius: 16px;
  padding: 2rem;
}

.stats-title {
  color: #333;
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
  color: #888;
  font-size: 0.9rem;
  margin-top: 0.3rem;
}
</style>
