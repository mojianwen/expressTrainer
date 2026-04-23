<template>
  <div class="page">
    <div class="navbar">
      <button class="navbar-back" @click="cleanupAndBack">← 返回</button>
      <div class="navbar-title">🎤 镜子演讲</div>
    </div>

    <!-- Step 1: Select Topic -->
    <div v-if="step === 1" class="fade-in">
      <div class="card">
        <div class="card-title">🎯 选择演讲主题</div>
        <div class="topic-list">
          <div class="topic-item" v-for="(t, i) in topics" :key="i" @click="selectTopic(t)">
            <div class="topic-icon">{{ t.icon }}</div>
            <div class="topic-info">
              <div class="topic-name">{{ t.name }}</div>
              <div class="topic-desc">{{ t.example }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">✏️ 自定义主题</div>
        <van-field v-model="customTopic" placeholder="输入你的演讲主题..." />
        <div class="setting-row">
          <span class="setting-label">演讲时长</span>
          <van-radio-group v-model="duration" direction="horizontal">
            <van-radio :name="60">1分钟</van-radio>
            <van-radio :name="180">3分钟</van-radio>
            <van-radio :name="300">5分钟</van-radio>
          </van-radio-group>
        </div>
        <button class="btn-primary" style="margin-top:12px" @click="useCustomTopic" :disabled="!customTopic.trim()">
          开始演讲
        </button>
      </div>
    </div>

    <!-- Step 2: Prepare Outline -->
    <div v-if="step === 2" class="fade-in">
      <div class="card">
        <div class="card-title">📝 演讲大纲（选填）</div>
        <div class="outline-tip">💡 建议：列出 3-5 个要点即可，不要写成逐字稿</div>
        <div class="outline-structure">
          <div class="outline-section">
            <div class="outline-label">开场白</div>
            <van-field v-model="outline[0]" placeholder="用一句话吸引注意力..." />
          </div>
          <div class="outline-section">
            <div class="outline-label">要点 1</div>
            <van-field v-model="outline[1]" placeholder="核心观点/数据..." />
          </div>
          <div class="outline-section">
            <div class="outline-label">要点 2</div>
            <van-field v-model="outline[2]" placeholder="支撑论据/案例..." />
          </div>
          <div class="outline-section">
            <div class="outline-label">要点 3</div>
            <van-field v-model="outline[3]" placeholder="进一步论证..." />
          </div>
          <div class="outline-section">
            <div class="outline-label">总结 & 行动号召</div>
            <van-field v-model="outline[4]" placeholder="一句话总结核心..." />
          </div>
        </div>
        <div style="display:flex;gap:12px;margin-top:16px">
          <button class="btn-outline" style="flex:1" @click="skipOutline">跳过</button>
          <button class="btn-primary" style="flex:1" @click="startSpeech">开始演讲 →</button>
        </div>
      </div>
    </div>

    <!-- Step 3: Recording -->
    <div v-if="step === 3" class="fade-in">
      <div class="speech-record">
        <div class="speech-topic">{{ selectedTopic }}</div>
        <div class="timer-display" :class="{ warning: timeLeft <= 15 }">
          {{ formatTime(timeLeft) }}
        </div>
        <div class="progress-bar" style="height:5px">
          <div class="fill" :style="{ width: ((duration - timeLeft) / duration * 100) + '%' }"></div>
        </div>

        <!-- Camera Preview -->
        <div class="camera-area" v-if="cameraAvailable">
          <video ref="videoEl" autoplay playsinline muted></video>
          <div class="camera-overlay">
            <span class="recording-dot"></span> 录制中
          </div>
          <div class="speech-hint" v-if="hintIndex < hints.length">
            💡 {{ hints[hintIndex] }}
          </div>
        </div>
        <div class="camera-placeholder" v-else>
          <div class="mic-icon">🎙️</div>
          <div class="recording-status">
            <span class="recording-dot"></span> 录音中
          </div>
        </div>

        <div class="speech-actions">
          <button class="btn-outline" @click="togglePause">
            {{ isPaused ? '▶ 继续' : '⏸ 暂停' }}
          </button>
          <button class="btn-primary" style="flex:1" @click="finishSpeech">
            {{ timeLeft <= 0 ? '查看结果' : '结束演讲' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Step 4: Self Evaluation -->
    <div v-if="step === 4" class="fade-in">
      <div class="card">
        <div class="card-title">📊 演讲评分</div>
        <div class="eval-intro">为你的演讲表现打分（1-5星）</div>

        <div class="star-eval" v-for="item in starItems" :key="item.key">
          <div class="star-label">{{ item.icon }} {{ item.label }}</div>
          <div class="star-row">
            <span
              v-for="s in 5"
              :key="s"
              class="star"
              :class="{ filled: starScores[item.key] >= s }"
              @click="starScores[item.key] = s"
            >★</span>
          </div>
        </div>

        <button class="btn-primary" style="margin-top:20px" @click="saveResult">保存记录</button>
      </div>
    </div>

    <!-- Step 5: Result -->
    <div v-if="step === 5" class="fade-in">
      <div class="card result-card">
        <div class="result-icon">{{ composite >= 4 ? '🌟' : composite >= 3 ? '✅' : '💪' }}</div>
        <div class="result-title">
          {{ composite >= 4 ? '表现出色！' : composite >= 3 ? '继续努力' : '有进步空间' }}
        </div>
        <div class="result-score">{{ composite.toFixed(1) }} / 5.0</div>

        <div class="score-breakdown">
          <div class="score-row" v-for="item in starItems" :key="item.key">
            <span>{{ item.icon }} {{ item.label }}</span>
            <span>{{ starScores[item.key] }} ★</span>
          </div>
        </div>

        <div class="result-actions">
          <button class="btn-outline" @click="reset">再来一次</button>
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
const selectedTopic = ref('')
const customTopic = ref('')
const duration = ref(180)
const outline = ref(['', '', '', '', ''])
const isPaused = ref(false)
const timeLeft = ref(180)
const cameraAvailable = ref(false)
const videoEl = ref(null)
const starScores = ref({ logic: 3, presence: 3, structure: 3, body: 3 })
let timer = null
let mediaStream = null

const topics = [
  { icon: '🏢', name: '工作汇报', example: '"向领导汇报我们的数字化转型方案"', topic: '向领导汇报你的工作成果' },
  { icon: '📊', name: '方案路演', example: '"向客户介绍产品定价策略"', topic: '向客户展示你的方案' },
  { icon: '🎯', name: '目标规划', example: '"向团队同步 Q2 季度工作计划"', topic: '向团队讲述你的计划' },
  { icon: '🎲', name: '随机挑战', example: '"3 分钟说服投资人投资你的咖啡店"', topic: '说服投资人投资你的创业项目' },
]

const hints = [
  '注意与镜头的眼神接触',
  '适当使用手势强调重点',
  '适当停顿，不要赶',
  '这段可以更有力',
  '保持微笑',
  '站直身体',
  '语速不要太快',
  '结尾要有号召力',
]

const hintIndex = ref(0)

const starItems = [
  { key: 'logic', icon: '🧠', label: '逻辑性' },
  { key: 'presence', icon: '✨', label: '气场' },
  { key: 'structure', icon: '📋', label: '条理性' },
  { key: 'body', icon: '🤸', label: '肢体语言' },
]

const composite = computed(() => {
  const s = starScores.value
  return (s.logic * 0.3 + s.structure * 0.25 + s.presence * 0.25 + s.body * 0.2)
})

function selectTopic(t) {
  selectedTopic.value = t.topic
  step.value = 2
}

function useCustomTopic() {
  if (!customTopic.value.trim()) return
  selectedTopic.value = customTopic.value
  step.value = 2
}

function skipOutline() {
  startSpeech()
}

async function startSpeech() {
  step.value = 3
  timeLeft.value = duration.value
  isPaused.value = false
  hintIndex.value = 0

  // Try camera
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true })
    cameraAvailable.value = true
    setTimeout(() => {
      if (videoEl.value && mediaStream) {
        videoEl.value.srcObject = mediaStream
      }
    }, 100)
  } catch (e) {
    cameraAvailable.value = false
    // Try audio only
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (e2) {
      console.warn('Media not available')
    }
  }

  // Timer
  timer = setInterval(() => {
    if (!isPaused.value) {
      timeLeft.value--
      // Rotate hints every 10 seconds
      if ((duration.value - timeLeft.value) % 10 === 0) {
        hintIndex.value = Math.min(hintIndex.value + 1, hints.length - 1)
      }
      if (timeLeft.value <= 0) {
        clearInterval(timer)
      }
    }
  }, 1000)
}

