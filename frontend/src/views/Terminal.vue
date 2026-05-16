<template>
  <div class="main-view">
    <div class="page-header">
      <div class="page-title">终端</div>
      <div class="page-subtitle">Scoop 命令执行与输出</div>
    </div>

    <div class="toolbar">
      <div class="search-bar" style="flex:1;">
        <svg class="search-bar__icon" width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M4 6l3 2.5L4 11M8.5 11H12" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"
            stroke-linejoin="round" />
        </svg>
        <input class="input" v-model="cmdInput" @keyup.enter="runCmd" placeholder="输入 scoop 命令，如: scoop install git"
          style="font-family:var(--font-mono);" />
      </div>
      <button class="btn btn--primary" @click="runCmd" :disabled="running || !cmdInput.trim()">
        <div v-if="running" class="spinner" style="width:12px;height:12px;border-width:1.5px;border-top-color:#000;">
        </div>
        <svg v-else width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path d="M3 2l12 6-12 6V2z" fill="currentColor" />
        </svg>
        执行
      </button>
      <button class="btn btn--ghost" @click="clearAll">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path d="M3 4h10M6 4V2h4v2M5 4l.5 8M11 4l-.5 8M8 4v8" stroke="currentColor" stroke-width="1.2"
            stroke-linecap="round" />
        </svg>
        清空
      </button>
    </div>

    <div class="page-content" style="padding-top:12px;display:flex;flex-direction:column;gap:12px;">
      <div class="card">
        <div class="card-header">
          <span class="card-title">快捷命令</span>
        </div>
        <div style="padding:12px;display:flex;flex-wrap:wrap;gap:8px;">
          <button v-for="cmd in quickCmds" :key="cmd.label" class="quick-cmd-btn" @click="runQuickCmd(cmd.cmd)"
            :disabled="running" :data-tooltip="cmd.desc">
            {{ cmd.label }}
          </button>
        </div>
      </div>

      <div class="card" style="flex:1;display:flex;flex-direction:column;">
        <div class="card-header">
          <div class="flex items-center gap-2">
            <span class="card-title">输出</span>
            <div v-if="running" class="flex items-center gap-2"
              style="color:var(--green);font-size:11px;font-family:var(--font-mono);">
              <div class="spinner" style="width:10px;height:10px;border-width:1.5px;border-top-color:var(--green);">
              </div>
              执行中...
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span style="font-size:10px;font-family:var(--font-mono);color:var(--text-3);">{{ lines.length }} 行</span>
            <button class="btn btn--ghost btn--sm" @click="copyAll">
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                <rect x="5" y="5" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.2" />
                <path d="M3 11V3h8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
              </svg>
              复制
            </button>
            <button class="btn btn--ghost btn--sm" @click="clearAll">清空</button>
          </div>
        </div>

        <div class="terminal-output" ref="termRef"
          style="flex:1;height:400px;border-radius:0;border:none;border-top:1px solid var(--border);">
          <div v-if="lines.length === 0"
            style="color:var(--text-3);font-family:var(--font-mono);font-size:12px;padding:10px 0;">
            # 在上方输入命令后按回车执行，或点击快捷命令<br>
            # 所有命令将在 PowerShell 中执行
          </div>
          <template v-else>
            <div v-for="(grp, gi) in lineGroups" :key="gi" style="margin-bottom:8px;">
              <div class="cmd-line">
                <span style="color:var(--accent);">$ </span>
                <span style="color:var(--amber);"> {{ grp.cmd }}</span>
              </div>
              <span v-for="(line, li) in grp.lines" :key="li" class="line" :class="`line--${line.type}`">{{ line.text }}
              </span>
            </div>
          </template>
          <span class="cursor" v-if="running"></span>
        </div>
      </div>

      <div class="card" v-if="history.length > 0">
        <div class="card-header">
          <span class="card-title">命令历史</span>
          <button class="btn btn--ghost btn--sm" @click="history = []">清除</button>
        </div>
        <div style="max-height:150px;overflow-y:auto;">
          <div v-for="(h, i) in [...history].reverse()" :key="i" class="history-item" @click="cmdInput = h">
            <svg width="11" height="11" viewBox="0 0 16 16" fill="none" style="color:var(--text-3);flex-shrink:0;">
              <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.2" />
              <path d="M8 5v3l2 2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
            </svg>
            {{ h }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { onEvent } from '../wails.js'

const cmdInput = ref('')
const running = ref(false)
const termRef = ref(null)
const history = ref([])
const historyIdx = ref(-1)
const lineGroups = ref([])
const lines = ref([])

const quickCmds = [
  { label: 'scoop update', cmd: 'scoop update', desc: '更新 Scoop 本身' },
  { label: 'scoop status', cmd: 'scoop status', desc: '检查可更新的包' },
  { label: 'scoop list', cmd: 'scoop list', desc: '列出已安装的包' },
  { label: 'scoop update *', cmd: 'scoop update *', desc: '更新所有包' },
  { label: 'scoop cleanup *', cmd: 'scoop cleanup *', desc: '清理旧版本' },
  { label: 'scoop bucket list', cmd: 'scoop bucket list', desc: '列出所有 Bucket' },
  { label: 'scoop checkup', cmd: 'scoop checkup', desc: '检查环境配置' },
  { label: 'scoop --version', cmd: 'scoop --version', desc: '查看版本' },
]

function classifyLine(text) {
  const lower = text.toLowerCase()
  if (lower.includes('error') || lower.includes('fail')) return 'error'
  if (lower.includes('warn')) return 'warn'
  if (lower.startsWith('✓') || lower.includes('success')) return 'info'
  return 'normal'
}

function appendOutput(group, text, fallbackType = 'normal') {
  for (const rawLine of String(text).split('\n')) {
    const line = rawLine.trimEnd()
    if (!line.trim()) continue
    const type = fallbackType === 'normal' ? classifyLine(line) : fallbackType
    const entry = { text: line, type }
    group.lines.push(entry)
    lines.value.push(entry)
  }
}

async function runCmd() {
  const cmd = cmdInput.value.trim()
  if (!cmd || running.value) return

  history.value.push(cmd)
  if (history.value.length > 50) history.value.shift()
  historyIdx.value = -1

  cmdInput.value = ''
  running.value = true

  const group = { cmd, lines: [] }
  lineGroups.value.push(group)
  lines.value.push({ text: `> ${cmd}`, type: 'info' })

  const off = onEvent('install:output', (data) => {
    appendOutput(group, data)
  })

  try {
    const isBrowser = !window.go
    let result
    if (isBrowser) {
      await new Promise(r => setTimeout(r, 800))
      result = { success: true, output: `Running: ${cmd}\nOutput line 1\nOutput line 2\nDone.` }
    } else if (window.go?.main?.App?.RunCommand) {
      result = await window.go.main.App.RunCommand(cmd)
    } else {
      result = { success: false, output: '', error: 'RunCommand is unavailable' }
    }

    if (result && !result.success) {
      if (!result?.output) {
        appendOutput(group, `✗ ${result.error || 'Command failed'}`, 'error')
      }
    }
  } finally {
    off()
    running.value = false
    scrollDown()
  }
}

function runQuickCmd(cmd) {
  cmdInput.value = cmd
  runCmd()
}

function clearAll() {
  lineGroups.value = []
  lines.value = []
}

async function copyAll() {
  const text = lines.value.map(l => l.text).join('\n')
  try {
    await navigator.clipboard.writeText(text)
  } catch (e) { }
}

function scrollDown() {
  nextTick(() => {
    if (termRef.value) termRef.value.scrollTop = termRef.value.scrollHeight
  })
}

watch(lines, scrollDown)
</script>

<style scoped>
.quick-cmd-btn {
  padding: 5px 12px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--accent);
  cursor: pointer;
  transition: all 0.15s;
}

.quick-cmd-btn:hover:not(:disabled) {
  background: var(--accent-dim);
  border-color: var(--accent);
}

.quick-cmd-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.cmd-line {
  font-family: var(--font-mono);
  font-size: 12px;
  margin-bottom: 2px;
  padding: 2px 0;
  border-bottom: 1px solid var(--bg-3);
  margin-bottom: 4px;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-1);
  cursor: pointer;
  border-bottom: 1px solid var(--border);
  transition: background 0.15s;
}

.history-item:hover {
  background: var(--bg-2);
  color: var(--accent);
}

.history-item:last-child {
  border-bottom: none;
}
</style>
