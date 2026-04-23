<template>
  <div class="page">
    <div class="navbar">
      <div class="navbar-title">📊 数据中心</div>
    </div>

    <div v-if="store.totalRecords === 0" class="empty-state">
      <div class="icon">📊</div>
      <div class="text">还没有练习记录<br>完成第一次训练后这里会展示数据</div>
    </div>

    <template v-else>
      <!-- Radar Chart -->
      <div class="card">
        <div class="card-title">🎯 能力雷达</div>
        <div class="chart-container">
          <Radar :data="radarData" :options="radarOptions" />
        </div>
        <div class="radar-legend">
          <div v-for="item in radarLegend" :key="item.key" class="legend-item">
            <span class="legend-dot" :style="{ background: item.color }"></span>
            <span>{{ item.label }}：{{ store.avgScores[item.key] || 0 }}分</span>
          </div>
        </div>
      </div>

      <!-- Calendar -->
      <div class="card">
        <div class="card-title">📅 练习日历（近90天）</div>
        <div class="calendar-grid">
          <div v-for="(data, date) in last30Days" :key="date" class="cal-day"
            :class="getCalClass(data.count)"
            :title="`${date}: ${data.count}次练习`">
          </div>
        </div>
        <div class="cal-legend">
          <div class="cal-legend-item"><div class="cal-box c0"></div>未练习</div>
          <div class="cal-legend-item"><div class="cal-box c1"></div>1次</div>
          <div class="cal-legend-item"><div class="cal-box c2"></div>2次</div>
          <div class="cal-legend-item"><div class="cal-box c3"></div>3次</div>
          <div class="cal-legend-item"><div class="cal-box c4"></div>4次</div>
        </div>
      </div>

      <!-- Trend Chart -->
      <div class="card" v-if="store.trend.length > 1">
        <div class="card-title">📈 进步趋势（近30天）</div>
        <div class="chart-container trend-chart">
          <Line :data="trendData" :options="trendOptions" />
        </div>
      </div>

      <!-- Problem Stats -->
      <div class="card" v-if="Object.keys(store.problemCounts).length > 0">
        <div class="card-title">🔍 高频问题 Top</div>
        <div class="problem-bar-list">
          <div v-for="(count, type) in sortedProblems" :key="type" class="problem-bar-item">
            <div class="problem-bar-label">
              <span>{{ getTagIcon(type) }} {{ type }}</span>
              <span class="problem-bar-count">{{ count }} 次</span>
            </div>
            <div class="problem-bar-bg">
              <div class="problem-bar-fill" :style="{ width: (count / maxProblemCount * 100) + '%' }"></div>
            </div>
          </div>
        </div>
        <div class="problem-tip" v-if="topProblemType">
          💡 「{{ topProblemType }}」是出现最多的问题，重点关注！
        </div>
      </div>

      <!-- Summary Stats -->
      <div class="card">
        <div class="card-title">📋 练习统计</div>
        <div class="stat-grid">
          <div class="stat-box">
            <div class="stat-value">{{ store.totalRecords }}</div>
            <div class="stat-label">累计练习</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">{{ store.streak }}</div>
            <div class="stat-label">连续天数</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">{{ practicedDays }}</div>
            <div class="stat-label">练习天数</div>
          </div>
          <div class="stat-box">
            <div class="stat-value">{{ avgPerDay }}</div>
            <div class="stat-label">日均练习</div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAppStore } from '../stores/app'
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
} from 'chart.js'
import { Radar, Line } from 'vue-chartjs'

ChartJS.register(
  RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend,
  CategoryScale, LinearScale
)

const store = useAppStore()

const radarLegend = [
  { key: 'summarize', label: '信息提炼', color: '#6366F1' },
  { key: 'speech', label: '演讲表达', color: '#8B5CF6' },
  { key: 'rebuttal', label: '逻辑反驳', color: '#EC4899' },
  { key: 'review', label: '表达流畅', color: '#14B8A6' },
]

const radarData = computed(() => ({
  labels: ['信息提炼', '演讲表达', '逻辑反驳', '表达流畅'],
  datasets: [{
    data: [
      store.avgScores.summarize || 0,
      store.avgScores.speech || 0,
      store.avgScores.rebuttal || 0,
      store.avgScores.review || 0,
    ],
    backgroundColor: 'rgba(79, 70, 229, 0.15)',
    borderColor: '#4F46E5',
    borderWidth: 2,
    pointBackgroundColor: ['#6366F1', '#8B5CF6', '#EC4899', '#14B8A6'],
    pointBorderColor: '#fff',
    pointBorderWidth: 2,
    pointRadius: 5,
  }],
}))

