<template>
  <div class="app-shell">
    <!-- Titlebar -->
    <div class="titlebar">
      <div class="titlebar__logo">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/>
          <path d="M8 21h8M12 17v4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M7 8l2 2-2 2M11 12h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        SCOOP DESKTOP
      </div>

      <div class="titlebar__center" v-if="store.activeOperation">
        <div class="titlebar__op">
          <div class="spinner" style="width:12px;height:12px;border-width:1.5px;"></div>
          <span>{{ opLabel }}</span>
        </div>
      </div>

      <div class="titlebar__controls">
        <button class="titlebar__btn titlebar__btn--min"  @click="windowMinimize" title="最小化"></button>
        <button class="titlebar__btn titlebar__btn--max"  @click="windowMaximize" title="最大化"></button>
        <button class="titlebar__btn titlebar__btn--close" @click="windowClose"   title="关闭"></button>
      </div>
    </div>

    <!-- Body -->
    <div class="content-area app-content-area">
      <!-- Sidebar -->
      <nav class="sidebar">
        <div class="sidebar__section-label">导航</div>

        <router-link class="nav-item" to="/" exact-active-class="active">
          <svg class="nav-item__icon" viewBox="0 0 16 16" fill="none">
            <rect x="1" y="1" width="6" height="6" rx="1" fill="currentColor" opacity=".6"/>
            <rect x="9" y="1" width="6" height="6" rx="1" fill="currentColor"/>
            <rect x="1" y="9" width="6" height="6" rx="1" fill="currentColor"/>
            <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" opacity=".6"/>
          </svg>
          仪表盘
        </router-link>

        <router-link class="nav-item" to="/packages" active-class="active">
          <svg class="nav-item__icon" viewBox="0 0 16 16" fill="none">
            <path d="M8 1L14 4.5V11.5L8 15L2 11.5V4.5L8 1Z" stroke="currentColor" stroke-width="1.2"/>
            <path d="M8 1V15M2 4.5L8 8L14 4.5" stroke="currentColor" stroke-width="1.2"/>
          </svg>
          已安装
          <span class="nav-item__badge" v-if="store.stats.installed">{{ store.stats.installed }}</span>
        </router-link>

        <router-link class="nav-item" to="/search" active-class="active">
          <svg class="nav-item__icon" viewBox="0 0 16 16" fill="none">
            <circle cx="7" cy="7" r="4.5" stroke="currentColor" stroke-width="1.2"/>
            <path d="M10.5 10.5L14 14" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          </svg>
          搜索安装
        </router-link>

        <router-link class="nav-item" to="/buckets" active-class="active">
          <svg class="nav-item__icon" viewBox="0 0 16 16" fill="none">
            <ellipse cx="8" cy="4" rx="6" ry="2.5" stroke="currentColor" stroke-width="1.2"/>
            <path d="M2 4V12C2 13.38 4.69 14.5 8 14.5S14 13.38 14 12V4" stroke="currentColor" stroke-width="1.2"/>
            <path d="M2 8C2 9.38 4.69 10.5 8 10.5S14 9.38 14 8" stroke="currentColor" stroke-width="1.2"/>
          </svg>
          Buckets
          <span class="nav-item__badge" v-if="store.stats.updates > 0" style="background:var(--red-dim);color:var(--red);border-color:rgba(255,71,87,0.25)">{{ store.stats.updates }}</span>
        </router-link>

        <router-link class="nav-item" to="/terminal" active-class="active">
          <svg class="nav-item__icon" viewBox="0 0 16 16" fill="none">
            <rect x="1" y="2" width="14" height="12" rx="1.5" stroke="currentColor" stroke-width="1.2"/>
            <path d="M4 6l3 2.5L4 11M8.5 11H12" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          终端
        </router-link>

        <div class="sidebar__section-label">配置</div>

        <router-link class="nav-item" to="/settings" active-class="active">
          <svg class="nav-item__icon" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.2"/>
            <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3.05 3.05l1.41 1.41M11.54 11.54l1.41 1.41M3.05 12.95l1.41-1.41M11.54 4.46l1.41-1.41" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
          </svg>
          设置
        </router-link>

        <div class="sidebar__footer" v-if="footerBottomText">
          <button class="status-dot sidebar-status" type="button" @click="openProjectLink">
            <div class="sidebar-status__row sidebar-status__row--primary">
              <span>{{ footerTopText }}</span>
              <svg class="sidebar-status__icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/>
              </svg>
            </div>
            <div class="sidebar-status__row sidebar-status__row--secondary">
              <span>{{ footerBottomText }}</span>
              <span class="sidebar-status__pulse" aria-hidden="true"></span>              
            </div>
          </button>
        </div>
      </nav>

      <!-- Main view -->
      <main class="main-view">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>

      <transition name="fade">
        <div v-if="store.loading.global" class="startup-overlay">
          <div class="startup-overlay__indicator"></div>
          <div class="startup-overlay__text">加载中</div>
        </div>
      </transition>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { getAppVersion, openExternalUrl, windowMinimize, windowMaximize, windowClose } from './wails.js'
