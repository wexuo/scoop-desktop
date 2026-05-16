<template>
  <div class="main-view">
    <div class="page-header">
      <div class="page-title">已安装软件包</div>
      <div class="page-subtitle">管理已安装的 Scoop 软件包</div>
    </div>

    <!-- Toolbar -->
    <div class="toolbar">
      <div class="search-bar">
        <svg class="search-bar__icon" width="14" height="14" viewBox="0 0 16 16" fill="none">
          <circle cx="7" cy="7" r="4.5" stroke="currentColor" stroke-width="1.2"/>
          <path d="M10.5 10.5L14 14" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        </svg>
        <input class="input" v-model="filterText" placeholder="过滤包名..." />
      </div>

      <select class="input" style="width:140px;" v-model="filterBucket">
        <option value="">所有 Bucket</option>
        <option v-for="b in uniqueBuckets" :key="b" :value="b">{{ b }}</option>
      </select>

      <button class="btn btn--primary" @click="doUpdateAll" :disabled="!!store.activeOperation">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path d="M2 8a6 6 0 1 0 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M2 4v4h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        全部更新
      </button>

      <button class="btn btn--ghost" @click="loadPackages" :disabled="store.loading.packages">
        <div v-if="store.loading.packages" class="spinner" style="width:12px;height:12px;border-width:1.5px;"></div>
        <svg v-else width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path d="M2 8a6 6 0 1 0 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M2 4v4h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        刷新
      </button>
    </div>

    <!-- Table -->
    <div class="page-content" style="padding-top:12px;">
      <div class="card">
        <!-- Loading -->
        <div v-if="store.loading.packages" style="padding:40px;text-align:center;">
          <div class="spinner" style="margin:0 auto 12px;"></div>
          <div style="color:var(--text-2);font-size:12px;font-family:var(--font-mono);">加载包列表...</div>
        </div>

        <!-- Empty -->
        <div v-else-if="filteredPackages.length === 0" class="empty-state">
          <div class="empty-state__icon">📦</div>
          <div class="empty-state__text">{{ filterText ? '没有匹配的包' : '未找到已安装的包' }}</div>
          <div class="empty-state__sub">{{ filterText ? '尝试其他关键词' : '使用搜索页面安装软件' }}</div>
        </div>

        <!-- Table -->
        <div v-else style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th @click="sortBy('name')" style="cursor:pointer;">
                  包名 <span v-if="sortKey==='name'">{{ sortDir==='asc'?'↑':'↓' }}</span>
                </th>
                <th @click="sortBy('version')" style="cursor:pointer;">
                  版本 <span v-if="sortKey==='version'">{{ sortDir==='asc'?'↑':'↓' }}</span>
                </th>
                <th>Bucket</th>
                <th style="text-align:right;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="pkg in filteredPackages" :key="pkg.name">
                <td>
                  <div class="flex items-center gap-2">
                    <span class="pkg-name">{{ pkg.name }}</span>
                  </div>
                </td>
                <td><span class="version-tag">{{ pkg.version || '—' }}</span></td>
                <td><span class="bucket-tag">{{ pkg.bucket || pkg.source || 'main' }}</span></td>
                <td>
                  <div class="actions">
                    <button class="btn btn--ghost btn--sm"
                      @click="showInfo(pkg.name)"
                      data-tooltip="详细信息">
                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                        <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.2"/>
                        <path d="M8 7v4M8 5.5V5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                      </svg>
                    </button>
                    <button class="btn btn--amber btn--sm"
                      @click="doUpdate(pkg.name)"
                      :disabled="!!store.activeOperation"
                      data-tooltip="更新">
                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                        <path d="M2 8a6 6 0 1 0 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                        <path d="M2 4v4h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </button>
                    <button class="btn btn--danger btn--sm"
                      @click="confirmUninstall(pkg)"
                      :disabled="!!store.activeOperation"
                      data-tooltip="卸载">
                      <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                        <path d="M3 4h10M6 4V2h4v2M5 4l.5 8M11 4l-.5 8M8 4v8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Terminal output -->
      <div class="card mt-4" v-if="store.terminalLines.length > 0">
        <div class="card-header">
          <span class="card-title">操作输出</span>
          <div class="flex items-center gap-2">
            <div v-if="store.activeOperation" class="flex items-center gap-2" style="color:var(--amber);font-size:11px;font-family:var(--font-mono);">
              <div class="spinner" style="width:10px;height:10px;border-width:1.5px;border-top-color:var(--amber);"></div>
              运行中...
            </div>
            <button class="btn btn--ghost btn--sm" @click="store.terminalClear()">清空</button>
          </div>
        </div>
        <div class="terminal-output" ref="termRef">
          <span v-for="line in store.terminalLines" :key="line.id"
            class="line" :class="`line--${line.type}`">{{ line.text }}
