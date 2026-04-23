<template>
  <div class="page">
    <div class="navbar">
      <button class="navbar-back" @click="cleanupAndBack">← 返回</button>
      <div class="navbar-title">🔊 语音复盘</div>
    </div>

    <!-- Step 1: Choose Topic -->
    <div v-if="step === 1" class="fade-in">
      <div class="card">
        <div class="card-title">🎤 今天复盘什么？</div>
        <div class="topic-list">
          <div class="topic-item" v-for="(t, i) in reviewTopics" :key="i" @click="selectReviewTopic(t)">
            <div class="topic-icon">{{ t.icon }}</div>
            <div class="topic-info">
              <div class="topic-name">{{ t.name }}</div>
              <div class="topic-desc">{{ t.desc }}</div>
              <div class="topic-prompts">
                <div v-for="(p, j) in t.prompts" :key="j" class="prompt-pill">{{ p }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Step 2: Recording -->
    <div v-if="step === 2" class="fade-in">
      <div class="record-card">
        <div class="record-topic">{{ selectedTopicName }}</div>

        <div class="record-prompts" v-if="selectedPrompts.length">
          <div v-for="(p, i) in selectedPrompts" :key="i" class="record-prompt">{{ p }}</div>
        </div>

        <div class="timer-display" :class="{ warning: recordTime >= 165 }">
          {{ formatTime(recordTime) }}
        </div>
        <div class="record-target">建议时长 3:00</div>

        <div class="progress-bar" style="height:5px;margin:12px 0">
          <div class="fill" :style="{ width: Math.min(recordTime / 180 * 100, 100) + '%' }"></div>
        </div>

        <div class="waveform-area">
          <div class="waveform-bars">
            <div v-for="i in 24" :key="i" class="wave-bar"
              :style="{ animationDelay: (i * 0.04) + 's', height: isRecording ? (15 + Math.random() * 55) + 'px' : '3px' }">
            </div>
          </div>
        </div>

        <div class="record-status">
          <span class="recording-dot" v-if="isRecording"></span>
          <span>{{ isRecording ? '录音中...' : recordTime > 0 ? '已暂停' : '准备开始' }}</span>
        </div>

        <div class="record-actions">
          <button v-if="!isRecording && recordTime === 0" class="btn-primary pulse" @click="startRecording">
            🎙️ 开始录音
          </button>
          <template v-else>
            <button class="btn-outline" @click="toggleRecording">
              {{ isRecording ? '⏸ 暂停' : '▶ 继续' }}
            </button>
            <button class="btn-primary" style="flex:1" @click="finishRecording">
              结束录音
            </button>
          </template>
        </div>
      </div>
    </div>

    <!-- Step 3: Playback & Mark Problems -->
    <div v-if="step === 3" class="fade-in">
      <div class="card">
        <div class="card-title">🎧 回放并标记问题</div>
        <div class="playback-info">总时长：{{ formatTime(recordTime) }}</div>

        <!-- Audio Playback -->
        <div class="audio-player" v-if="audioUrl">
          <audio ref="audioEl" :src="audioUrl" @timeupdate="onTimeUpdate" @ended="onPlaybackEnd"></audio>
          <div class="player-controls">
            <button class="play-btn" @click="togglePlayback">
              {{ isPlaying ? '⏸' : '▶' }}
            </button>
            <div class="player-progress" @click="seekAudio($event)">
              <div class="player-fill" :style="{ width: playbackProgress + '%' }"></div>
              <div class="player-thumb" :style="{ left: playbackProgress + '%' }"></div>
            </div>
            <span class="player-time">{{ formatTime(currentPlayTime) }}</span>
          </div>
        </div>

        <div class="no-audio" v-else>
          <div>⚠️ 音频录制不可用，请直接标记问题</div>
        </div>

        <!-- Quick Tags -->
        <div class="card-title" style="margin-top:20px">🏷️ 快捷标记（点击即可标记当前时间点）</div>
        <div class="quick-tags">
          <button
            v-for="tag in quickTagOptions"
            :key="tag.type"
            class="quick-tag"
            :class="'tag-' + tag.color"
            @click="addQuickTag(tag)"
          >
            {{ tag.icon }} {{ tag.type }}
          </button>
        </div>

        <!-- Marked Problems -->
        <div class="card-title" style="margin-top:20px">
          📋 已标记问题（{{ problemTags.length }}/3+）
        </div>

        <div class="problem-list" v-if="problemTags.length > 0">
          <div v-for="(p, i) in problemTags" :key="i" class="problem-item">
            <div class="problem-left">
              <span class="problem-time">{{ formatTime(p.time) }}</span>
              <span :class="['problem-type', 'pt-' + p.color]">{{ p.icon }} {{ p.type }}</span>
            </div>
            <van-icon name="cross" class="problem-remove" @click="problemTags.splice(i, 1)" />
          </div>
        </div>
        <div class="no-problems" v-else>
          至少标记 3 个问题，请回放录音时标记发现的问题
        </div>

        <button class="btn-primary" style="margin-top:16px"
          :disabled="problemTags.length < 3"
          @click="step = 4">
          设定改进目标 →
        </button>
      </div>
    </div>

    <!-- Step 4: Set Improvement Goals -->
    <div v-if="step === 4" class="fade-in">
      <div class="card">
        <div class="card-title">🎯 本次改进目标</div>

        <div class="problem-summary">
          <div class="summary-title">本次发现的问题：</div>
          <div class="summary-stats">
            <div v-for="(count, type) in problemStats" :key="type" class="stat-item">
              {{ getTagIcon(type) }} {{ type }}：{{ count }} 次
            </div>
          </div>
        </div>

        <div class="goals-label">📌 下次练习重点改进：</div>
        <div class="goal-list">
          <van-checkbox v-model="goals.reduceFlaws">减少口头禅的使用</van-checkbox>
          <van-checkbox v-model="goals.thinkFirst">讲话前先想好逻辑线</van-checkbox>
          <van-checkbox v-model="goals.pauseInstead">用停顿代替"嗯/啊"</van-checkbox>
          <van-checkbox v-model="goals.slowDown">放慢语速，保持节奏</van-checkbox>
          <van-checkbox v-model="goals.focusPoint">每段只讲一个核心观点</van-checkbox>
        </div>

        <div class="system-suggestion" v-if="topProblem">
          💡 建议：{{ topProblem }}出现频率较高，建议重点关注
        </div>

        <button class="btn-primary" style="margin-top:16px" @click="saveResult">保存复盘记录</button>
      </div>
    </div>

    <!-- Step 5: Done -->
    <div v-if="step === 5" class="fade-in">
      <div class="card result-card">
        <div class="result-icon">✅</div>
        <div class="result-title">复盘完成！</div>
        <div class="result-detail">
          发现 {{ problemTags.length }} 个问题，已设定改进目标。<br>
          坚持每日复盘，表达会越来越流畅！
        </div>
        <div class="result-actions">
          <button class="btn-outline" @click="reset">再复盘一次</button>
          <button class="btn-primary" style="flex:1" @click="$router.replace('/home')">返回首页</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { showSuccessToast } from 'vant'
import { addRecord } from '../../db'
import { useAppStore } from '../../stores/app'

const store = useAppStore()
const step = ref(1)
const selectedTopicName = ref('')
const selectedPrompts = ref([])
const isRecording = ref(false)
const recordTime = ref(0)
const audioUrl = ref(null)
const audioEl = ref(null)
const isPlaying = ref(false)
const currentPlayTime = ref(0)
const problemTags = ref([])
const goals = ref({
  reduceFlaws: true,
  thinkFirst: false,
  pauseInstead: false,
  slowDown: false,
  focusPoint: false,
})

let recordTimer = null
let mediaRecorder = null
let audioChunks = []

const reviewTopics = [
  {
    icon: '📊', name: '今日工作总结',
    desc: '回顾今天完成了什么、遇到了什么问题',
    prompts: ['今天完成了什么？', '遇到了什么问题？', '怎么解决的？明天怎么改进？'],
  },
  {
    icon: '🤔', name: '沟通场景回顾',
    desc: '回顾今天某次对话，如果重来会怎么说',
    prompts: ['当时的情况是什么？', '我当时是怎么说的？', '如果重来，怎样表达更好？'],
  },
  {
    icon: '🎯', name: '自由话题',
    desc: '说说你最近在关注的任何事情',
    prompts: ['我对什么感兴趣？', '为什么这件事重要？', '我的观点是什么？'],
  },
]

const quickTagOptions = [
  { type: '口头禅', icon: '🗣️', color: 'red' },
  { type: '卡壳', icon: '⏸️', color: 'yellow' },
  { type: '重复', icon: '🔁', color: 'blue' },
  { type: '嗯/啊', icon: '🤷', color: 'purple' },
  { type: '语速快', icon: '⚡', color: 'orange' },
  { type: '语速慢', icon: '🐌', color: 'green' },
  { type: '逻辑乱', icon: '🌀', color: 'pink' },
  { type: '跑题', icon: '↗️', color: 'gray' },
]

const problemStats = computed(() => {
  const stats = {}
  problemTags.value.forEach(p => {
    stats[p.type] = (stats[p.type] || 0) + 1
  })
  return stats
})

const topProblem = computed(() => {
  const stats = problemStats.value
  const entries = Object.entries(stats)
  if (entries.length === 0) return null
  entries.sort((a, b) => b[1] - a[1])
  return entries[0][0]
})

const playbackProgress = computed(() => {
  if (!audioEl.value || !audioEl.value.duration) return 0
  return (currentPlayTime.value / audioEl.value.duration) * 100
})

function selectReviewTopic(t) {
  selectedTopicName.value = t.name
  selectedPrompts.value = t.prompts
  step.value = 2
}

async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    mediaRecorder = new MediaRecorder(stream)
    audioChunks = []

    mediaRecorder.ondataavailable = (e) => audioChunks.push(e.data)
    mediaRecorder.onstop = () => {
      const blob = new Blob(audioChunks, { type: 'audio/webm' })
      audioUrl.value = URL.createObjectURL(blob)
      stream.getTracks().forEach(t => t.stop())
    }

    mediaRecorder.start()
    isRecording.value = true

    recordTimer = setInterval(() => {
      if (isRecording.value) {
        recordTime.value++
        if (recordTime.value >= 300) { // Max 5 min
          finishRecording()
        }
      }
    }, 1000)
  } catch (e) {
    console.warn('Audio recording not available')
    showSuccessToast('音频不可用，已跳过录音')
    finishRecording()
  }
}

