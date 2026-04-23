<template>
  <div class="page">
    <div class="navbar">
      <button class="navbar-back" @click="$router.back()">← 返回</button>
      <div class="navbar-title">📝 反驳笔记</div>
    </div>

    <!-- Step 1: Input Scene -->
    <div v-if="step === 1" class="fade-in">
      <div class="card">
        <div class="card-title">🎯 选择练习场景</div>
        <div class="scene-list">
          <div class="scene-item" v-for="(s, i) in scenes" :key="i" @click="selectScene(s)">
            <div class="scene-icon">{{ s.icon }}</div>
            <div class="scene-info">
              <div class="scene-title">{{ s.title }}</div>
              <div class="scene-viewpoint">{{ s.viewpoint }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-title">✏️ 自定义场景</div>
        <div class="field-label">对方的核心观点</div>
        <van-field v-model="customViewpoint" type="textarea" placeholder="记录对方的主要观点..." rows="3" />

        <div class="field-label" style="margin-top:12px">对方的论据（至少1条）</div>
        <div class="evidence-list">
          <div v-for="(ev, i) in customEvidences" :key="i" class="evidence-row">
            <van-field v-model="customEvidences[i]" :placeholder="'论据 ' + (i + 1)" />
            <van-icon name="cross" class="remove-btn" @click="customEvidences.splice(i, 1)" />
          </div>
        </div>
        <div class="add-btn" @click="customEvidences.push('')" v-if="customEvidences.length < 5">
          + 添加论据
        </div>

        <div class="field-label" style="margin-top:12px">场景标签</div>
        <div class="tag-options">
          <span v-for="tag in tagOptions" :key="tag"
            class="tag-select"
            :class="{ active: selectedTag === tag }"
            @click="selectedTag = tag"
          >{{ tag }}</span>
        </div>

        <button class="btn-primary" style="margin-top:16px" @click="useCustomScene"
          :disabled="!customViewpoint.trim() || customEvidences.filter(e => e.trim()).length === 0">
          开始分析
        </button>
      </div>
    </div>

    <!-- Step 2: Analyze Flaws -->
    <div v-if="step === 2" class="fade-in">
      <div class="card">
        <div class="card-title">🔍 分析对方论据漏洞</div>

        <div class="viewpoint-box">
          <div class="vp-label">对方观点</div>
          <div class="vp-text">{{ currentViewpoint }}</div>
        </div>

        <div class="evidence-analysis">
          <div v-for="(ev, i) in currentEvidences" :key="i" class="evidence-item">
            <div class="ev-header">
              <span class="ev-num">论据 {{ i + 1 }}</span>
              <span class="ev-text">{{ ev }}</span>
            </div>
            <div class="ev-question">这个论据有漏洞吗？</div>
            <div class="ev-actions">
              <button class="ev-btn flaw" :class="{ active: flawResults[i] === true }"
                @click="flawResults[i] = true">
                ⚠️ 是漏洞
              </button>
              <button class="ev-btn safe" :class="{ active: flawResults[i] === false }"
                @click="flawResults[i] = false">
                ✅ 没问题
              </button>
            </div>

            <!-- Analysis hints -->
            <div v-if="flawResults[i] === true" class="analysis-hints">
              <div class="hint-title">💡 思考角度：</div>
              <div class="hint-item">• 这个论据的<strong>前提假设</strong>是什么？前提成立吗？</div>
              <div class="hint-item">• 有没有<strong>反面数据或案例</strong>？</div>
              <div class="hint-item">• 这是不是<strong>以偏概全</strong>？</div>
              <div class="hint-item">• 因果关系成立吗？A 真的导致了 B 吗？</div>
            </div>
          </div>
        </div>

        <button class="btn-primary" style="margin-top:16px"
          :disabled="Object.keys(flawResults).length < currentEvidences.length"
          @click="step = 3">
          构思反驳 →
        </button>
      </div>
    </div>

    <!-- Step 3: Three Angles -->
    <div v-if="step === 3" class="fade-in">
      <div class="card">
        <div class="card-title">💡 从三个角度构思反驳</div>

        <div v-for="(angle, i) in angles" :key="i" class="angle-item">
          <div class="angle-header">
            <span class="angle-num">{{ ['一', '二', '三'][i] }}</span>
            <span class="angle-type">{{ angle.type }}</span>
          </div>
          <div class="angle-desc">{{ angle.desc }}</div>
          <van-field
            v-model="angleRebuttals[i]"
            type="textarea"
            :placeholder="angle.placeholder"
            rows="3"
          />
        </div>

        <div class="structure-tip">
          📐 三个角度建议覆盖：<strong>事实层面 → 逻辑层面 → 方案层面</strong>
        </div>

        <button class="btn-primary" style="margin-top:16px"
          :disabled="angleRebuttals.filter(a => a.trim()).length < 2"
          @click="saveResult">
          保存反驳笔记
        </button>
      </div>
    </div>

    <!-- Step 4: Result -->
    <div v-if="step === 4" class="fade-in">
      <div class="card result-card">
        <div class="result-icon">📝</div>
        <div class="result-title">反驳笔记已保存</div>

        <div class="result-detail">
          <div class="vp-label">对方观点</div>
          <div class="vp-text">{{ currentViewpoint }}</div>
        </div>

        <div class="result-detail" v-if="Object.keys(flawResults).length > 0">
          <div class="vp-label">发现的漏洞</div>
          <div class="flaw-count">
            {{ Object.values(flawResults).filter(v => v === true).length }} / {{ currentEvidences.length }} 个论据存在漏洞
          </div>
        </div>

        <!-- Rating -->
        <div class="card-title" style="margin-top:16px;margin-bottom:8px">给自己的反驳打分</div>
        <div class="star-row">
          <span v-for="s in 5" :key="s" class="star" :class="{ filled: rating >= s }"
            @click="rating = s">★</span>
        </div>

        <button class="btn-primary" style="margin-top:20px" @click="finalize">
          完成并返回
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { showSuccessToast } from 'vant'
import { addRecord } from '../../db'
import { useAppStore } from '../../stores/app'

const store = useAppStore()
const step = ref(1)
const currentViewpoint = ref('')
const currentEvidences = ref([])
const flawResults = ref({})
const angleRebuttals = ref(['', '', ''])
const rating = ref(3)
const customViewpoint = ref('')
const customEvidences = ref(['', ''])
const selectedTag = ref('工作会议')

const scenes = [
  {
    icon: '💼', title: '方案被质疑',
    viewpoint: '领导认为你的新方案风险太大，建议暂缓执行',
    evidences: ['新方案涉及技术栈切换，团队不熟悉', '上线时间可能延迟1-2个月', '没有现成的成功案例可以参考'],
  },
  {
    icon: '💰', title: '价格谈判',
    viewpoint: '客户说竞品价格只有你们的一半，要求大幅降价',
    evidences: ['竞品确实报价更低', '客户预算有限', '市场上有多个替代方案'],
  },
  {
    icon: '🗣️', title: '远程办公争议',
    viewpoint: '同事认为远程办公效率远不如到岗办公',
    evidences: ['沟通不及时，经常等半天回复', '团队氛围变差，缺乏协作', '部分人确实在家摸鱼'],
  },
  {
    icon: '🤖', title: 'AI 取代论',
    viewpoint: 'AI 很快会取代大多数工作，学习新技能没有意义',
    evidences: ['AI 已经能写代码、画画、写文章', '很多公司已经开始裁员', '历史证明技术革命总会淘汰旧岗位'],
  },
]

const tagOptions = ['工作会议', '客户沟通', '日常讨论', '线上争论', '面试']

const angles = [
  {
    type: '用数据/事实反驳',
    desc: '提供具体的数据或事实来推翻对方的论据',
    placeholder: '例如：XX研究显示...',
  },
  {
    type: '重新定义问题',
    desc: '换一个角度看待问题，揭示对方逻辑的盲区',
    placeholder: '例如：效率不应看工作时长，而应看...',
  },
  {
    type: '提出替代方案',
    desc: '不直接否定对方，而是提出一个更好的选择',
    placeholder: '例如：不如采用混合模式...',
  },
]

function selectScene(s) {
  currentViewpoint.value = s.viewpoint
  currentEvidences.value = [...s.evidences]
  flawResults.value = {}
  step.value = 2
}

function useCustomScene() {
  currentViewpoint.value = customViewpoint.value
  currentEvidences.value = customEvidences.value.filter(e => e.trim())
  flawResults.value = {}
  step.value = 2
}

async function saveResult() {
  const today = new Date().toISOString().split('T')[0]
  const flawCount = Object.values(flawResults.value).filter(v => v === true).length

  await addRecord({
    type: 'rebuttal',
    date: today,
    viewpoint: currentViewpoint.value,
    evidences: currentEvidences.value,
    flawResults: flawResults.value,
    flawCount,
    totalEvidences: currentEvidences.value.length,
    rebuttals: angleRebuttals.value,
    tag: selectedTag.value,
    rating: rating.value,
  })

  step.value = 4
  showSuccessToast('已保存')
}

async function finalize() {
  // Update rating in the latest record
  const records = await store.loadAllRecords()
  const latestRebuttal = records.find(r => r.type === 'rebuttal' && r.viewpoint === currentViewpoint.value)
  if (latestRebuttal) {
    latestRebuttal.rating = rating.value
    const { updateRecord } = await import('../../db')
    await updateRecord(latestRebuttal)
  }
  await store.refresh()
  // Reset and go home
  reset()
  window.location.hash = '#/home'
}

function reset() {
  step.value = 1
  currentViewpoint.value = ''
  currentEvidences.value = []
  flawResults.value = {}
  angleRebuttals.value = ['', '', '']
  rating.value = 3
  customViewpoint.value = ''
  customEvidences.value = ['', '']
}
</script>

<style scoped>
.scene-list { display: flex; flex-direction: column; gap: 10px; }

.scene-item {
  display: flex;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s;
}

.scene-item:active { background: #F1F5F9; }
.scene-icon { font-size: 28px; }
.scene-title { font-size: 14px; font-weight: 600; }
.scene-viewpoint { font-size: 12px; color: var(--text-muted); margin-top: 2px; line-height: 1.5; }

.field-label { font-size: 13px; font-weight: 600; margin-bottom: 6px; color: var(--text-secondary); }

.evidence-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.evidence-row .van-field { flex: 1; }

.remove-btn { font-size: 18px; color: var(--text-muted); cursor: pointer; padding: 4px; }

.add-btn {
  font-size: 13px;
  color: var(--primary);
  cursor: pointer;
  padding: 8px;
}

.tag-options { display: flex; flex-wrap: wrap; gap: 8px; }

.tag-select {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 16px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.tag-select.active {
  border-color: var(--primary);
  background: #EEF2FF;
  color: var(--primary);
  font-weight: 600;
}

.viewpoint-box {
  background: #FEF2F2;
  border: 1px solid #FECACA;
  border-radius: var(--radius-sm);
  padding: 12px;
  margin-bottom: 16px;
}

.vp-label { font-size: 11px; font-weight: 600; color: #991B1B; margin-bottom: 4px; }
.vp-text { font-size: 14px; color: #7F1D1D; line-height: 1.6; }

.evidence-item {
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  margin-bottom: 10px;
}

.ev-header { margin-bottom: 8px; }
.ev-num { font-size: 12px; font-weight: 700; color: var(--primary); }
.ev-text { font-size: 14px; margin-left: 8px; }

.ev-question { font-size: 13px; color: var(--text-secondary); margin-bottom: 8px; }

.ev-actions { display: flex; gap: 10px; }

.ev-btn {
  flex: 1;
  padding: 8px;
  border: 1.5px solid var(--border);
  border-radius: var(--radius-sm);
  background: white;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.ev-btn.flaw.active { border-color: var(--warning); background: #FFFBEB; color: #92400E; }
.ev-btn.safe.active { border-color: var(--success); background: #F0FDF4; color: #166534; }

.analysis-hints {
  margin-top: 10px;
  padding: 10px;
  background: #F8FAFC;
  border-radius: var(--radius-sm);
}

.hint-title { font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px; }
.hint-item { font-size: 12px; color: var(--text-muted); line-height: 1.8; }

.angle-item {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

.angle-item:last-of-type { border-bottom: none; }

.angle-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.angle-num {
  width: 24px;
  height: 24px;
  background: var(--primary);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
}

.angle-type { font-size: 14px; font-weight: 600; }
.angle-desc { font-size: 12px; color: var(--text-muted); margin-bottom: 8px; }

.structure-tip {
  font-size: 12px;
  color: var(--text-secondary);
  padding: 10px;
  background: #EEF2FF;
  border-radius: var(--radius-sm);
}

.result-card { text-align: center; padding: 24px; }
.result-icon { font-size: 48px; }
.result-title { font-size: 20px; font-weight: 700; margin: 8px 0 16px; }
.result-detail { text-align: left; margin-top: 16px; }

.flaw-count {
  font-size: 14px;
  color: var(--warning);
  font-weight: 600;
}

.star-row { display: flex; justify-content: center; gap: 4px; }
.star { font-size: 28px; color: #E2E8F0; cursor: pointer; }
.star.filled { color: #FBBF24; }
</style>