const radarOptions = {
  responsive: true,
  maintainAspectRatio: true,
  scales: {
    r: {
      beginAtZero: true,
      max: 100,
      ticks: { stepSize: 20, display: false },
      grid: { color: 'rgba(0,0,0,0.06)' },
      pointLabels: { font: { size: 12, weight: '600' }, color: '#475569' },
    },
  },
  plugins: { legend: { display: false } },
}

const last30Days = computed(() => {
  const days = {}
  for (let i = 29; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dStr = d.toISOString().split('T')[0]
    days[dStr] = store.calendar[dStr] || { count: 0 }
  }
  return days
})

function getCalClass(count) {
  if (count >= 4) return 'c4'
  if (count >= 3) return 'c3'
  if (count >= 2) return 'c2'
  if (count >= 1) return 'c1'
  return 'c0'
}

const trendData = computed(() => ({
  labels: store.trend.map(t => t.date.slice(5)),
  datasets: [{
    label: '综合评分',
    data: store.trend.map(t => t.score),
    borderColor: '#4F46E5',
    backgroundColor: 'rgba(79, 70, 229, 0.1)',
    fill: true,
    tension: 0.4,
    pointRadius: 3,
    pointBackgroundColor: '#4F46E5',
  }],
}))

const trendOptions = {
  responsive: true,
  maintainAspectRatio: true,
  scales: {
    x: {
      grid: { display: false },
      ticks: { font: { size: 10 }, maxRotation: 0, maxTicksLimit: 8 },
    },
    y: {
      beginAtZero: true,
      max: 100,
      grid: { color: 'rgba(0,0,0,0.04)' },
      ticks: { font: { size: 10 } },
    },
  },
  plugins: { legend: { display: false } },
}

const tagIcons = {
  '口头禅': '🗣️', '卡壳': '⏸️', '重复': '🔁', '嗯/啊': '🤷',
  '语速快': '⚡', '语速慢': '🐌', '逻辑乱': '🌀', '跑题': '↗️',
}

function getTagIcon(type) { return tagIcons[type] || '📌' }

const sortedProblems = computed(() => {
  const entries = Object.entries(store.problemCounts).sort((a, b) => b[1] - a[1])
  return Object.fromEntries(entries)
})

const maxProblemCount = computed(() => {
  const vals = Object.values(store.problemCounts)
  return vals.length > 0 ? Math.max(...vals) : 1
})

const topProblemType = computed(() => {
  const entries = Object.entries(store.problemCounts).sort((a, b) => b[1] - a[1])
  return entries.length > 0 ? entries[0][0] : null
})

const practicedDays = computed(() => Object.keys(store.calendar).filter(k => store.calendar[k].count > 0).length)
const avgPerDay = computed(() => practicedDays.value > 0 ? (store.totalRecords / practicedDays.value).toFixed(1) : '0')
</script>

<style scoped>
.chart-container {
  width: 100%;
  max-width: 300px;
  margin: 0 auto;
}

.trend-chart {
  max-width: 100%;
}

.radar-legend {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  margin-top: 12px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

.legend-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(15, 1fr);
  gap: 3px;
}

.cal-day {
  aspect-ratio: 1;
  border-radius: 3px;
  transition: all 0.2s;
}

.cal-day.c0 { background: #F1F5F9; }
.cal-day.c1 { background: #C7D2FE; }
.cal-day.c2 { background: #818CF8; }
.cal-day.c3 { background: #6366F1; }
.cal-day.c4 { background: #4338CA; }

.cal-legend {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 10px;
}

.cal-legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  color: var(--text-muted);
}

.cal-box {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.problem-bar-list { margin-bottom: 12px; }

.problem-bar-item { margin-bottom: 10px; }

.problem-bar-label {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  margin-bottom: 4px;
}

.problem-bar-count { color: var(--text-muted); font-weight: 600; }

.problem-bar-bg {
  height: 8px;
  background: #F1F5F9;
  border-radius: 4px;
  overflow: hidden;
}

.problem-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #F87171, #EF4444);
  border-radius: 4px;
  transition: width 0.4s ease;
}

.problem-tip {
  font-size: 13px;
  color: var(--text-secondary);
  padding: 10px;
  background: #FEF2F2;
  border-radius: var(--radius-sm);
}

.stat-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.stat-box {
  text-align: center;
  padding: 16px;
  background: #F8FAFC;
  border-radius: var(--radius-sm);
}

.stat-value {
  font-size: 28px;
  font-weight: 800;
  color: var(--primary);
}

.stat-label {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 4px;
}
</style>
