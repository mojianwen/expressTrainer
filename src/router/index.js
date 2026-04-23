import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/home' },
  {
    path: '/home',
    name: 'Home',
    component: () => import('../views/Home.vue'),
    meta: { tab: 'home', title: '今日训练' },
  },
  {
    path: '/train',
    name: 'Train',
    component: () => import('../views/Train.vue'),
    meta: { tab: 'train', title: '训练' },
  },
  {
    path: '/stats',
    name: 'Stats',
    component: () => import('../views/Stats.vue'),
    meta: { tab: 'stats', title: '数据中心' },
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('../views/Profile.vue'),
    meta: { tab: 'profile', title: '我的' },
  },
  // Training modules
  {
    path: '/summarize',
    name: 'Summarize',
    component: () => import('../views/train/Summarize.vue'),
    meta: { title: '一分钟提炼' },
  },
  {
    path: '/speech',
    name: 'Speech',
    component: () => import('../views/train/Speech.vue'),
    meta: { title: '镜子演讲' },
  },
  {
    path: '/rebuttal',
    name: 'Rebuttal',
    component: () => import('../views/train/Rebuttal.vue'),
    meta: { title: '反驳笔记' },
  },
  {
    path: '/review',
    name: 'Review',
    component: () => import('../views/train/Review.vue'),
    meta: { title: '语音复盘' },
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router
