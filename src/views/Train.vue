<template>
  <div class="page">
    <div class="navbar">
      <div class="navbar-title">训练项目</div>
    </div>

    <div class="train-list">
      <div
        class="train-item"
        v-for="(item, idx) in trainItems"
        :key="item.type"
        :style="{ animationDelay: (idx * 0.06) + 's' }"
        @click="$router.push(item.route)"
      >
        <div class="train-item-icon" :class="'icon-' + item.type">
          {{ item.icon }}
        </div>
        <div class="train-item-content">
          <div class="train-item-name">{{ item.name }}</div>
          <div class="train-item-desc">{{ item.desc }}</div>
        </div>
        <div class="train-item-right">
          <div class="train-item-score" v-if="getLatestScore(item.type)">
            {{ getLatestScore(item.type) }}分
          </div>
          <svg class="arrow-icon" viewBox="0 0 20 20" fill="none">
            <path d="M7 4l6 6-6 6" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>
    </div>

    <!-- Guide Card -->
    <div class="guide-card card">
      <div class="card-title">📖 练习指南</div>
      <div class="guide-item" v-for="(g, i) in guides" :key="i">
        <div class="guide-num">{{ i + 1 }}</div>
        <div class="guide-text">{{ g }}</div>
      </div>
    </div>

    <div style="height: 24px;"></div>
  </div>
</template>

<script setup>
import { useAppStore } from '../stores/app'

const store = useAppStore()

const trainItems = [
  { type: 'summarize', icon: '⏱️', name: '一分钟提炼', desc: '用一分钟讲清核心要点，训练抓取关键信息的能力', route: '/summarize' },
  { type: 'speech', icon: '🎤', name: '镜子演讲', desc: '对着镜头模拟演讲，提升气场和条理性', route: '/speech' },
  { type: 'rebuttal', icon: '📝', name: '反驳笔记', desc: '记录不同意见，从三个角度构思反驳', route: '/rebuttal' },
  { type: 'review', icon: '🔊', name: '语音复盘', desc: '录音回放标记问题，有意识修正表达习惯', route: '/review' },
]

const guides = [
  '每天完成 4 个训练，每个仅需 1-3 分钟',
  '练习后认真自评，数据会自动记录分析',
  '坚持一个月，你会明显感受到变化',
]

function getLatestScore(type) {
  const record = store.todayRecords.find(r => r.type === type)
  if (!record) return null
  if (type === 'summarize') return record.totalScore ? Math.round(record.totalScore / 12 * 100) : null
  if (type === 'speech') return record.compositeScore ? Math.round(record.compositeScore / 5 * 100) : null
  if (type === 'rebuttal') return record.rating ? Math.round(record.rating / 5 * 100) : null
  if (type === 'review') {
    const count = record.problemTags ? record.problemTags.length : 0
    return Math.max(0, 100 - count * 10)
  }
  return null
}
</script>

<style scoped>
.train-list {
  padding: 8px 16px 4px;
}

.train-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  background: var(--card);
  border-radius: var(--radius);
  margin-bottom: 10px;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: all 0.2s;
  animation: fadeInUp 0.4s cubic-bezier(0.23, 1, 0.32, 1) both;
}

.train-item:active {
  transform: scale(0.98);
  opacity: 0.9;
}

.train-item-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}

.icon-summarize { background: linear-gradient(135deg, #EEF2FF, #E0E7FF); }
.icon-speech { background: linear-gradient(135deg, #FFF1F2, #FFE4E6); }
.icon-rebuttal { background: linear-gradient(135deg, #F0FDF4, #DCFCE7); }
.icon-review { background: linear-gradient(135deg, #FFF7ED, #FFEDD5); }

.train-item-content { flex: 1; min-width: 0; }

.train-item-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--text);
  margin-bottom: 3px;
}

.train-item-desc {
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.train-item-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.train-item-score {
  font-size: 13px;
  color: var(--primary);
  font-weight: 700;
  background: var(--primary-bg);
  padding: 4px 10px;
  border-radius: var(--radius-full);
}

.arrow-icon { width: 16px; height: 16px; }

.guide-card {
  background: linear-gradient(135deg, #F0FDF4, #DCFCE7);
  border: 1px solid #BBF7D0;
}

.guide-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #166534;
  line-height: 1.6;
}

.guide-item:last-child { margin-bottom: 0; }

.guide-num {
  width: 24px;
  height: 24px;
  background: #22C55E;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  flex-shrink: 0;
}
</style>
