<template>
  <div class="page">
    <!-- Status Bar Spacer -->
    <div class="status-spacer"></div>

    <!-- Hero Header -->
    <div class="hero">
      <div class="hero-bg">
        <div class="hero-circle c1"></div>
        <div class="hero-circle c2"></div>
        <div class="hero-circle c3"></div>
      </div>
      <div class="hero-content">
        <div class="hero-greeting">
          <span class="greeting-text">{{ greeting }}</span>
          <span class="greeting-wave">{{ store.todayProgress === 4 ? '🏆' : '✨' }}</span>
        </div>
        <div class="hero-stats">
          <div class="stat-chip" v-if="store.streak > 0">
            <span>🔥</span>
            <span class="stat-chip-text">{{ store.streak }}天连续</span>
          </div>
          <div class="stat-chip">
            <span>📊</span>
            <span class="stat-chip-text">{{ store.totalRecords }}次练习</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Today Progress Card -->
    <div class="section">
      <div class="progress-card" :class="{ complete: store.todayProgress === 4 }">
        <div class="progress-card-header">
          <div class="progress-card-title">今日训练</div>
          <div class="progress-card-pct">{{ store.todayProgress }}/4</div>
        </div>
        <div class="progress-bar" style="margin:12px 0">
          <div class="fill" :style="{ width: (store.todayProgress / 4 * 100) + '%' }"></div>
        </div>
        <div v-if="store.todayProgress === 4" class="complete-text">
          🎉 全部完成，太棒了！
        </div>
        <div v-else class="progress-hint">
          {{ store.todayProgress === 0 ? '开始今天的第一个训练吧' : `还剩 ${4 - store.todayProgress} 个训练` }}
        </div>
      </div>
    </div>

    <!-- Training Grid -->
    <div class="section">
      <div class="section-header">
        <span class="section-title">训练项目</span>
      </div>
      <div class="train-grid">
        <div
          class="train-card"
          v-for="(item, idx) in trainItems"
          :key="item.type"
          :class="{ completed: store.todayTypes.has(item.type) }"
          :style="{ animationDelay: (idx * 0.08) + 's' }"
          @click="$router.push(item.route)"
        >
          <div class="train-card-icon" :class="'icon-' + item.type">
            {{ item.icon }}
          </div>
          <div class="train-card-name">{{ item.name }}</div>
          <div class="train-card-status" v-if="store.todayTypes.has(item.type)">
            <svg class="check-icon" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="10" fill="var(--success)"/>
              <path d="M6 10l3 3 5-6" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            已完成
          </div>
          <div class="train-card-desc" v-else>{{ item.desc }}</div>
        </div>
      </div>
    </div>

    <!-- Tip Card -->
    <div class="section">
      <div class="tip-card">
        <div class="tip-card-icon">💡</div>
        <div class="tip-card-content">
          <div class="tip-card-title">每日小贴士</div>
          <div class="tip-card-text">{{ todayTip }}</div>
        </div>
      </div>
    </div>

    <!-- Week Overview -->
    <div class="section" v-if="weekData.length > 0">
      <div class="section-header">
        <span class="section-title">本周概览</span>
      </div>
      <div class="week-card card">
        <div class="week-row">
          <div
            class="week-day"
            v-for="day in weekData"
            :key="day.label"
            :class="{ active: day.count > 0, today: day.isToday }"
          >
            <div class="week-label">{{ day.label }}</div>
            <div class="week-count">{{ day.count }}</div>
          </div>
        </div>
      </div>
    </div>

    <div style="height: 20px;"></div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAppStore } from '../stores/app'

const store = useAppStore()

const trainItems = [
  { type: 'summarize', icon: '⏱️', name: '一分钟提炼', desc: '提炼核心要点', route: '/summarize' },
  { type: 'speech', icon: '🎤', name: '镜子演讲', desc: '模拟真实演讲', route: '/speech' },
  { type: 'rebuttal', icon: '📝', name: '反驳笔记', desc: '组织逻辑反驳', route: '/rebuttal' },
  { type: 'review', icon: '🔊', name: '语音复盘', desc: '审视表达习惯', route: '/review' },
]

const tips = [
  '演讲时用笔做道具，可以帮助强调重点、缓解紧张',
  '表达前先在脑中列 3 个要点，然后逐一展开',
  '遇到质疑时不要急于反驳，先理解对方的核心诉求',
  '用停顿代替"然后""那个"等口头禅，会更有气场',
  '好的表达 = 让对方用最短时间理解你的核心观点',
  '每天复盘 3 分钟，比练 1 小时更有效',
  '说话时放慢 10% 的语速，听众会觉得你更自信',
  '反驳前先肯定对方合理的部分，再提出不同意见',
]

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了，注意休息'
  if (h < 12) return '早上好，新的一天'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好，继续加油'
  return '晚上好'
})

const todayTip = computed(() => {
  const d = new Date().getDate()
  return tips[d % tips.length]
})

const weekData = computed(() => {
  const days = ['一', '二', '三', '四', '五', '六', '日']
  const today = new Date()
  const todayDow = today.getDay() || 7
  const result = []
  for (let i = 1; i <= 7; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - (todayDow - i))
    const dStr = d.toISOString().split('T')[0]
    const cal = store.calendar[dStr]
    result.push({
      label: days[i - 1],
      count: cal ? cal.count : 0,
      isToday: dStr === today.toISOString().split('T')[0],
    })
  }
  return result
})
</script>

