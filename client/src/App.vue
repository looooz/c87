<template>
  <div id="app">
    <header class="header">
      <h1>成语接龙</h1>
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
  background: rgba(255, 255, 255, 0.95);
  padding: 1rem 2rem;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.header h1 {
  color: #764ba2;
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

.nav {
  display: flex;
  gap: 1.5rem;
  flex-wrap: wrap;
}

.nav a {
  color: #666;
  text-decoration: none;
  padding: 0.5rem 1rem;
  border-radius: 5px;
  transition: all 0.3s;
}

.nav a:hover,
.nav a.router-link-active {
  background: #764ba2;
  color: white;
}

.main {
  padding: 2rem;
  max-width: 1200px;
  margin: 0 auto;
}
</style>