function toggleRecording() {
  isRecording.value = !isRecording.value
}

function finishRecording() {
  clearInterval(recordTimer)
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop()
  }
  isRecording.value = false
  step.value = 3
}

function addQuickTag(tag) {
  const time = audioEl.value ? Math.floor(audioEl.value.currentTime) : recordTime.value
  problemTags.value.push({
    time,
    type: tag.type,
    icon: tag.icon,
    color: tag.color,
  })
}

function togglePlayback() {
  if (!audioEl.value) return
  if (isPlaying.value) {
    audioEl.value.pause()
  } else {
    audioEl.value.play()
  }
  isPlaying.value = !isPlaying.value
}

function onTimeUpdate() {
  if (audioEl.value) {
    currentPlayTime.value = audioEl.value.currentTime
  }
}

function onPlaybackEnd() {
  isPlaying.value = false
}

function seekAudio(e) {
  if (!audioEl.value) return
  const rect = e.currentTarget.getBoundingClientRect()
  const pct = (e.clientX - rect.left) / rect.width
  audioEl.value.currentTime = pct * audioEl.value.duration
}

function getTagIcon(type) {
  const tag = quickTagOptions.find(t => t.type === type)
  return tag ? tag.icon : '📌'
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function cleanupAndBack() {
  clearInterval(recordTimer)
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop()
  }
  window.history.length > 1 ? window.history.back() : null
}

