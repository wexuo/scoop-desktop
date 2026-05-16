<template>
  <div class="main-view">
    <div class="page-header">
      <div class="page-title">Bucket 管理</div>
      <div class="page-subtitle">管理 Scoop 软件源</div>
    </div>

    <div class="toolbar">
      <button class="btn btn--primary" @click="showAdd = true">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path d="M8 1v14M1 8h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        添加 Bucket
      </button>
      <button class="btn btn--ghost" @click="loadBuckets" :disabled="store.loading.buckets">
        <div v-if="store.loading.buckets" class="spinner" style="width:12px;height:12px;border-width:1.5px;"></div>
        <svg v-else width="12" height="12" viewBox="0 0 16 16" fill="none">
          <path d="M2 8a6 6 0 1 0 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M2 4v4h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        刷新
      </button>
    </div>

    <div class="page-content" style="padding-top:12px;">
      <div class="grid-2" style="margin-bottom:16px;">
        <!-- Installed buckets -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">已添加的 Bucket</span>
            <span class="badge badge--installed">{{ store.buckets.length }}</span>
          </div>

          <div v-if="store.loading.buckets" style="padding:30px;text-align:center;">
            <div class="spinner" style="margin:0 auto 10px;"></div>
            <div style="color:var(--text-2);font-size:12px;">加载中...</div>
          </div>

          <div v-else-if="store.buckets.length === 0" class="empty-state" style="padding:30px 20px;">
            <div class="empty-state__icon" style="font-size:32px;">🪣</div>
            <div class="empty-state__text">尚未添加任何 Bucket</div>
          </div>

          <div v-else>
            <div v-for="bucket in store.buckets" :key="bucket.name" class="bucket-item">
              <div class="bucket-item__info">
                <div class="bucket-item__name">{{ bucket.name }}</div>
                <div class="bucket-item__url">{{ bucket.source || '官方源' }}</div>
              </div>
              <div class="flex items-center gap-2">
                <span v-if="isOfficial(bucket.name)" class="badge badge--installed">官方</span>
                <button class="btn btn--danger btn--sm"
                  @click="confirmRemove(bucket)"
                  :disabled="removing === bucket.name">
                  <div v-if="removing === bucket.name" class="spinner" style="width:10px;height:10px;border-width:1.5px;border-top-color:var(--red);"></div>
                  <svg v-else width="11" height="11" viewBox="0 0 16 16" fill="none">
                    <path d="M3 4h10M6 4V2h4v2M5 4l.5 8M11 4l-.5 8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
                  </svg>
                  移除
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Known buckets -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">官方 Bucket 列表</span>
            <button class="btn btn--ghost btn--sm" @click="loadKnown" :disabled="loadingKnown">
              刷新
            </button>
          </div>

          <div v-if="loadingKnown" style="padding:30px;text-align:center;">
            <div class="spinner" style="margin:0 auto 10px;"></div>
          </div>

          <div v-else>
            <div v-for="kb in knownBuckets" :key="kb.name" class="bucket-item">
              <div class="bucket-item__info">
                <div class="bucket-item__name">{{ kb.name }}</div>
                <div class="bucket-item__url">{{ bucketDescriptions[kb.name] || '官方仓库' }}</div>
              </div>
              <div>
                <span v-if="isAdded(kb.name)" class="badge badge--installed">已添加</span>
                <button v-else class="btn btn--ghost btn--sm"
                  @click="doAddKnown(kb.name)"
                  :disabled="adding === kb.name">
                  <div v-if="adding === kb.name" class="spinner" style="width:10px;height:10px;border-width:1.5px;"></div>
                  <span v-else>+ 添加</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Terminal output -->
      <div class="card" v-if="store.terminalLines.length > 0">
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

    <!-- Add bucket modal -->
    <Teleport to="body">
      <div v-if="showAdd" class="modal-overlay" @click.self="showAdd=false">
        <div class="modal">
          <div class="modal__title">添加自定义 Bucket</div>
          <div class="modal__body">
            <div style="margin-bottom:12px;">
              <label style="font-size:11px;color:var(--text-2);font-family:var(--font-mono);display:block;margin-bottom:6px;">BUCKET 名称 *</label>
              <input class="input" v-model="addForm.name" placeholder="如: my-bucket" />
            </div>
            <div>
              <label style="font-size:11px;color:var(--text-2);font-family:var(--font-mono);display:block;margin-bottom:6px;">Git 仓库 URL（可选）</label>
              <input class="input" v-model="addForm.url" placeholder="https://github.com/user/scoop-bucket" />
            </div>
          </div>
          <div class="modal__actions">
            <button class="btn btn--ghost" @click="showAdd=false">取消</button>
            <button class="btn btn--primary" @click="doAddCustom" :disabled="!addForm.name.trim() || adding">
              <div v-if="adding" class="spinner" style="width:12px;height:12px;border-width:1.5px;border-top-color:#000;"></div>
              添加
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Confirm remove modal -->
    <Teleport to="body">
      <div v-if="removePkg" class="modal-overlay" @click.self="removePkg=null">
        <div class="modal">
          <div class="modal__title">确认移除 Bucket</div>
          <div class="modal__body">
            确定要移除 Bucket <code>{{ removePkg.name }}</code> 吗？已安装的来自此 Bucket 的包不会被删除。
          </div>
          <div class="modal__actions">
            <button class="btn btn--ghost" @click="removePkg=null">取消</button>
            <button class="btn btn--danger" @click="doRemove(removePkg.name)">移除</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useScoopStore } from '../stores/scoop.js'
