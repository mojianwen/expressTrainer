import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getStats, getRecordsByDate, getRecords } from '../db'

export const useAppStore = defineStore('app', () => {
  const stats = ref(null)
  const todayRecords = ref([])
  const loading = ref(false)

  const streak = computed(() => stats.value?.streak || 0)
  const totalRecords = computed(() => stats.value?.totalRecords || 0)
  const todayCount = computed(() => stats.value?.todayCount || 0)
  const todayTypes = computed(() => stats.value?.todayTypes || new Set())
  const todayProgress = computed(() => {
    const types = ['summarize', 'speech', 'rebuttal', 'review']
    return types.filter(t => todayTypes.value.has(t)).length
  })
  const calendar = computed(() => stats.value?.calendar || {})
  const avgScores = computed(() => stats.value?.avgScores || {})
  const problemCounts = computed(() => stats.value?.problemCounts || {})
  const trend = computed(() => stats.value?.trend || [])

  async function refresh() {
    loading.value = true
    try {
      stats.value = await getStats()
      const today = new Date().toISOString().split('T')[0]
      todayRecords.value = await getRecordsByDate(today)
    } finally {
      loading.value = false
    }
  }

  async function loadAllRecords() {
    return await getRecords()
  }

  return {
    stats, todayRecords, loading,
    streak, totalRecords, todayCount, todayTypes, todayProgress,
    calendar, avgScores, problemCounts, trend,
    refresh, loadAllRecords,
  }
})