async function saveResult() {
  const today = new Date().toISOString().split('T')[0]
  await addRecord({
    type: 'review',
    date: today,
    topic: selectedTopicName.value,
    duration: recordTime.value,
    problemTags: problemTags.value,
    problemStats: problemStats.value,
    goals: Object.entries(goals.value).filter(([, v]) => v).map(([k]) => k),
  })
  await store.refresh()
  step.value = 5
  showSuccessToast('复盘记录已保存')
}

function reset() {
  step.value = 1
  selectedTopicName.value = ''
  selectedPrompts.value = []
  recordTime.value = 0
  audioUrl.value = null
  isPlaying.value = false
  currentPlayTime.value = 0
  problemTags.value = []
  goals.value = { reduceFlaws: true, thinkFirst: false, pauseInstead: false, slowDown: false, focusPoint: false }
}

onUnmounted(() => {
  clearInterval(recordTimer)
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop()
  }
  if (audioUrl.value) URL.revokeObjectURL(audioUrl.value)
})
</script>

<style scoped>
.topic-list { display: flex; flex-direction: column; gap: 10px; }

.topic-item {
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s;
}

.topic-item:active { background: #F1F5F9; }

.topic-icon { font-size: 24px; margin-bottom: 6px; }
.topic-name { font-size: 15px; font-weight: 600; }
.topic-desc { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

.topic-prompts { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 4px; }
.prompt-pill {
  font-size: 11px;
  padding: 3px 8px;
  background: #F1F5F9;
  border-radius: 8px;
  color: var(--text-secondary);
}

.record-card { text-align: center; padding: 24px 20px; }

.record-topic { font-size: 16px; font-weight: 700; margin-bottom: 12px; }

.record-prompts {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-bottom: 16px;
}

.record-prompt {
  font-size: 12px;
  padding: 4px 12px;
  background: #EEF2FF;
  border-radius: 10px;
  color: var(--primary);
}

.timer-display {
  font-size: 52px;
  font-weight: 800;
  color: var(--primary);
  font-variant-numeric: tabular-nums;
}

.timer-display.warning { color: var(--warning); }

.record-target { font-size: 13px; color: var(--text-muted); }

.waveform-area {
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 16px 0;
}

.waveform-bars {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 60px;
}

.wave-bar {
  width: 3px;
  background: var(--primary-light);
  border-radius: 2px;
  transition: height 0.1s;
  animation: wave 0.5s ease-in-out infinite alternate;
}

.wave-bar:nth-child(even) { animation-direction: alternate-reverse; }

@keyframes wave {
  from { height: 4px; }
  to { height: var(--h, 40px); }
}

.record-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  margin: 12px 0;
}

.record-actions { display: flex; gap: 12px; margin-top: 16px; }

.playback-info { font-size: 13px; color: var(--text-secondary); margin-bottom: 16px; }

.audio-player { margin-bottom: 16px; }

.player-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.play-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--primary);
  color: white;
  border: none;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.player-progress {
  flex: 1;
  height: 6px;
  background: var(--border);
  border-radius: 3px;
  position: relative;
  cursor: pointer;
}

