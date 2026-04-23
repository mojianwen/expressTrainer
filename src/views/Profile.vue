<template>
  <div class="page">
    <div class="navbar">
      <div class="navbar-title">我的</div>
    </div>

    <!-- Profile Header -->
    <div class="profile-hero">
      <div class="profile-hero-bg"></div>
      <div class="profile-hero-content">
        <div class="profile-avatar">
          <span>🎯</span>
        </div>
        <div class="profile-name">表达力训练者</div>
        <div class="profile-stat-line">
          已坚持 <strong>{{ store.streak }}</strong> 天 · 累计 <strong>{{ store.totalRecords }}</strong> 次练习
        </div>
        <!-- Quick Stats -->
        <div class="profile-quick-stats">
          <div class="qs-item">
            <div class="qs-value">{{ store.todayCount }}</div>
            <div class="qs-label">今日</div>
          </div>
          <div class="qs-divider"></div>
          <div class="qs-item">
            <div class="qs-value">{{ store.streak }}</div>
            <div class="qs-label">连续</div>
          </div>
          <div class="qs-divider"></div>
          <div class="qs-item">
            <div class="qs-value">{{ store.totalRecords }}</div>
            <div class="qs-label">累计</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Achievements -->
    <div class="section">
      <div class="section-title">🏆 成就徽章</div>
      <div class="badge-scroll">
        <div class="badge-item" v-for="badge in badges" :key="badge.name"
          :class="{ unlocked: badge.unlocked }">
          <div class="badge-icon">{{ badge.unlocked ? badge.icon : '🔒' }}</div>
          <div class="badge-name">{{ badge.name }}</div>
          <div class="badge-desc" v-if="badge.unlocked">{{ badge.desc }}</div>
        </div>
      </div>
    </div>

    <!-- Menu List -->
    <div class="section">
      <div class="section-title">⚙️ 设置</div>
      <div class="menu-card card" style="padding:0;overflow:hidden;">
        <div class="menu-item" @click="exportData">
          <div class="menu-item-left">
            <span class="menu-icon">📤</span>
            <span>导出练习记录</span>
          </div>
          <svg class="arrow-icon" viewBox="0 0 20 20" fill="none">
            <path d="M7 4l6 6-6 6" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="menu-divider"></div>
        <div class="menu-item danger" @click="showClearConfirm = true">
          <div class="menu-item-left">
            <span class="menu-icon">🗑️</span>
            <span>清除所有数据</span>
          </div>
          <svg class="arrow-icon" viewBox="0 0 20 20" fill="none">
            <path d="M7 4l6 6-6 6" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      </div>

      <div class="menu-card card" style="padding:0;overflow:hidden;margin-top:10px;">
        <div class="menu-item">
          <div class="menu-item-left">
            <span class="menu-icon">📱</span>
            <span>版本</span>
          </div>
          <span class="menu-value">v1.0.0</span>
        </div>
        <div class="menu-divider"></div>
        <div class="menu-item">
          <div class="menu-item-left">
            <span class="menu-icon">💡</span>
            <span>关于</span>
          </div>
          <span class="menu-value-desc">将表达力拆解为可量化的训练</span>
        </div>
      </div>
    </div>

    <!-- Clear Confirm -->
    <van-dialog
      v-model:show="showClearConfirm"
      title="确认清除"
      message="将删除所有练习记录和设置，此操作不可恢复"
      show-cancel-button
      @confirm="clearAllData"
      confirm-button-text="确认清除"
      confirm-button-color="#EF4444"
    />

    <div style="height: 24px;"></div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { showToast, showSuccessToast } from 'vant'
import { useAppStore } from '../stores/app'
import { getRecords } from '../db'

const store = useAppStore()
const showClearConfirm = ref(false)

