<template>
  <div class="page">
    <div class="navbar">
      <button class="navbar-back" @click="$router.back()">← 返回</button>
      <div class="navbar-title">⏱️ 一分钟提炼</div>
    </div>

    <!-- Step 1: Select Material -->
    <div v-if="step === 1" class="fade-in">
      <div class="card">
        <div class="card-title">📰 选择练习素材</div>
        <div class="material-list">
          <div
            class="material-item"
            v-for="(m, i) in materials"
            :key="i"
            @click="selectMaterial(m)"
          >
            <div class="material-tag">
              <span :class="['tag', m.diff === 1 ? 'tag-easy' : m.diff === 2 ? 'tag-medium' : 'tag-hard']">
                {{ m.diff === 1 ? '简单' : m.diff === 2 ? '中等' : '挑战' }}
              </span>
              <span class="tag tag-sm tag-category">{{ m.category }}</span>
            </div>
            <div class="material-title">{{ m.title }}</div>
            <div class="material-preview">{{ m.content.slice(0, 60) }}...</div>
            <div class="material-meta">{{ m.wordCount }} 字</div>
          </div>
        </div>
      </div>

      <div class="card custom-input">
        <div class="card-title">✏️ 自定义素材</div>
        <van-field
          v-model="customText"
          type="textarea"
          placeholder="粘贴任意文章、对话或新闻内容..."
          rows="4"
          maxlength="2000"
          show-word-limit
        />
        <button class="btn-primary" style="margin-top:12px" @click="useCustom" :disabled="!customText.trim()">
          使用自定义素材
        </button>
      </div>
    </div>

    <!-- Step 2: Read Material -->
    <div v-if="step === 2" class="fade-in">
      <div class="card read-card">
        <div class="read-header">
          <span class="material-title-lg">{{ currentMaterial.title }}</span>
          <span class="tag tag-sm tag-category">{{ currentMaterial.category }}</span>
        </div>
        <div class="read-content">{{ currentMaterial.content }}</div>
        <div class="read-tip">
          ⚠️ 点击「开始提炼」后，素材将不可回看
        </div>
        <button class="btn-primary" @click="startPractice">开始提炼 →</button>
      </div>
    </div>

    <!-- Step 3: Timed Practice -->
    <div v-if="step === 3" class="fade-in">
      <div class="timer-card">
        <div class="timer-display" :class="{ warning: timeLeft <= 10, danger: timeLeft <= 5 }">
          {{ formatTime(timeLeft) }}
        </div>
        <div class="progress-bar" style="height: 6px">
          <div class="fill" :style="{ width: ((60 - timeLeft) / 60 * 100) + '%' }"
            :class="{ 'fill-warning': timeLeft <= 10 }"></div>
        </div>
        <div class="recording-status">
          <span class="recording-dot"></span>
          <span>{{ isRecording ? '正在录制...' : '录制已暂停' }}</span>
        </div>

        <div class="waveform-area">
          <div class="waveform-bars">
            <div v-for="i in 20" :key="i" class="wave-bar"
              :style="{ animationDelay: (i * 0.05) + 's', height: isRecording ? (20 + Math.random() * 60) + 'px' : '4px' }">
            </div>
          </div>
        </div>

        <div class="timer-tips">
          <div class="tip-pill">📌 核心观点</div>
          <div class="tip-pill">📌 关键论据</div>
          <div class="tip-pill">📌 实用价值</div>
        </div>

        <div class="timer-actions">
          <button class="btn-outline" @click="toggleRecording">
            {{ isRecording ? '⏸ 暂停' : '▶ 继续' }}
          </button>
          <button class="btn-primary" @click="finishPractice" style="flex:1">
            {{ timeLeft <= 0 ? '查看结果' : '提前结束' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Step 4: Self Evaluation -->
    <div v-if="step === 4" class="fade-in">
      <div class="card">
        <div class="card-title">📊 自我评价</div>
        <div class="result-summary">
          <div class="result-duration">表达时长：{{ formatTime(60 - timeLeft) }}</div>
          <div class="result-badge" v-if="60 - timeLeft < 20">⏰ 内容偏短，建议下次补充更多要点</div>
          <div class="result-badge good" v-else-if="60 - timeLeft > 65">⏰ 略超时，注意精炼表达</div>
          <div class="result-badge good" v-else>✅ 时长控制良好</div>
        </div>

        <div class="eval-item" v-for="item in evalItems" :key="item.key">
          <div class="eval-label">{{ item.label }}</div>
          <div class="eval-options">
            <button
              v-for="opt in item.options"
              :key="opt.value"
              class="eval-btn"
              :class="{ active: evalScores[item.key] === opt.value }"
              @click="evalScores[item.key] = opt.value"
            >{{ opt.label }}</button>
          </div>
        </div>

        <button class="btn-primary" style="margin-top:16px" @click="saveResult">保存记录</button>
      </div>
    </div>

    <!-- Step 5: Result -->
    <div v-if="step === 5" class="fade-in">
      <div class="card result-card">
        <div class="result-icon">{{ totalScore >= 9 ? '🌟' : totalScore >= 6 ? '✅' : '💪' }}</div>
        <div class="result-title">
          {{ totalScore >= 9 ? '优秀！' : totalScore >= 6 ? '良好' : '继续加油' }}
        </div>
        <div class="result-score">{{ totalScore }} / 12 分</div>
        <div class="result-detail">
          {{ totalScore >= 9 ? '你的核心信息抓取能力很强，继续保持！' :
             totalScore >= 6 ? '基本能抓住重点，减少冗余会更出色' :
             '建议多练习抓取主旨，先从简单素材开始' }}
        </div>

        <div class="score-breakdown">
          <div class="score-row" v-for="item in evalItems" :key="item.key">
            <span>{{ item.label }}</span>
            <span>{{ evalScores[item.key] }} 分</span>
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
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { showSuccessToast } from 'vant'
import { addRecord } from '../../db'
import { useAppStore } from '../../stores/app'

const router = useRouter()
const store = useAppStore()

const step = ref(1)
const currentMaterial = ref(null)
const customText = ref('')
const isRecording = ref(false)
const timeLeft = ref(60)
const evalScores = ref({ clarity: 2, coverage: 2, timing: 2, conciseness: 2 })
let timer = null
let mediaRecorder = null

const materials = [
  {
    title: '远程办公的效率争议',
    category: '职场',
    diff: 1,
    content: '近年来远程办公的普及引发了关于工作效率的激烈讨论。支持者认为远程办公能减少通勤时间，员工在舒适环境中工作效率反而更高。斯坦福大学的一项研究显示，远程办公者的生产力平均提升了13%。然而反对者指出，远程办公可能导致沟通不畅、团队协作困难。微软2021年的调查显示，超过60%的远程办公者感到与团队的联系减弱了。实际上，工作效率并非简单地由办公地点决定，而取决于工作性质、团队文化和管理方式等多种因素。混合办公模式可能是一个折中方案。',
    wordCount: 230,
  },
  {
    title: 'AI 对创意行业的影响',
    category: '科技',
    diff: 2,
    content: '人工智能正在重塑创意行业的工作方式。从文本生成到图像创作，AI工具已经能够完成过去需要专业人士才能做到的事情。2023年，一张AI生成的画作在艺术比赛中获奖，引发了关于"什么是艺术"的广泛讨论。广告行业率先大规模采用AI，某知名4A公司报告称，AI工具将他们的设计效率提升了40%。但也有设计师担心，AI的普及会导致初级创意岗位减少。更深层次的问题是：AI创作的作品是否具有真正的创造力？还是只是对已有作品的高级模仿？目前行业共识是，AI是强大的辅助工具，但真正的创意仍需要人类的洞察力和情感共鸣。',
    wordCount: 260,
  },
  {
    title: 'Z世代的消费新趋势',
    category: '商业',
    diff: 2,
    content: 'Z世代（1997-2012年出生）正在改变全球消费格局。与父辈不同，Z世代更注重体验而非拥有。他们愿意为演唱会、旅行、游戏等体验消费买单，但对传统奢侈品兴趣不大。麦肯锡报告显示，73%的Z世代消费者认为品牌价值观比价格更重要。可持续消费是另一个关键趋势——60%的Z世代愿意为环保产品支付溢价。在社交媒体的影响下，"种草经济"蓬勃发展，KOL推荐对购买决策的影响力达到惊人的70%。与此同时，"反消费主义"运动也在Z世代中兴起，极简生活、二手交易正成为新的时尚标签。',
    wordCount: 250,
  },
  {
    title: '深度工作与注意力经济',
    category: '效率',
    diff: 3,
    content: '在注意力经济时代，专注力正在成为一种稀缺资源。卡尔·纽波特在《深度工作》一书中提出，在不受干扰的状态下专注进行职业活动的能力，正变得越来越有价值，同时也越来越罕见。微软研究发现，现代人在被打断后平均需要23分钟才能重新进入深度专注状态。这意味着一个每天被打断5次的程序员，实际损失了接近2小时的深度工作时间。与此同时，社交媒体公司通过算法设计，不断争夺用户的注意力份额。TikTok的平均单次使用时长达到95分钟，而一位知识工作者每天的深度专注时间可能不足2小时。解决方案不在于完全放弃科技，而在于建立系统的注意力管理体系：固定深度工作时间、使用专注工具、培养独处思考的习惯。',
    wordCount: 310,
  },
]

const evalItems = [
  {
    key: 'clarity',
    label: '核心观点是否清晰',
    options: [
      { label: '模糊', value: 1 },
      { label: '一般', value: 2 },
      { label: '清晰', value: 3 },
    ],
  },
  {
    key: 'coverage',
    label: '要点覆盖度',
    options: [
      { label: '0-1个', value: 1 },
      { label: '2个', value: 2 },
      { label: '3个', value: 3 },
    ],
  },
  {
    key: 'timing',
    label: '时长控制',
    options: [
      { label: '偏短/超时', value: 1 },
      { label: '一般', value: 2 },
      { label: '刚好', value: 3 },
    ],
  },
  {
    key: 'conciseness',
    label: '冗余程度',
    options: [
      { label: '啰嗦', value: 1 },
      { label: '适中', value: 2 },
      { label: '简洁', value: 3 },
    ],
  },
]

const totalScore = computed(() => {
  return Object.values(evalScores.value).reduce((a, b) => a + b, 0)
})

function selectMaterial(m) {
  currentMaterial.value = m
  step.value = 2
}

function useCustom() {
  if (!customText.value.trim()) return
  currentMaterial.value = {
    title: '自定义素材',
    category: '自定义',
    content: customText.value,
    wordCount: customText.value.length,
  }
  step.value = 2
}

async function startPractice() {
  step.value = 3
  timeLeft.value = 60

  // Start recording
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    mediaRecorder = new MediaRecorder(stream)
    const chunks = []
    mediaRecorder.ondataavailable = (e) => chunks.push(e.data)
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach(t => t.stop())
    }
    mediaRecorder.start()
    isRecording.value = true
  } catch (e) {
    // Recording not available, continue without it
    console.warn('Audio recording not available')
  }

  // Start timer
  timer = setInterval(() => {
    timeLeft.value--
    if (timeLeft.value <= 0) {
      clearInterval(timer)
      stopRecording()
    }
  }, 1000)
}

