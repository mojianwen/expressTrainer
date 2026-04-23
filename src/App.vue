<template>
  <div id="app-root">
    <router-view v-slot="{ Component }">
      <transition :name="transitionName" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
    <!-- Custom Tab Bar -->
    <div class="tab-bar" v-if="showTabbar">
      <div
        class="tab-item"
        v-for="tab in tabs"
        :key="tab.name"
        :class="{ active: activeTab === tab.name }"
        @click="onTabChange(tab.name)"
      >
        <div class="tab-icon">{{ activeTab === tab.name ? tab.activeIcon : tab.icon }}</div>
        <div class="tab-label">{{ tab.label }}</div>
        <div class="tab-badge" v-if="tab.badge">{{ tab.badge }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from './stores/app'

const router = useRouter()
const route = useRoute()
const store = useAppStore()

const activeTab = ref('home')
const transitionName = ref('fade')

const tabs = [
  { name: 'home', label: '今日', icon: '🏠', activeIcon: '🏡' },
  { name: 'train', label: '训练', icon: '📋', activeIcon: '📝' },
  { name: 'stats', label: '数据', icon: '📊', activeIcon: '📈' },
  { name: 'profile', label: '我的', icon: '👤', activeIcon: '😊' },
]

const showTabbar = computed(() => route.meta.tab)

onMounted(async () => {
  await store.refresh()
})

watch(() => route.name, (name) => {
  if (route.meta.tab) {
    activeTab.value = route.meta.tab
  }
}, { immediate: true })

watch(() => route.path, (to, from) => {
  if (!from) return
  const toDepth = to.split('/').length
  const fromDepth = from.split('/').length
  transitionName.value = toDepth > fromDepth ? 'slide-left' : 'slide-right'
})

function onTabChange(name) {
  activeTab.value = name
  router.push({ name: name.charAt(0).toUpperCase() + name.slice(1) })
}
</script>

<style>
#app-root {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

/* Page Transitions */
.slide-left-enter-active,
.slide-left-leave-active,
.slide-right-enter-active,
.slide-right-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: absolute;
  inset: 0;
}

.slide-left-enter-from { transform: translateX(100%); opacity: 0.8; }
.slide-left-leave-to { transform: translateX(-30%); opacity: 0.7; }
.slide-right-enter-from { transform: translateX(-100%); opacity: 0.8; }
.slide-right-leave-to { transform: translateX(30%); opacity: 0.7; }

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* Custom Tab Bar */
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 430px;
  height: calc(var(--tabbar-height) + var(--safe-bottom));
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(24px) saturate(200%);
  -webkit-backdrop-filter: blur(24px) saturate(200%);
  border-top: 0.5px solid rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: flex-start;
  justify-content: space-around;
  padding-top: 6px;
  padding-bottom: var(--safe-bottom);
  z-index: 999;
}

.tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  height: 44px;
  cursor: pointer;
  position: relative;
  transition: all 0.2s;
  -webkit-tap-highlight-color: transparent;
}

.tab-item:active { transform: scale(0.9); }

.tab-icon {
  font-size: 22px;
  margin-bottom: 1px;
  transition: transform 0.2s;
}

.tab-item.active .tab-icon { transform: scale(1.15) translateY(-1px); }

.tab-label {
  font-size: 10px;
  font-weight: 500;
  color: var(--text-muted);
  letter-spacing: 0.3px;
  transition: color 0.2s;
}

.tab-item.active .tab-label {
  color: var(--primary);
  font-weight: 600;
}

.tab-badge {
  position: absolute;
  top: 0;
  right: 50%;
  transform: translateX(18px);
  min-width: 16px;
  height: 16px;
  background: var(--danger);
  color: white;
  font-size: 10px;
  font-weight: 700;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
}
</style>