import { useScoopStore } from './stores/scoop.js'

const PROJECT_URL = 'https://github.com/wexuo/scoop-desktop'

const store = useScoopStore()
const appVersion = ref('0.1.0')
const systemTime = ref(new Date().toLocaleTimeString('zh-CN'))
let systemTimeTimer = null

const opLabel = computed(() => {
  if (!store.activeOperation) return ''
  const { type, name } = store.activeOperation
  const labels = {
    install: `正在安装 ${name}`,
    uninstall: `正在卸载 ${name}`,
    update: `正在更新 ${name}`,
    'update-all': '正在更新全部包',
  }
  return labels[type] || type
})

const footerTopText = computed(() => `GitHub · v${appVersion.value}`)

const footerBottomText = computed(() => {
  const scoopText = store.scoopInstalled
    ? (store.scoopVersion ? `Scoop ${store.scoopVersion}` : 'Scoop ready')
    : 'Scoop not found'
  return `${scoopText} · ${systemTime.value}`
})

function openProjectLink() {
  openExternalUrl(PROJECT_URL)
}

onMounted(async () => {
  store.init()
  appVersion.value = await getAppVersion()
  systemTimeTimer = window.setInterval(() => {
    systemTime.value = new Date().toLocaleTimeString('zh-CN')
  }, 1000)
})

onBeforeUnmount(() => {
  if (systemTimeTimer) {
    clearInterval(systemTimeTimer)
  }
})
</script>

<style>
.app-content-area {
  position: relative;
}

.startup-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(13, 17, 23, 0.72);
  backdrop-filter: blur(6px);
  z-index: 40;
}

.startup-overlay__indicator {
  width: 44px;
  height: 2px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  position: relative;
}

.startup-overlay__indicator::after {
  content: '';
  position: absolute;
  inset: 0;
  width: 40%;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(0, 217, 255, 0.15), var(--accent), rgba(0, 217, 255, 0.15));
  animation: startup-indicator 1.15s ease-in-out infinite;
}

.startup-overlay__text {
  font-size: 11px;
  font-family: var(--font-mono);
  letter-spacing: 0.08em;
  color: var(--text-2);
}

.sidebar-status {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  width: 100%;
  margin-left: -2px;
  padding: 0;
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: inherit;
}

.sidebar-status:hover {
  color: var(--text-0);
}

.sidebar-status:focus-visible {
  outline: 1px solid var(--accent);
  outline-offset: 4px;
  border-radius: 6px;
}

.sidebar-status__row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.sidebar-status__row--primary {
  font-size: 11px;
  color: var(--text-1);
  width: 100%;
  justify-content: space-between;
}

.sidebar-status__row--secondary {
  font-size: 10px;
  color: var(--text-3);
  width: 100%;
  justify-content: space-between;
}

.sidebar-status__pulse {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--accent);
  box-shadow: 0 0 0 0 rgba(0, 217, 255, 0.45);
  animation: sidebar-pulse 1.8s ease-out infinite;
  flex-shrink: 0;
  margin-right: 2px;
}

@keyframes sidebar-pulse {
  0% {
    transform: scale(0.9);
    box-shadow: 0 0 0 0 rgba(0, 217, 255, 0.45);
  }
  70% {
    transform: scale(1);
    box-shadow: 0 0 0 6px rgba(0, 217, 255, 0);
  }
  100% {
    transform: scale(0.9);
    box-shadow: 0 0 0 0 rgba(0, 217, 255, 0);
  }
}

.sidebar-status__icon {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  color: var(--text-2);
}

.titlebar__center {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
}
.titlebar__op {
  display: flex;
  align-items: center;
  gap: 7px;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--amber);
}
</style>
