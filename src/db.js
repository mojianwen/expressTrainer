const DB_NAME = 'ExpressTrainer'
const DB_VERSION = 1

const STORES = {
  RECORDS: 'records',
  SETTINGS: 'settings',
}

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (e) => {
      const db = e.target.result

      if (!db.objectStoreNames.contains(STORES.RECORDS)) {
        const store = db.createObjectStore(STORES.RECORDS, { keyPath: 'id' })
        store.createIndex('type', 'type', { unique: false })
        store.createIndex('date', 'date', { unique: false })
        store.createIndex('createdAt', 'createdAt', { unique: false })
      }

      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' })
      }
    }

    request.onsuccess = (e) => resolve(e.target.result)
    request.onerror = (e) => reject(e.target.error)
  })
}

function tx(db, storeName, mode = 'readonly') {
  const transaction = db.transaction(storeName, mode)
  return transaction.objectStore(storeName)
}

// Records
export async function addRecord(record) {
  const db = await openDB()
  const store = tx(db, STORES.RECORDS, 'readwrite')
  return new Promise((resolve, reject) => {
    const request = store.add({ ...record, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), createdAt: Date.now() })
    request.onsuccess = () => resolve(request.result)
    request.onerror = (e) => reject(e.target.error)
  })
}

export async function getRecords(type = null) {
  const db = await openDB()
  const store = tx(db, STORES.RECORDS)
  return new Promise((resolve, reject) => {
    const request = store.getAll()
    request.onsuccess = () => {
      let records = request.result
      if (type) records = records.filter(r => r.type === type)
      records.sort((a, b) => b.createdAt - a.createdAt)
      resolve(records)
    }
    request.onerror = (e) => reject(e.target.error)
  })
}

export async function getRecordsByDate(dateStr) {
  const records = await getRecords()
  return records.filter(r => r.date === dateStr)
}

export async function deleteRecord(id) {
  const db = await openDB()
  const store = tx(db, STORES.RECORDS, 'readwrite')
  return new Promise((resolve, reject) => {
    const request = store.delete(id)
    request.onsuccess = () => resolve()
    request.onerror = (e) => reject(e.target.error)
  })
}

export async function updateRecord(record) {
  const db = await openDB()
  const store = tx(db, STORES.RECORDS, 'readwrite')
  return new Promise((resolve, reject) => {
    const request = store.put(record)
    request.onsuccess = () => resolve(request.result)
    request.onerror = (e) => reject(e.target.error)
  })
}

// Settings
export async function getSetting(key, defaultValue = null) {
  const db = await openDB()
  const store = tx(db, STORES.SETTINGS)
  return new Promise((resolve, reject) => {
    const request = store.get(key)
    request.onsuccess = () => resolve(request.result ? request.result.value : defaultValue)
    request.onerror = (e) => reject(e.target.error)
  })
}

export async function setSetting(key, value) {
  const db = await openDB()
  const store = tx(db, STORES.SETTINGS, 'readwrite')
  return new Promise((resolve, reject) => {
    const request = store.put({ key, value })
    request.onsuccess = () => resolve()
    request.onerror = (e) => reject(e.target.error)
  })
}

// Stats helpers
export async function getStats() {
  const records = await getRecords()

  // Calculate streak
  const dates = [...new Set(records.map(r => r.date))].sort().reverse()
  let streak = 0
  const today = new Date().toISOString().split('T')[0]

  for (let i = 0; i < dates.length; i++) {
    const expected = new Date(today)
    expected.setDate(expected.getDate() - i)
    const expectedStr = expected.toISOString().split('T')[0]
    if (dates.includes(expectedStr)) {
      streak++
    } else if (i === 0) {
      // today not practiced yet, check from yesterday
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0]
      if (dates.includes(yesterdayStr)) {
        streak = 1
        continue
      }
      break
    } else {
      break
    }
  }

  // Types practiced today
  const todayRecords = records.filter(r => r.date === today)
  const todayTypes = new Set(todayRecords.map(r => r.type))

  // Calendar data (last 90 days)
  const calendar = {}
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dStr = d.toISOString().split('T')[0]
    const dayRecords = records.filter(r => r.date === dStr)
    calendar[dStr] = {
      count: dayRecords.length,
      types: [...new Set(dayRecords.map(r => r.type))],
    }
  }

  // Average scores per type (last 30 days)
  const thirtyDaysAgo = new Date(today)
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const recentRecords = records.filter(r => r.createdAt >= thirtyDaysAgo.getTime())

  const avgScores = {}
  const typeLabels = { summarize: '信息提炼', speech: '演讲表达', rebuttal: '逻辑反驳', review: '表达流畅' }
  Object.keys(typeLabels).forEach(type => {
    const typeRecords = recentRecords.filter(r => r.type === type)
    if (typeRecords.length > 0) {
      const scores = typeRecords.map(r => {
        if (type === 'summarize') return r.totalScore ? (r.totalScore / 12) * 100 : null
        if (type === 'speech') return r.compositeScore ? (r.compositeScore / 5) * 100 : null
        if (type === 'rebuttal') return r.rating ? (r.rating / 5) * 100 : null
        if (type === 'review') {
          // Fewer problems = higher score, base 100, minus 10 per problem
          const problemCount = r.problemTags ? r.problemTags.length : 0
          return Math.max(0, 100 - problemCount * 10)
        }
        return null
      }).filter(s => s !== null)
      avgScores[type] = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0
    } else {
      avgScores[type] = 0
    }
  })

  // Problem stats from review records
  const problemCounts = {}
  recentRecords.filter(r => r.type === 'review').forEach(r => {
    if (r.problemTags) {
      r.problemTags.forEach(tag => {
        const name = typeof tag === 'object' ? tag.type : tag
        problemCounts[name] = (problemCounts[name] || 0) + 1
      })
    }
  })

  // Trend data (last 30 days, daily average composite score)
  const trend = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dStr = d.toISOString().split('T')[0]
    const dayRecords = recentRecords.filter(r => r.date === dStr)
    if (dayRecords.length > 0) {
      const dayScores = dayRecords.map(r => {
        if (r.type === 'summarize') return r.totalScore ? (r.totalScore / 12) * 100 : 50
        if (r.type === 'speech') return r.compositeScore ? (r.compositeScore / 5) * 100 : 50
        if (r.type === 'rebuttal') return r.rating ? (r.rating / 5) * 100 : 50
        if (r.type === 'review') return r.problemTags ? Math.max(0, 100 - r.problemTags.length * 10) : 80
        return 50
      })
      trend.push({
        date: dStr,
        score: Math.round(dayScores.reduce((a, b) => a + b, 0) / dayScores.length),
      })
    }
  }

  return {
    totalRecords: records.length,
    streak,
    todayTypes,
    todayCount: todayRecords.length,
    calendar,
    avgScores,
    problemCounts,
    trend,
  }
}