function toggleRecording() {
  if (mediaRecorder) {
    if (mediaRecorder.state === 'recording') {
      mediaRecorder.pause()
      isRecording.value = false
    } else {
      mediaRecorder.resume()
      isRecording.value = true
    }
  }
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop()
  }
  isRecording.value = false
}

function finishPractice() {
  clearInterval(timer)
  stopRecording()
  step.value = 4
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

async function saveResult() {
  const today = new Date().toISOString().split('T')[0]
  const duration = 60 - timeLeft.value
  const scores = evalScores.value

  await addRecord({
    type: 'summarize',
    date: today,
    materialTitle: currentMaterial.value.title,
    duration,
    ...scores,
    totalScore: totalScore.value,
  })

  await store.refresh()
  step.value = 5
  showSuccessToast('记录已保存')
}

function reset() {
  step.value = 1
  currentMaterial.value = null
  customText.value = ''
  evalScores.value = { clarity: 2, coverage: 2, timing: 2, conciseness: 2 }
  timeLeft.value = 60
}
</script>

<style scoped>
.material-list { display: flex; flex-direction: column; gap: 10px; }

.material-item {
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s;
}

.material-item:active { background: #F1F5F9; }

.material-tag { display: flex; gap: 6px; margin-bottom: 6px; }
.tag-easy { background: #DCFCE7; color: #166534; }
.tag-medium { background: #FEF3C7; color: #92400E; }
.tag-hard { background: #FEE2E2; color: #991B1B; }
.tag-category { background: #EEF2FF; color: #3730A3; }

.material-title { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
.material-preview { font-size: 12px; color: var(--text-muted); line-height: 1.5; }
.material-meta { font-size: 11px; color: var(--text-muted); margin-top: 6px; }

.read-card { padding: 20px; }
.read-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.material-title-lg { font-size: 16px; font-weight: 700; }
.read-content { font-size: 14px; line-height: 1.8; color: var(--text); white-space: pre-line; }
.read-tip { font-size: 12px; color: var(--warning); margin-top: 16px; text-align: center; padding: 8px; background: #FFFBEB; border-radius: 8px; }

.timer-card {
  padding: 32px 24px;
  text-align: center;
}

.timer-display {
  font-size: 56px;
  font-weight: 800;
  color: var(--primary);
  font-variant-numeric: tabular-nums;
}

.timer-display.warning { color: var(--warning); }
.timer-display.danger { color: var(--danger); animation: pulse 0.5s ease infinite; }

.recording-status {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  margin: 16px 0;
}

.waveform-area {
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 16px 0;
}

.waveform-bars {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 70px;
}

.wave-bar {
  width: 4px;
  background: var(--primary-light);
  border-radius: 2px;
  transition: height 0.1s ease;
  animation: wave 0.6s ease-in-out infinite alternate;
}

.wave-bar:nth-child(even) { animation-direction: alternate-reverse; }

@keyframes wave {
  from { height: 8px; }
  to { height: var(--h, 40px); }
}

.timer-tips {
  display: flex;
  justify-content: center;
  gap: 8px;
  margin: 16px 0;
  flex-wrap: wrap;
}

.tip-pill {
  font-size: 12px;
  padding: 4px 12px;
  background: #F1F5F9;
  border-radius: 12px;
  color: var(--text-secondary);
}

.timer-actions {
  display: flex;
  gap: 12px;
  margin-top: 20px;
}

.fill-warning { background: linear-gradient(135deg, var(--warning), #FCD34D) !important; }

.result-summary {
  text-align: center;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

.result-duration {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.result-badge {
  font-size: 13px;
  color: var(--warning);
  margin-top: 6px;
}

.result-badge.good { color: var(--success); }

.eval-item { margin-bottom: 16px; }
.eval-label { font-size: 13px; font-weight: 600; margin-bottom: 8px; color: var(--text); }
.eval-options { display: flex; gap: 8px; }

.eval-btn {
  flex: 1;
  padding: 8px 4px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  background: white;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--text-secondary);
}

.eval-btn.active {
  border-color: var(--primary);
  background: #EEF2FF;
  color: var(--primary);
  font-weight: 600;
}

.result-card { text-align: center; padding: 24px; }
.result-icon { font-size: 48px; }
.result-title { font-size: 22px; font-weight: 800; margin: 8px 0; }
.result-score { font-size: 36px; font-weight: 800; color: var(--primary); }
.result-detail { font-size: 13px; color: var(--text-secondary); margin: 12px 0 20px; line-height: 1.6; }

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

.custom-input {
  padding: 16px;
  background: var(--card);
  border-radius: var(--radius);
  margin: 8px 16px;
  box-shadow: var(--shadow-sm);
}
</style>