import { getKnownBuckets } from '../wails.js'

const store = useScoopStore()
const knownBuckets = ref([])
const loadingKnown = ref(false)
const showAdd = ref(false)
const addForm = ref({ name: '', url: '' })
const adding = ref('')
const removing = ref('')
const removePkg = ref(null)
const termRef = ref(null)

const officialBuckets = ['main', 'extras', 'versions', 'nirsoft', 'sysinternals', 'php', 'nerd-fonts', 'nonportable', 'java', 'games']

const bucketDescriptions = {
  main: '核心工具包 (git, node, python...)',
  extras: '扩展应用 (vscode, firefox...)',
  versions: '历史版本',
  nirsoft: 'NirSoft 系统工具',
  sysinternals: 'Microsoft Sysinternals 工具',
  php: 'PHP 各版本',
  'nerd-fonts': 'Nerd Fonts 字体包',
  nonportable: '非便携安装程序',
  java: 'Java JDK/JRE',
  games: '游戏及相关工具',
}

function isOfficial(name) { return officialBuckets.includes(name) }
function isAdded(name) { return store.buckets.some(b => b.name === name) }

async function loadBuckets() { await store.fetchBuckets() }

async function loadKnown() {
  loadingKnown.value = true
  try {
    knownBuckets.value = await getKnownBuckets()
  } finally {
    loadingKnown.value = false
  }
}

async function doAddKnown(name) {
  adding.value = name
  try {
    await store.addBucket(name, '')
  } finally {
    adding.value = ''
  }
}

async function doAddCustom() {
  if (!addForm.value.name.trim()) return
  adding.value = 'custom'
  try {
    await store.addBucket(addForm.value.name.trim(), addForm.value.url.trim())
    showAdd.value = false
    addForm.value = { name: '', url: '' }
  } finally {
    adding.value = ''
  }
}

function confirmRemove(bucket) { removePkg.value = bucket }

async function doRemove(name) {
  removePkg.value = null
  removing.value = name
  try {
    await store.removeBucket(name)
  } finally {
    removing.value = ''
  }
}

watch(() => store.terminalLines.length, () => {
  nextTick(() => {
    if (termRef.value) termRef.value.scrollTop = termRef.value.scrollHeight
  })
})

onMounted(() => {
  if (store.buckets.length === 0) loadBuckets()
  loadKnown()
})
</script>

<style scoped>
.bucket-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 16px;
  border-bottom: 1px solid var(--border);
  transition: background 0.15s;
}
.bucket-item:last-child { border-bottom: none; }
.bucket-item:hover { background: var(--bg-2); }
.bucket-item__name {
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 600;
  color: var(--text-0);
}
.bucket-item__url {
  font-size: 11px;
  color: var(--text-2);
  margin-top: 2px;
  font-family: var(--font-mono);
}
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.7);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000; backdrop-filter: blur(4px);
}
.modal {
  background: var(--bg-2); border: 1px solid var(--border-bright);
  border-radius: var(--radius); padding: 24px; width: 400px; max-width: 90vw;
}
.modal__title { font-size: 15px; font-weight: 700; color: var(--text-0); margin-bottom: 16px; font-family: var(--font-mono); }
.modal__body { font-size: 13px; color: var(--text-1); margin-bottom: 20px; line-height: 1.6; }
.modal__actions { display: flex; gap: 8px; justify-content: flex-end; }
</style>
