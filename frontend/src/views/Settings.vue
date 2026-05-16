<template>
  <div class="main-view">
    <div class="page-header">
      <div class="page-title">设置</div>
      <div class="page-subtitle">Scoop 环境配置与管理</div>
    </div>

    <div class="page-content">

      <!-- Scoop install status -->
      <div class="card mb-3">
        <div class="card-header">
          <span class="card-title">Scoop 状态</span>
          <span :class="['badge', store.scoopInstalled ? 'badge--installed' : 'badge--error']">
            {{ store.scoopInstalled ? '已安装' : '未安装' }}
          </span>
        </div>
        <div style="padding:18px;">
          <div v-if="store.scoopInstalled" class="grid-2">
            <div>
              <div class="info-row">
                <span class="info-label">版本</span>
                <code>{{ store.scoopVersion || '—' }}</code>
              </div>
              <div class="info-row">
                <span class="info-label">安装目录</span>
                <code style="font-size:10px;">{{ config.scoopRoot || '—' }}</code>
              </div>
              <div class="info-row">
                <span class="info-label">全局目录</span>
                <code style="font-size:10px;">{{ config.scoopGlobalRoot || '—' }}</code>
              </div>
              <div class="info-row">
                <span class="info-label">上次更新</span>
                <code style="font-size:10px;">{{ formatDate(config.lastUpdate) }}</code>
              </div>
            </div>
            <div class="flex flex-col gap-2">
              <button class="btn btn--ghost" @click="doScoopUpdate">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path d="M2 8a6 6 0 1 0 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  <path d="M2 4v4h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                更新 Scoop 本身
              </button>
              <button class="btn btn--ghost" @click="doCheckup">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path d="M5 8l2 2 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                  <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.2"/>
                </svg>
                诊断检查
              </button>
              <button class="btn btn--amber" @click="doCleanup">
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                  <path d="M3 4h10M6 4V2h4v2M5 4l.5 8M11 4l-.5 8M8 4v8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
                </svg>
                清理旧版本
              </button>
            </div>
          </div>

          <div v-else>
            <div class="alert alert--warning mb-3">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M8 1L1 14h14L8 1Z" stroke="currentColor" stroke-width="1.2"/>
                <path d="M8 6v4M8 12v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
              未检测到 Scoop，点击下方按钮安装。
            </div>
            <button class="btn btn--primary" @click="doInstallScoop" :disabled="installing">
              <div v-if="installing" class="spinner" style="width:12px;height:12px;border-width:1.5px;border-top-color:#000;"></div>
              <svg v-else width="12" height="12" viewBox="0 0 16 16" fill="none">
                <path d="M8 1v9M5 7l3 3 3-3M2 11v2a1 1 0 001 1h10a1 1 0 001-1v-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
              </svg>
              {{ installing ? '安装中...' : '安装 Scoop' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Proxy settings -->
      <div class="card mb-3">
        <div class="card-header">
          <span class="card-title">网络代理</span>
        </div>
        <div style="padding:18px;">
          <div style="margin-bottom:12px;font-size:12px;color:var(--text-2);">
            设置 Scoop 下载使用的代理。格式：<code>host:port</code> 或 <code>user:password@host:port</code>
          </div>
          <div class="flex gap-3">
            <input class="input" v-model="proxyInput"
              placeholder="如: 127.0.0.1:7890 或留空禁用" style="flex:1;" />
            <button class="btn btn--primary" @click="saveProxy" :disabled="savingProxy">
              <div v-if="savingProxy" class="spinner" style="width:12px;height:12px;border-width:1.5px;border-top-color:#000;"></div>
              保存
            </button>
            <button class="btn btn--ghost" @click="clearProxy" v-if="proxyInput">
              清除
            </button>
          </div>
          <div v-if="proxySaved" class="alert alert--success mt-2">
            ✓ 代理设置已保存
          </div>
        </div>
      </div>

      <!-- Environment variables -->
      <div class="card mb-3">
        <div class="card-header">
          <span class="card-title">环境变量</span>
        </div>
        <div style="padding:18px;">
          <div style="margin-bottom:12px;font-size:12px;color:var(--text-2);">
            当前 Scoop 相关环境变量
          </div>
          <table style="width:100%;border-collapse:collapse;">
            <tr v-for="(val, key) in envVars" :key="key" style="border-bottom:1px solid var(--border);">
              <td style="padding:8px 10px;font-family:var(--font-mono);font-size:11px;color:var(--amber);width:160px;">{{ key }}</td>
              <td style="padding:8px 10px;font-family:var(--font-mono);font-size:11px;color:var(--text-1);">{{ val || '(未设置)' }}</td>
            </tr>
          </table>
        </div>
      </div>

      <!-- Execution Policy -->
      <div class="card mb-3">
        <div class="card-header">
          <span class="card-title">PowerShell 执行策略</span>
        </div>
        <div style="padding:18px;">
          <div style="margin-bottom:10px;font-size:12px;color:var(--text-2);">
            Scoop 需要 <code>RemoteSigned</code> 或更宽松的执行策略。
          </div>
          <div class="flex gap-3 items-center">
            <button class="btn btn--ghost" @click="checkPolicy">检查当前策略</button>
            <button class="btn btn--amber" @click="setPolicy">
              设为 RemoteSigned
            </button>
            <span v-if="policyStatus" class="badge"
              :class="policyStatus.includes('RemoteSigned') || policyStatus.includes('Unrestricted') ? 'badge--installed' : 'badge--error'">
              {{ policyStatus }}
            </span>
          </div>
        </div>
      </div>

      <!-- Danger zone -->
      <div class="card" style="border-color:rgba(255,71,87,0.2);">
        <div class="card-header" style="background:var(--red-dim);">
          <span class="card-title" style="color:var(--red);">危险操作</span>
        </div>
        <div style="padding:18px;">
          <div style="margin-bottom:14px;">
            <div style="font-size:13px;font-weight:600;color:var(--text-0);margin-bottom:4px;">重置 Scoop</div>
            <div style="font-size:12px;color:var(--text-2);margin-bottom:10px;">清理所有缓存和临时文件。不会卸载已安装的软件。</div>
            <button class="btn btn--danger" @click="doReset">清理缓存</button>
          </div>
        </div>
      </div>

      <!-- Terminal output -->
      <div class="card mt-4" v-if="store.terminalLines.length > 0">
        <div class="card-header">
          <span class="card-title">操作输出</span>
          <button class="btn btn--ghost btn--sm" @click="store.terminalClear()">清空</button>
        </div>
        <div class="terminal-output" ref="termRef">
          <span v-for="line in store.terminalLines" :key="line.id"
            class="line" :class="`line--${line.type}`">{{ line.text }}
</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useScoopStore } from '../stores/scoop.js'
import { getScoopConfig, setScoopProxy, installScoop, checkScoopInstalled, getScoopVersion } from '../wails.js'

const store = useScoopStore()
const config = ref({})
const proxyInput = ref('')
const savingProxy = ref(false)
const proxySaved = ref(false)
const installing = ref(false)
const policyStatus = ref('')
const termRef = ref(null)

const envVars = computed(() => ({
  'SCOOP': config.value.scoopRoot || '',
  'SCOOP_GLOBAL': config.value.scoopGlobalRoot || '',
  'PATH (scoop)': config.value.scoopRoot ? config.value.scoopRoot + '\\shims' : '',
}))

function formatDate(d) {
  if (!d) return '—'
  try { return new Date(d).toLocaleString('zh-CN') } catch { return d }
}

async function loadConfig() {
  config.value = await getScoopConfig()
  proxyInput.value = config.value.proxy || ''
}

async function saveProxy() {
  savingProxy.value = true
  proxySaved.value = false
  try {
    await setScoopProxy(proxyInput.value.trim())
    proxySaved.value = true
    setTimeout(() => { proxySaved.value = false }, 3000)
    await loadConfig()
  } finally {
    savingProxy.value = false
  }
}

function clearProxy() {
  proxyInput.value = ''
  saveProxy()
}

async function doInstallScoop() {
  installing.value = true
  store.terminalClear()
  store.terminalAppend('> Installing Scoop...', 'info')
  try {
    const result = await installScoop()
    if (result.success) {
      store.terminalAppend('✓ Scoop installed successfully!', 'info')
      store.scoopInstalled = await checkScoopInstalled()
      store.scoopVersion = await getScoopVersion()
      await loadConfig()
    } else {
      store.terminalAppend(`✗ ${result.error}`, 'error')
    }
  } finally {
    installing.value = false
  }
}

async function doScoopUpdate() {
  store.terminalClear()
  store.terminalAppend('> scoop update', 'info')
  const isBrowser = !window.go
  if (isBrowser) {
    await new Promise(r => setTimeout(r, 800))
    store.terminalAppend('Scoop was updated successfully!', 'normal')
    return
  }
  const result = await window.go.main.App.RunCommand('scoop update')
  store.terminalAppend(result.output || 'Done', 'normal')
}

async function doCheckup() {
  store.terminalClear()
  store.terminalAppend('> scoop checkup', 'info')
  const isBrowser = !window.go
  if (isBrowser) {
    await new Promise(r => setTimeout(r, 600))
    store.terminalAppend('No issues found.', 'normal')
    return
  }
  const result = await window.go.main.App.RunCommand('scoop checkup')
  store.terminalAppend(result.output || 'Done', 'normal')
}

async function doCleanup() {
  await store.cleanup()
}

async function checkPolicy() {
  const isBrowser = !window.go
  if (isBrowser) {
    policyStatus.value = 'RemoteSigned'
    return
  }
  const r = await window.go.main.App.RunCommand('Get-ExecutionPolicy -Scope CurrentUser')
  policyStatus.value = r.output?.trim() || 'Unknown'
}

async function setPolicy() {
  const isBrowser = !window.go
  if (isBrowser) {
    policyStatus.value = 'RemoteSigned'
    return
  }
  await window.go.main.App.RunCommand('Set-ExecutionPolicy RemoteSigned -Scope CurrentUser -Force')
  await checkPolicy()
}

async function doReset() {
  store.terminalClear()
  store.terminalAppend('> scoop cache rm *', 'info')
  const isBrowser = !window.go
  if (isBrowser) {
    await new Promise(r => setTimeout(r, 600))
    store.terminalAppend('Cache cleared.', 'normal')
    return
  }
  const r = await window.go.main.App.RunCommand('scoop cache rm *')
  store.terminalAppend(r.output || 'Done', 'normal')
}

watch(() => store.terminalLines.length, () => {
  nextTick(() => {
    if (termRef.value) termRef.value.scrollTop = termRef.value.scrollHeight
  })
})

onMounted(loadConfig)
</script>

<style scoped>
.info-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px solid var(--border);
}
.info-row:last-child { border-bottom: none; }
.info-label {
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--text-2);
  min-width: 80px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
</style>