</span>
          <span class="cursor" v-if="store.activeOperation"></span>
        </div>
      </div>
    </div>

    <!-- Confirm modal -->
    <Teleport to="body">
      <div v-if="confirmPkg" class="modal-overlay" @click.self="confirmPkg=null">
        <div class="modal">
          <div class="modal__title">确认卸载</div>
          <div class="modal__body">
            确定要卸载 <code>{{ confirmPkg.name }}</code> 吗？此操作不可撤销。
          </div>
          <div class="modal__actions">
            <button class="btn btn--ghost" @click="confirmPkg=null">取消</button>
            <button class="btn btn--danger" @click="doUninstall(confirmPkg.name)">确认卸载</button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Info modal -->
    <Teleport to="body">
      <div v-if="infoModal.show" class="modal-overlay" @click.self="infoModal.show=false">
        <div class="modal modal--wide">
          <div class="modal__title">{{ infoModal.name }}</div>
          <div class="modal__body">
            <div v-if="infoModal.loading" class="flex items-center gap-2" style="color:var(--text-2);font-size:12px;">
              <div class="spinner"></div> 加载中...
            </div>
            <pre v-else style="font-family:var(--font-mono);font-size:12px;color:var(--text-1);white-space:pre-wrap;line-height:1.6;">{{ infoModal.content }}</pre>
          </div>
          <div class="modal__actions">
            <button class="btn btn--ghost" @click="infoModal.show=false">关闭</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useScoopStore } from '../stores/scoop.js'
import { getPackageInfo } from '../wails.js'

const store = useScoopStore()
const filterText = ref('')
const filterBucket = ref('')
const sortKey = ref('name')
const sortDir = ref('asc')
const confirmPkg = ref(null)
const termRef = ref(null)
const infoModal = ref({ show: false, name: '', content: '', loading: false })

const uniqueBuckets = computed(() => {
  const s = new Set(store.packages.map(p => p.bucket || p.source || 'main'))
  return [...s].sort()
})

const filteredPackages = computed(() => {
  let list = [...store.packages]
  if (filterText.value) {
    list = list.filter(p => p.name.toLowerCase().includes(filterText.value.toLowerCase()))
  }
  if (filterBucket.value) {
    list = list.filter(p => (p.bucket || p.source) === filterBucket.value)
  }
  list.sort((a, b) => {
    const av = a[sortKey.value] || ''
    const bv = b[sortKey.value] || ''
    return sortDir.value === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
  })
  return list
})

function sortBy(key) {
  if (sortKey.value === key) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortKey.value = key
    sortDir.value = 'asc'
  }
}

async function loadPackages() {
  await store.fetchPackages()
}

async function doUpdate(name) {
  await store.updatePackage(name)
}

async function doUpdateAll() {
  await store.updateAllPackages()
}

function confirmUninstall(pkg) {
  confirmPkg.value = pkg
}

async function doUninstall(name) {
  confirmPkg.value = null
  await store.uninstallPackage(name)
}

async function showInfo(name) {
  infoModal.value = { show: true, name, content: '', loading: true }
  try {
    infoModal.value.content = await getPackageInfo(name)
  } finally {
    infoModal.value.loading = false
  }
}

watch(() => store.terminalLines.length, () => {
  nextTick(() => {
    if (termRef.value) termRef.value.scrollTop = termRef.value.scrollHeight
  })
})

onMounted(() => {
  if (store.packages.length === 0) loadPackages()
})
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  backdrop-filter: blur(4px);
}
.modal {
  background: var(--bg-2);
  border: 1px solid var(--border-bright);
  border-radius: var(--radius);
  padding: 24px;
  width: 360px;
  max-width: 90vw;
}
.modal--wide { width: 560px; }
.modal__title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text-0);
  margin-bottom: 12px;
  font-family: var(--font-mono);
}
.modal__body {
  font-size: 13px;
  color: var(--text-1);
  margin-bottom: 20px;
  line-height: 1.6;
  max-height: 400px;
  overflow-y: auto;
}
.modal__actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}
</style>
