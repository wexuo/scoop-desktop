<template>
  <div class="main-view">
    <div class="page-header">
      <div class="page-title">仪表盘</div>
    </div>

    <div class="page-content">
      <!-- Not installed warning -->
      <div v-if="!store.scoopInstalled && !store.loading.global" class="alert alert--warning mb-3">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M8 1L1 14h14L8 1Z" stroke="currentColor" stroke-width="1.2"/><path d="M8 6v4M8 12v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        未检测到 Scoop。请前往设置页面安装 Scoop。
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card stat-card--cyan">
          <div class="stat-label">已安装包</div>
          <div class="stat-value">{{ store.stats.installed }}</div>
          <div class="stat-desc">个软件包</div>
        </div>
        <div class="stat-card stat-card--amber">
          <div class="stat-label">可更新</div>
          <div class="stat-value">{{ store.stats.updates }}</div>
          <div class="stat-desc">待更新包</div>
        </div>
        <div class="stat-card stat-card--green">
          <div class="stat-label">Buckets</div>
          <div class="stat-value">{{ store.stats.buckets }}</div>
          <div class="stat-desc">软件源</div>
        </div>
        <div class="stat-card stat-card--purple">
          <div class="stat-label">状态</div>
          <div class="stat-value" style="font-size:18px;padding-top:6px;">
            <span v-if="store.scoopInstalled" style="color:var(--green)">正常</span>
            <span v-else style="color:var(--red)">离线</span>
          </div>
          <div class="stat-desc">运行状态</div>
        </div>
      </div>

      <!-- Grid: quick actions + system info -->
      <div class="grid-2" style="margin-bottom:16px;">
        <!-- Quick actions -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">快速操作</span>
          </div>
          <div style="padding:16px;display:flex;flex-direction:column;gap:10px;">
            <button class="btn btn--primary" @click="doUpdateAll" :disabled="!!store.activeOperation">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M2 8a6 6 0 1 0 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M2 4v4h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              更新所有包
            </button>
            <button class="btn btn--ghost" @click="doCleanup" :disabled="!!store.activeOperation">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M3 4h10M6 4V2h4v2M5 4l.5 8M11 4l-.5 8M8 4v8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
              清理旧版本
            </button>
            <button class="btn btn--ghost" @click="goSearch">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><circle cx="7" cy="7" r="4.5" stroke="currentColor" stroke-width="1.2"/><path d="M10.5 10.5L14 14" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
              搜索软件
            </button>
            <button class="btn btn--ghost" @click="doExport">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none"><path d="M8 1v9M5 7l3 3 3-3M2 11v2a1 1 0 001 1h10a1 1 0 001-1v-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>
              导出包列表
            </button>
          </div>
        </div>

        <!-- System info -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">系统信息</span>
            <button class="btn btn--ghost btn--sm" @click="refreshSysInfo">
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none"><path d="M2 8a6 6 0 1 0 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M2 4v4h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
              刷新
            </button>
          </div>
          <div style="padding:14px;">
            <div v-if="loadingSys" class="flex items-center gap-2" style="color:var(--text-2);font-size:12px;padding:10px 0;">
              <div class="spinner"></div> 加载中...
            </div>
            <table v-else style="width:100%;border-collapse:collapse;">
              <tr v-for="(val, key) in sysInfoDisplay" :key="key" style="border-bottom:1px solid var(--border);">
                <td style="padding:7px 8px;font-family:var(--font-mono);font-size:10px;color:var(--text-2);text-transform:uppercase;letter-spacing:.08em;width:90px;">{{ key }}</td>
                <td style="padding:7px 8px;font-family:var(--font-mono);font-size:11px;color:var(--text-0);">{{ val }}</td>
              </tr>
            </table>
          </div>
        </div>
      </div>

      <!-- Recent terminal output -->
      <div class="card" v-if="store.terminalLines.length > 0">
        <div class="card-header">
          <span class="card-title">输出</span>
          <button class="btn btn--ghost btn--sm" @click="store.terminalClear()">清空</button>
        </div>
        <div class="terminal-output" ref="termRef">
          <span v-for="line in store.terminalLines" :key="line.id"
            class="line" :class="`line--${line.type}`">{{ line.text }}</span>
          <span class="cursor"></span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useScoopStore } from '../stores/scoop.js'
import { getSystemInfo, exportPackageList } from '../wails.js'

const store = useScoopStore()
const router = useRouter()
const termRef = ref(null)
const loadingSys = ref(false)

const sysInfoDisplay = computed(() => {
  const info = store.systemInfo
  const map = {
    'OS': info.os,
    'ARCH': info.arch,
    'USER': info.user,
    'HOST': info.computer,
    'PWSH': info.pwsh,
    'GIT': info.git,
  }
  return Object.fromEntries(Object.entries(map).filter(([,v]) => v))
})

async function refreshSysInfo() {
  loadingSys.value = true
  try {
    store.systemInfo = await getSystemInfo()
  } finally {
    loadingSys.value = false
  }
}

async function doUpdateAll() {
  await store.updateAllPackages()
}

async function doCleanup() {
  await store.cleanup()
}

function goSearch() {
  router.push('/search')
}

async function doExport() {
  const data = await exportPackageList()
  const blob = new Blob([data], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'scoop-packages.json'
  a.click()
}

watch(() => store.terminalLines.length, () => {
  nextTick(() => {
    if (termRef.value) termRef.value.scrollTop = termRef.value.scrollHeight
  })
})
</script>
