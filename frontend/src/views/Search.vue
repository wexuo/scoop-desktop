<template>
  <div class="main-view">
    <div class="page-header">
      <div class="page-title">搜索安装</div>
      <div class="page-subtitle">在 Scoop 仓库中搜索并安装软件</div>
    </div>

    <!-- Search bar -->
    <div class="toolbar">
      <div class="search-bar" style="flex:1;">
        <svg class="search-bar__icon" width="14" height="14" viewBox="0 0 16 16" fill="none">
          <circle cx="7" cy="7" r="4.5" stroke="currentColor" stroke-width="1.2"/>
          <path d="M10.5 10.5L14 14" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        </svg>
        <input class="input" v-model="query" @keyup.enter="doSearch"
          placeholder="搜索软件包，如: git, nodejs, vscode..." />
      </div>
      <button class="btn btn--primary" @click="doSearch" :disabled="searching || !query.trim()">
        <div v-if="searching" class="spinner" style="width:12px;height:12px;border-width:1.5px;border-top-color:#000;"></div>
        <svg v-else width="12" height="12" viewBox="0 0 16 16" fill="none">
          <circle cx="7" cy="7" r="4.5" stroke="currentColor" stroke-width="1.2"/>
          <path d="M10.5 10.5L14 14" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
        </svg>
        搜索
      </button>
    </div>

    <div class="page-content" style="padding-top:12px;">

      <!-- Quick install bar -->
      <div class="card mb-3">
        <div class="card-header">
          <span class="card-title">快速安装</span>
          <span style="font-size:11px;color:var(--text-2);font-family:var(--font-mono);">直接输入包名安装</span>
        </div>
        <div style="padding:14px;display:flex;gap:10px;">
          <input class="input" v-model="quickInstallName" @keyup.enter="doQuickInstall"
            placeholder="包名，如: git" style="flex:1;" />
          <button class="btn btn--success" @click="doQuickInstall"
            :disabled="!quickInstallName.trim() || !!store.activeOperation">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path d="M8 1v9M5 7l3 3 3-3M2 11v2a1 1 0 001 1h10a1 1 0 001-1v-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
            </svg>
            安装
          </button>
        </div>
      </div>

      <!-- Popular packages -->
      <div v-if="!searched" class="card mb-3">
        <div class="card-header">
          <span class="card-title">热门软件</span>
        </div>
        <div style="padding:14px;display:flex;flex-wrap:wrap;gap:8px;">
          <button v-for="pkg in popularPackages" :key="pkg.name"
            class="popular-tag" @click="installPopular(pkg.name)"
            :disabled="!!store.activeOperation">
            <span>{{ pkg.icon }}</span>
            <span>{{ pkg.name }}</span>
          </button>
        </div>
      </div>

      <!-- Search results -->
      <div v-if="searched" class="card">
        <div class="card-header">
          <span class="card-title">搜索结果</span>
          <span style="font-size:11px;color:var(--text-2);font-family:var(--font-mono);">找到 {{ results.length }} 个结果</span>
        </div>

        <div v-if="results.length === 0" class="empty-state">
          <div class="empty-state__icon">🔍</div>
          <div class="empty-state__text">未找到 "{{ lastQuery }}"</div>
          <div class="empty-state__sub">尝试其他关键词，或检查 Bucket 是否已添加</div>
        </div>

        <div v-else style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>包名</th>
                <th>版本</th>
                <th>Bucket</th>
                <th style="text-align:right;">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="pkg in results" :key="pkg.name">
                <td class="pkg-name">{{ pkg.name }}</td>
                <td><span class="version-tag">{{ pkg.version || '—' }}</span></td>
                <td><span class="bucket-tag">{{ pkg.source || pkg.bucket || 'main' }}</span></td>
                <td>
                  <div class="actions">
                    <span v-if="isInstalled(pkg.name)" class="badge badge--installed">已安装</span>
                    <button v-else class="btn btn--success btn--sm"
                      @click="doInstall(pkg.name)"
                      :disabled="!!store.activeOperation || installing === pkg.name">
                      <div v-if="installing === pkg.name" class="spinner" style="width:10px;height:10px;border-width:1.5px;border-top-color:var(--green);"></div>
                      <svg v-else width="11" height="11" viewBox="0 0 16 16" fill="none">
                        <path d="M8 1v9M5 7l3 3 3-3M2 11v2a1 1 0 001 1h10a1 1 0 001-1v-2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
                      </svg>
                      安装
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
          <span class="card-title">安装输出</span>
          <div class="flex items-center gap-2">
            <div v-if="store.activeOperation" class="flex items-center gap-2" style="color:var(--green);font-size:11px;font-family:var(--font-mono);">
              <div class="spinner" style="width:10px;height:10px;border-width:1.5px;border-top-color:var(--green);"></div>
              {{ store.activeOperation.name }} 安装中...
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
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useScoopStore } from '../stores/scoop.js'
import { searchPackages } from '../wails.js'

const store = useScoopStore()
const query = ref('')
const quickInstallName = ref('')
const searching = ref(false)
const results = ref([])
const searched = ref(false)
const lastQuery = ref('')
const installing = ref('')
const termRef = ref(null)

const popularPackages = [
  { name: 'git', icon: '🌿' },
  { name: 'nodejs', icon: '🟢' },
  { name: 'python', icon: '🐍' },
  { name: 'vscode', icon: '💙' },
  { name: '7zip', icon: '📦' },
  { name: 'neovim', icon: '✏️' },
  { name: 'ripgrep', icon: '🔍' },
  { name: 'fzf', icon: '⚡' },
  { name: 'starship', icon: '🚀' },
  { name: 'lazygit', icon: '🦥' },
  { name: 'curl', icon: '🌐' },
  { name: 'wget', icon: '📥' },
  { name: 'go', icon: '🐹' },
  { name: 'rustup', icon: '🦀' },
  { name: 'jq', icon: '🔧' },
  { name: 'bat', icon: '🦇' },
]

const installedNames = computed(() => new Set(store.packages.map(p => p.name)))
function isInstalled(name) {
  return installedNames.value.has(name)
}

async function doSearch() {
  if (!query.value.trim()) return
  searching.value = true
  lastQuery.value = query.value
  try {
    results.value = await searchPackages(query.value)
    searched.value = true
  } finally {
    searching.value = false
  }
}

async function doInstall(name) {
  installing.value = name
  try {
    await store.installPackage(name)
  } finally {
    installing.value = ''
  }
}

async function doQuickInstall() {
  if (!quickInstallName.value.trim()) return
  const name = quickInstallName.value.trim()
  quickInstallName.value = ''
  await store.installPackage(name)
}

async function installPopular(name) {
  await store.installPackage(name)
}

watch(() => store.terminalLines.length, () => {
  nextTick(() => {
    if (termRef.value) termRef.value.scrollTop = termRef.value.scrollHeight
  })
})

onMounted(() => {
  if (store.packages.length === 0) store.fetchPackages()
})
</script>

<style scoped>
.popular-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: 20px;
  font-size: 12px;
  font-family: var(--font-mono);
  color: var(--text-1);
  cursor: pointer;
  transition: all 0.15s;
}
.popular-tag:hover:not(:disabled) {
  background: var(--bg-3);
  border-color: var(--accent);
  color: var(--accent);
}
.popular-tag:disabled { opacity: 0.4; cursor: not-allowed; }
</style>