<style scoped>
.status-spacer {
  height: var(--safe-top);
}

/* Hero Section */
.hero {
  position: relative;
  padding: 20px 20px 28px;
  overflow: hidden;
}

.hero-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #4338CA 0%, #6C5CE7 40%, #A29BFE 100%);
}

.hero-circle {
  position: absolute;
  border-radius: 50%;
  opacity: 0.12;
  background: white;
}

.hero-circle.c1 { width: 180px; height: 180px; top: -60px; right: -40px; }
.hero-circle.c2 { width: 100px; height: 100px; bottom: -20px; left: -20px; }
.hero-circle.c3 { width: 60px; height: 60px; top: 30px; left: 40%; }

.hero-content {
  position: relative;
  z-index: 1;
}

.hero-greeting {
  display: flex;
  align-items: center;
  gap: 8px;
}

.greeting-text {
  font-size: 26px;
  font-weight: 800;
  color: white;
  letter-spacing: -0.5px;
}

.greeting-wave { font-size: 24px; }

.hero-stats {
  display: flex;
  gap: 10px;
  margin-top: 14px;
}

.stat-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(255,255,255,0.18);
  backdrop-filter: blur(8px);
  padding: 6px 14px;
  border-radius: var(--radius-full);
  font-size: 13px;
  color: rgba(255,255,255,0.95);
  font-weight: 500;
}

/* Sections */
.section {
  padding: 0 16px;
  margin-bottom: 4px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0 10px;
}

.section-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
  letter-spacing: -0.3px;
}

/* Progress Card */
.progress-card {
  background: var(--card);
  border-radius: var(--radius-lg);
  padding: 20px;
  box-shadow: var(--shadow);
}

.progress-card.complete {
  background: linear-gradient(135deg, #F0FDF4, #DCFCE7);
  border: 1px solid #BBF7D0;
}

.progress-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.progress-card-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
}

.progress-card-pct {
  font-size: 28px;
  font-weight: 800;
  color: var(--primary);
  line-height: 1;
}

.progress-card.complete .progress-card-pct { color: var(--success); }

.complete-text {
  text-align: center;
  color: var(--success);
  font-weight: 600;
  font-size: 14px;
  margin-top: 4px;
}

.progress-hint {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 4px;
}

/* Training Grid */
.train-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.train-card {
  background: var(--card);
  border-radius: var(--radius);
  padding: 20px 14px 18px;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.23, 1, 0.32, 1);
  text-align: center;
  position: relative;
  overflow: hidden;
  animation: fadeInUp 0.4s cubic-bezier(0.23, 1, 0.32, 1) both;
}

.train-card::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 50% 0%, rgba(108,92,231,0.06) 0%, transparent 70%);
  pointer-events: none;
}

.train-card:active {
  transform: scale(0.95);
}

.train-card.completed {
  border: 1.5px solid var(--success);
  background: #FAFFFE;
}

.train-card.completed::after { display: none; }

.train-card-icon {
  width: 52px;
  height: 52px;
  margin: 0 auto 10px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26px;
}

.icon-summarize { background: linear-gradient(135deg, #EEF2FF, #E0E7FF); }
.icon-speech { background: linear-gradient(135deg, #FFF1F2, #FFE4E6); }
.icon-rebuttal { background: linear-gradient(135deg, #F0FDF4, #DCFCE7); }
.icon-review { background: linear-gradient(135deg, #FFF7ED, #FFEDD5); }

.train-card-name {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 6px;
  color: var(--text);
}

.train-card-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--success);
  font-weight: 600;
}

.check-icon { width: 14px; height: 14px; }

.train-card-desc {
  font-size: 12px;
  color: var(--text-muted);
}

/* Tip Card */
.tip-card {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  background: linear-gradient(135deg, #FFFBEB, #FEF3C7);
  border: 1px solid #FDE68A;
  border-radius: var(--radius);
  padding: 16px 18px;
}

.tip-card-icon { font-size: 24px; flex-shrink: 0; margin-top: 1px; }
.tip-card-title { font-size: 12px; font-weight: 700; color: #92400E; margin-bottom: 4px; }
.tip-card-text { font-size: 14px; color: #78350F; line-height: 1.7; }

/* Week Card */
.week-card { padding: 16px; }

.week-row {
  display: flex;
  justify-content: space-between;
  gap: 4px;
}

.week-day {
  flex: 1;
  text-align: center;
  padding: 10px 0;
  border-radius: var(--radius-sm);
  transition: all 0.2s;
}

.week-day.active { background: var(--primary-bg); }

.week-day.today {
  background: var(--primary-bg);
  border: 1.5px solid var(--primary-light);
}

.week-day.today.active {
  background: linear-gradient(135deg, var(--primary), var(--primary-dark));
  border: none;
}

.week-day.today.active .week-label,
.week-day.today.active .week-count { color: white; }

.week-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.week-count {
  font-size: 18px;
  font-weight: 800;
  color: var(--text-muted);
}

.week-day.active .week-count { color: var(--primary); }
.week-day.active .week-label { color: var(--primary); font-weight: 600; }
</style>