.player-fill {
  height: 100%;
  background: var(--primary);
  border-radius: 3px;
}

.player-thumb {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 14px;
  height: 14px;
  background: var(--primary);
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 0 1px 3px rgba(0,0,0,0.2);
}

.player-time { font-size: 12px; color: var(--text-muted); font-variant-numeric: tabular-nums; min-width: 36px; }

.no-audio {
  padding: 12px;
  background: #FFFBEB;
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: #92400E;
  text-align: center;
  margin-bottom: 16px;
}

.quick-tags {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.quick-tag {
  padding: 10px 4px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  background: white;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  text-align: center;
}

.quick-tag:active { transform: scale(0.95); }

.tag-red { color: #DC2626; }
.tag-red:active, .tag-red:hover { border-color: #FCA5A5; background: #FEF2F2; }
.tag-yellow { color: #D97706; }
.tag-blue { color: #2563EB; }
.tag-purple { color: #7C3AED; }
.tag-orange { color: #EA580C; }
.tag-green { color: #16A34A; }
.tag-pink { color: #DB2777; }
.tag-gray { color: #6B7280; }

.problem-list { margin-bottom: 12px; }

.problem-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  margin-bottom: 8px;
}

.problem-left { display: flex; align-items: center; gap: 10px; }
.problem-time { font-size: 13px; font-weight: 700; color: var(--primary); font-variant-numeric: tabular-nums; }
.problem-type { font-size: 13px; }

.problem-remove { font-size: 16px; color: var(--text-muted); cursor: pointer; padding: 4px; }

.no-problems {
  text-align: center;
  padding: 16px;
  color: var(--text-muted);
  font-size: 13px;
  background: #F8FAFC;
  border-radius: var(--radius-sm);
}

.problem-summary {
  background: #FEF2F2;
  border: 1px solid #FECACA;
  border-radius: var(--radius-sm);
  padding: 12px;
  margin-bottom: 16px;
}

.summary-title { font-size: 13px; font-weight: 600; color: #991B1B; margin-bottom: 8px; }
.summary-stats { display: flex; flex-wrap: wrap; gap: 8px; }
.stat-item { font-size: 12px; color: #7F1D1D; background: white; padding: 4px 10px; border-radius: 8px; }

.goals-label { font-size: 14px; font-weight: 600; margin-bottom: 10px; }

.goal-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 16px;
}

.system-suggestion {
  font-size: 13px;
  color: var(--text-secondary);
  padding: 10px;
  background: #EEF2FF;
  border-radius: var(--radius-sm);
  line-height: 1.5;
}

.result-card { text-align: center; padding: 24px; }
.result-icon { font-size: 48px; }
.result-title { font-size: 22px; font-weight: 800; margin: 8px 0; }
.result-detail { font-size: 14px; color: var(--text-secondary); line-height: 1.7; margin-bottom: 20px; }
.result-actions { display: flex; gap: 12px; }
</style>