const badges = computed(() => {
  const total = store.totalRecords
  const streak = store.streak
  return [
    { name: '初次练习', icon: '🌱', desc: '完成第一次练习', unlocked: total >= 1 },
    { name: '坚持不懈', icon: '🔥', desc: '连续打卡 7 天', unlocked: streak >= 7 },
    { name: '表达达人', icon: '⚡', desc: '累计练习 30 次', unlocked: total >= 30 },
    { name: '月度冠军', icon: '🥇', desc: '连续打卡 30 天', unlocked: streak >= 30 },
    { name: '百炼成钢', icon: '💎', desc: '累计练习 100 次', unlocked: total >= 100 },
    { name: '习惯养成', icon: '🏅', desc: '连续打卡 14 天', unlocked: streak >= 14 },
  ]
})

async function exportData() {
  try {
    const records = await getRecords()
    const json = JSON.stringify(records, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `表达力训练_${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    showSuccessToast('导出成功')
  } catch (e) {
    showToast('导出失败')
  }
}

async function clearAllData() {
  try {
    const request = indexedDB.deleteDatabase('ExpressTrainer')
    request.onsuccess = () => {
      showSuccessToast('已清除所有数据')
      setTimeout(() => location.reload(), 1000)
    }
    request.onerror = () => showToast('清除失败')
  } catch (e) {
    showToast('清除失败')
  }
}
</script>

<style scoped>
.profile-hero {
  position: relative;
  margin: 8px 16px 0;
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.profile-hero-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #4338CA 0%, #6C5CE7 50%, #A29BFE 100%);
}

.profile-hero-content {
  position: relative;
  z-index: 1;
  padding: 28px 24px 24px;
  text-align: center;
}

.profile-avatar {
  width: 72px;
  height: 72px;
  margin: 0 auto 12px;
  background: rgba(255,255,255,0.2);
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  backdrop-filter: blur(8px);
  border: 2px solid rgba(255,255,255,0.25);
}

.profile-name {
  font-size: 20px;
  font-weight: 700;
  color: white;
  margin-bottom: 6px;
}

.profile-stat-line {
  font-size: 13px;
  color: rgba(255,255,255,0.75);
}

.profile-stat-line strong {
  color: white;
  font-weight: 700;
}

.profile-quick-stats {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  margin-top: 20px;
  background: rgba(255,255,255,0.12);
  border-radius: var(--radius);
  padding: 14px 0;
}

.qs-item { flex: 1; text-align: center; }
.qs-value { font-size: 22px; font-weight: 800; color: white; }
.qs-label { font-size: 11px; color: rgba(255,255,255,0.7); margin-top: 2px; }
.qs-divider { width: 1px; height: 32px; background: rgba(255,255,255,0.15); }

.section {
  padding: 0 16px;
}

.section-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text);
  padding: 20px 0 12px;
  letter-spacing: -0.2px;
}

.badge-scroll {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.badge-item {
  text-align: center;
  padding: 14px 8px;
  border-radius: var(--radius);
  background: var(--card);
  box-shadow: var(--shadow-sm);
  opacity: 0.45;
  transition: all 0.3s;
}

.badge-item.unlocked {
  opacity: 1;
  border: 1.5px solid #FDE68A;
  background: #FFFBEB;
  box-shadow: var(--shadow);
}

.badge-icon { font-size: 28px; }
.badge-name { font-size: 11px; font-weight: 600; margin-top: 4px; color: var(--text-secondary); }
.badge-desc { font-size: 10px; color: var(--text-muted); margin-top: 2px; }

.menu-card .menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 18px;
  cursor: pointer;
  transition: background 0.15s;
}

.menu-card .menu-item:active { background: var(--bg); }
.menu-card .menu-item.danger .menu-item-left { color: var(--danger); }

.menu-item-left {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 15px;
  font-weight: 500;
  color: var(--text);
}

.menu-icon { font-size: 18px; }

.menu-value {
  font-size: 14px;
  color: var(--text-muted);
}

.menu-value-desc {
  font-size: 12px;
  color: var(--text-muted);
}

.menu-divider {
  height: 0.5px;
  background: var(--border);
  margin: 0 18px;
}

.arrow-icon { width: 16px; height: 16px; }
</style>
