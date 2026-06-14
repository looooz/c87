<template>
  <div id="app">
    <header class="header">
      <div class="header-content">
        <h1>成语接龙</h1>
        <button class="theme-toggle" @click="toggleTheme" :title="isDark ? '切换到亮色模式' : '切换到暗色模式'">
          {{ isDark ? '☀️' : '🌙' }}
        </button>
      </div>
      <nav class="nav">
        <router-link to="/">首页</router-link>
        <router-link to="/library">成语库</router-link>
        <router-link to="/favorites">我的收藏</router-link>
        <router-link to="/mistakes">错题本</router-link>
        <router-link to="/history">接龙记录</router-link>
        <router-link to="/guess-history">猜成语记录</router-link>
      </nav>
    </header>
    <main class="main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'

const isDark = ref(false)

function toggleTheme() {
  isDark.value = !isDark.value
}

function applyTheme() {
  if (isDark.value) {
    document.documentElement.classList.add('dark')
    document.body.style.background = 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)'
  } else {
    document.documentElement.classList.remove('dark')
    document.body.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
  }
}

watch(isDark, (newVal) => {
  localStorage.setItem('theme', newVal ? 'dark' : 'light')
  applyTheme()
})

onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme === 'dark') {
    isDark.value = true
  } else if (savedTheme === 'light') {
    isDark.value = false
  } else {
    isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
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
