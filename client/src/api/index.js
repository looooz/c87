import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

api.interceptors.response.use(
  response => response.data,
  error => {
    console.error('API请求失败:', error)
    return Promise.reject(error)
  }
)

export function getAllIdioms(page = 1, limit = 20, search = '') {
  return api.get('/idioms', { params: { page, limit, search } })
}

export function getIdiomById(id) {
  return api.get(`/idioms/${id}`)
}

export function searchIdiom(text) {
  return api.get(`/idioms/search/${encodeURIComponent(text)}`)
}

export function startGame(mode = 'classic', usePinyin = false) {
  return api.get('/game/start', { params: { mode, usePinyin } })
}

export function playGame(userInput, usedIds, chain, lastChar, usePinyin = false) {
  return api.post('/game/play', { userInput, usedIds, chain, lastChar, usePinyin })
}

export function surrenderGame(chain, mode, duration) {
  return api.post('/game/surrender', { chain, mode, duration })
}

export function timeoutGame(chain, mode) {
  return api.post('/game/timeout', { chain, mode })
}

export function getHintCount(char, usePinyin = false, excludeIds = []) {
  return api.get('/hint/count', {
    params: { char, usePinyin, excludeIds: excludeIds.join(',') }
  })
}

export function getHintIdiom(char, usePinyin = false, excludeIds = []) {
  return api.get('/hint/idiom', {
    params: { char, usePinyin, excludeIds: excludeIds.join(',') }
  })
}

export function getFavorites(page = 1, limit = 20) {
  return api.get('/favorites', { params: { page, limit } })
}

export function addFavorite(idiomId) {
  return api.post('/favorites', { idiomId })
}

export function removeFavorite(id) {
  return api.delete(`/favorites/${id}`)
}

export function getMistakes(page = 1, limit = 20) {
  return api.get('/mistakes', { params: { page, limit } })
}

export function addMistake(idiom, expectedChar) {
  return api.post('/mistakes', { idiom, expectedChar })
}

export function removeMistake(id) {
  return api.delete(`/mistakes/${id}`)
}

export function getHistory(page = 1, limit = 10) {
  return api.get('/history', { params: { page, limit } })
}

export function addHistory(mode, result, chainLength, usedIdioms, duration) {
  return api.post('/history', { mode, result, chainLength, usedIdioms, duration })
}

export function getStats() {
  return api.get('/stats')
}

export function getGuessQuestion(difficulty = 'normal') {
  return api.get('/guess/question', { params: { difficulty } })
}

export function verifyGuessAnswer(idiomId, userAnswer) {
  return api.post('/guess/verify', { idiomId, userAnswer })
}

export function getGuessHint(idiomId, type = 'first') {
  return api.get('/guess/hint', { params: { idiomId, type } })
}

export function saveGuessResult(score, correctCount, totalRounds, difficulty, duration, wrongIdioms, maxStreak) {
  return api.post('/guess/result', { score, correctCount, totalRounds, difficulty, duration, wrongIdioms, maxStreak })
}

export function getGuessStats(gameType = 'all') {
  return api.get('/guess/stats', { params: { game_type: gameType } })
}

export function getGuessHistory(page = 1, limit = 10, gameType = 'all') {
  return api.get('/guess/history', { params: { page, limit, game_type: gameType } })
}

export function getGuessImageQuestion(difficulty = 'normal', reset = false) {
  return api.get('/guess-image/question', { params: { difficulty, reset } })
}

export function verifyGuessImageAnswer(idiomId, userAnswer) {
  return api.post('/guess-image/verify', { idiomId, userAnswer })
}

export function getGuessImageHint(idiomId, type = 'first') {
  return api.get('/guess-image/hint', { params: { idiomId, type } })
}

export function saveGuessImageResult(score, correctCount, totalRounds, difficulty, duration, wrongIdioms, maxStreak) {
  return api.post('/guess-image/result', { score, correctCount, totalRounds, difficulty, duration, wrongIdioms, maxStreak })
}

export function getDailyChallengeInfo() {
  return api.get('/daily-challenge/info')
}

export function getDailyChallengeQuestion(index) {
  return api.get(`/daily-challenge/question/${index}`)
}

export function verifyDailyChallengeAnswer(index, userAnswer) {
  return api.post(`/daily-challenge/verify/${index}`, { userAnswer })
}

export function submitDailyChallenge(score, correctCount, duration, answers) {
  return api.post('/daily-challenge/submit', { score, correctCount, duration, answers })
}

export function getDailyChallengeLeaderboard(date) {
  return api.get('/daily-challenge/leaderboard', { params: { date } })
}

export function getDailyChallengeHistory(page = 1, limit = 10) {
  return api.get('/daily-challenge/history', { params: { page, limit } })
}

export function getFillBlankQuestion(difficulty = 'easy') {
  return api.get('/fill-blank/question', { params: { difficulty } })
}

export function verifyFillBlankAnswer(idiomId, userAnswer) {
  return api.post('/fill-blank/verify', { idiomId, userAnswer })
}

export function saveFillBlankResult(score, correctCount, totalRounds, difficulty, duration, wrongIdioms, maxStreak) {
  return api.post('/fill-blank/result', { score, correctCount, totalRounds, difficulty, duration, wrongIdioms, maxStreak })
}

export function getFillBlankStats() {
  return api.get('/fill-blank/stats')
}

export function getBadges() {
  return api.get('/badges')
}
