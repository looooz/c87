import { createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Library from '../views/Library.vue'
import Favorites from '../views/Favorites.vue'
import Mistakes from '../views/Mistakes.vue'
import History from '../views/History.vue'
import Game from '../views/Game.vue'
import GuessIdiom from '../views/GuessIdiom.vue'
import GuessHistory from '../views/GuessHistory.vue'
import GuessImage from '../views/GuessImage.vue'
import DailyChallenge from '../views/DailyChallenge.vue'
import FillBlank from '../views/FillBlank.vue'
import Settings from '../views/Settings.vue'

const routes = [
  { path: '/', component: Home },
  { path: '/library', component: Library },
  { path: '/favorites', component: Favorites },
  { path: '/mistakes', component: Mistakes },
  { path: '/history', component: History },
  { path: '/game/:mode', component: Game, props: true },
  { path: '/guess', component: GuessIdiom },
  { path: '/guess-history', component: GuessHistory },
  { path: '/guess-image', component: GuessImage },
  { path: '/daily-challenge', component: DailyChallenge },
  { path: '/fill-blank', component: FillBlank },
  { path: '/settings', component: Settings }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
