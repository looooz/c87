<template>
  <div id="app">
    <header class="header">
      <div class="header-content">
        <h1>成语接龙</h1>
        <div class="header-actions">
          <router-link to="/settings" class="settings-btn" title="设置">
            ⚙️
          </router-link>
          <button class="theme-toggle" @click="toggleTheme" :title="currentTheme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'">
            {{ currentTheme === 'dark' ? '☀️' : '🌙' }}
          </button>
        </div>
      </div>
      <nav class="nav">
        <router-link to="/">首页</router-link>
        <router-link to="/daily-challenge">每日挑战</router-link>
        <router-link to="/game/classic">经典模式</router-link>
        <router-link to="/game/timed">限时模式</router-link>
        <router-link to="/fill-blank">填空模式</router-link>
        <router-link to="/guess">猜成语</router-link>
        <router-link to="/library">成语库</router-link>
        <router-link to="/favorites">收藏</router-link>
        <router-link to="/mistakes">错题本</router-link>
      </nav>
    </header>
    <main class="main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'

const currentTheme = ref('default')

const themeBackgrounds = {
  'default': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'gufeng': 'linear-gradient(135deg, #d4a574 0%, #8b4513 100%)',
  'dark': 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
  'fresh': 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
}

function toggleTheme() {
  if (currentTheme.value === 'dark') {
    currentTheme.value = 'default'
  } else {
    currentTheme.value = 'dark'
  }
}

function applyTheme() {
  const html = document.documentElement
  html.classList.remove('dark', 'theme-gufeng', 'theme-fresh')

  if (currentTheme.value === 'dark') {
    html.classList.add('dark')
  } else if (currentTheme.value === 'gufeng') {
    html.classList.add('theme-gufeng')
  } else if (currentTheme.value === 'fresh') {
    html.classList.add('theme-fresh')
  }

  document.body.style.background = themeBackgrounds[currentTheme.value] || themeBackgrounds.default
}

watch(currentTheme, (newVal) => {
  localStorage.setItem('theme', newVal)
  applyTheme()
})

onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme && ['default', 'gufeng', 'dark', 'fresh'].includes(savedTheme)) {
    currentTheme.value = savedTheme
  } else if (savedTheme === 'dark') {
    currentTheme.value = 'dark'
  } else if (savedTheme === 'light') {
    currentTheme.value = 'default'
  } else {
    currentTheme.value = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'default'
  }
  applyTheme()
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
}

#app {
  min-height: 100vh;
}

.header {
  background: var(--bg-secondary);
  padding: 1rem 2rem;
  box-shadow: var(--shadow-md);
  backdrop-filter: blur(10px);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.settings-btn {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  background: var(--bg-tertiary);
  color: var(--text-primary);
  cursor: pointer;
  font-size: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  box-shadow: var(--shadow-sm);
  text-decoration: none;
}

.settings-btn:hover {
  transform: scale(1.1) rotate(30deg);
  box-shadow: var(--shadow-md);
  background: var(--border-color);
}

.header h1 {
  color: var(--accent-color);
  font-size: 2rem;
  margin: 0;
}

.theme-toggle {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  background: var(--bg-tertiary);
  color: var(--text-primary);
  cursor: pointer;
  font-size: 1.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  box-shadow: var(--shadow-sm);
}

.theme-toggle:hover {
  transform: scale(1.1) rotate(15deg);
  box-shadow: var(--shadow-md);
  background: var(--border-color);
}

.theme-toggle:active {
  transform: scale(0.95);
}

.nav {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.nav a {
  color: var(--text-secondary);
  text-decoration: none;
  padding: 0.5rem 1rem;
  border-radius: 5px;
  transition: all 0.3s;
}

.nav a:hover,
.nav a.router-link-active {
  background: var(--accent-color);
  color: white;
}

.main {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}

.dark .header {
  background: rgba(30, 41, 59, 0.95);
}
</style>