function togglePause() {
  isPaused.value = !isPaused.value
}

function finishSpeech() {
  clearInterval(timer)
  stopMedia()
  step.value = 4
}

function stopMedia() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop())
    mediaStream = null
  }
}

function cleanupAndBack() {
  clearInterval(timer)
  stopMedia()
  // Use replace to avoid being stuck
  window.history.length > 1 ? window.history.back() : null
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

async function saveResult() {
  const today = new Date().toISOString().split('T')[0]
  await addRecord({
    type: 'speech',
    date: today,
    topic: selectedTopic.value,
    duration: duration.value - timeLeft.value,
    targetDuration: duration.value,
    logic: starScores.value.logic,
    presence: starScores.value.presence,
    structure: starScores.value.structure,
    body: starScores.value.body,
    compositeScore: Math.round(composite.value * 10) / 10,
  })
  await store.refresh()
  step.value = 5
  showSuccessToast('记录已保存')
}

function reset() {
  step.value = 1
  selectedTopic.value = ''
  customTopic.value = ''
  outline.value = ['', '', '', '', '']
  starScores.value = { logic: 3, presence: 3, structure: 3, body: 3 }
  timeLeft.value = 180
}

onUnmounted(() => {
  clearInterval(timer)
  stopMedia()
})
</script>

<style scoped>
.topic-list { display: flex; flex-direction: column; gap: 10px; }

.topic-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s;
}

.topic-item:active { background: #F1F5F9; }
.topic-icon { font-size: 28px; }
.topic-name { font-size: 14px; font-weight: 600; }
.topic-desc { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 0;
}

.setting-label { font-size: 14px; font-weight: 600; }

.outline-tip {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 16px;
  padding: 8px 12px;
  background: #F1F5F9;
  border-radius: 8px;
}

.outline-section { margin-bottom: 8px; }
.outline-label { font-size: 13px; font-weight: 600; color: var(--text-secondary); margin-bottom: 4px; }

.speech-record { text-align: center; padding: 20px; }

.speech-topic {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  margin-bottom: 12px;
}

.timer-display {
  font-size: 48px;
  font-weight: 800;
  color: var(--primary);
  font-variant-numeric: tabular-nums;
}

.timer-display.warning { color: var(--danger); animation: pulse 0.5s ease infinite; }

.camera-area {
  position: relative;
  width: 100%;
  max-width: 320px;
  margin: 16px auto;
  border-radius: 16px;
  overflow: hidden;
  background: #000;
  aspect-ratio: 3/4;
}

.camera-area video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scaleX(-1);
}

.camera-overlay {
  position: absolute;
  top: 12px;
  left: 12px;
  background: rgba(0,0,0,0.6);
  color: white;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.speech-hint {
  position: absolute;
  bottom: 12px;
  left: 12px;
  right: 12px;
  background: rgba(0,0,0,0.7);
  color: white;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
}

.camera-placeholder {
  width: 160px;
  height: 160px;
  margin: 20px auto;
  background: linear-gradient(135deg, #EEF2FF, #E0E7FF);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.mic-icon { font-size: 40px; }

.speech-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.eval-intro { font-size: 13px; color: var(--text-muted); margin-bottom: 20px; }

.star-eval {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

.star-eval:last-of-type { border-bottom: none; }

.star-label { font-size: 14px; font-weight: 600; margin-bottom: 8px; }
.star-row { display: flex; gap: 4px; }

.star {
  font-size: 28px;
  color: #E2E8F0;
  cursor: pointer;
  transition: all 0.15s;
}

.star.filled { color: #FBBF24; }

.result-card { text-align: center; padding: 24px; }
.result-icon { font-size: 48px; }
.result-title { font-size: 22px; font-weight: 800; margin: 8px 0; }
.result-score { font-size: 36px; font-weight: 800; color: var(--primary); margin-bottom: 16px; }

.score-breakdown {
  text-align: left;
  border-top: 1px solid var(--border);
  padding-top: 16px;
  margin-bottom: 20px;
}

.score-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  font-size: 14px;
  color: var(--text-secondary);
}

.result-actions { display: flex; gap: 12px; }
</style>
