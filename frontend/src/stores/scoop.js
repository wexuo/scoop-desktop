import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as api from '../wails.js'

export const useScoopStore = defineStore('scoop', () => {
  const scoopInstalled = ref(false)
  const scoopVersion = ref('')
  const packages = ref([])
  const buckets = ref([])
  const stats = ref({ installed: 0, buckets: 0, updates: 0 })
  const systemInfo = ref({})
  const loading = ref({ packages: false, buckets: false, stats: false, global: false })
  const terminalLines = ref([])
  const activeOperation = ref(null)

  const installedCount = computed(() => packages.value.length)
  const bucketCount = computed(() => buckets.value.length)

  function terminalAppend(text, type = 'normal') {
    const lines = String(text).split('\n')
    for (const line of lines) {
      if (line.trim() === '') continue
      terminalLines.value.push({ text: line, type, id: Date.now() + Math.random() })
    }
    if (terminalLines.value.length > 500) {
      terminalLines.value = terminalLines.value.slice(-500)
    }
  }

  function terminalClear() {
    terminalLines.value = []
  }

  async function init() {
    loading.value.global = true
    try {
      const startupState = await api.getStartupState()
      scoopInstalled.value = !!startupState.installed
      scoopVersion.value = startupState.version || ''
      stats.value = startupState.stats || { installed: 0, buckets: 0, updates: 0 }
      buckets.value = startupState.buckets || []
    } finally {
      loading.value.global = false
    }

    if (scoopInstalled.value) {
      loadSystemInfo()
    }
  }

  async function loadSystemInfo() {
    systemInfo.value = await api.getSystemInfo()
  }

  async function fetchPackages() {
    loading.value.packages = true
    try {
      packages.value = await api.getInstalledPackages()
    } finally {
      loading.value.packages = false
    }
  }

  async function installPackage(name) {
    activeOperation.value = { type: 'install', name }
    terminalClear()
    terminalAppend(`> scoop install ${name}`, 'info')

    const off = api.onEvent('install:output', (data) => {
      terminalAppend(data)
    })

    try {
      const result = await api.installPackage(name)
      if (result.success) {
        if (result.output) terminalAppend(result.output)
        terminalAppend(`✓ ${name} installed successfully`, 'info')
        await fetchPackages()
        await fetchStats()
      } else {
        if (result.output) terminalAppend(result.output, 'error')
        terminalAppend(`✗ Error: ${result.error}`, 'error')
      }
      return result
    } finally {
      off()
      activeOperation.value = null
    }
  }

  async function uninstallPackage(name) {
    activeOperation.value = { type: 'uninstall', name }
    terminalClear()
    terminalAppend(`> scoop uninstall ${name}`, 'info')

    const off = api.onEvent('install:output', (data) => {
      terminalAppend(data)
    })

    try {
      const result = await api.uninstallPackage(name)
      if (result.success) {
        if (result.output) terminalAppend(result.output)
        terminalAppend(`✓ ${name} uninstalled`, 'info')
        await fetchPackages()
        await fetchStats()
      } else {
        if (result.output) terminalAppend(result.output, 'error')
        terminalAppend(`✗ Error: ${result.error}`, 'error')
      }
      return result
    } finally {
      off()
      activeOperation.value = null
    }
  }

  async function updatePackage(name) {
    activeOperation.value = { type: 'update', name }
    terminalClear()
    terminalAppend(`> scoop update ${name}`, 'info')

    const off = api.onEvent('install:output', (data) => {
      terminalAppend(data)
    })

    try {
      const result = await api.updatePackage(name)
      if (result.success) {
        if (result.output) terminalAppend(result.output)
        terminalAppend(`✓ ${name} updated`, 'info')
        await fetchPackages()
      } else {
        if (result.output) terminalAppend(result.output, 'error')
        terminalAppend(`✗ Error: ${result.error}`, 'error')
      }
      return result
    } finally {
      off()
      activeOperation.value = null
    }
  }

  async function updateAllPackages() {
    activeOperation.value = { type: 'update-all', name: '*' }
    terminalClear()
    terminalAppend(`> scoop update *`, 'info')

    const off = api.onEvent('install:output', (data) => {
      terminalAppend(data)
    })

    try {
      const result = await api.updateAllPackages()
      if (result.success) {
        if (result.output) terminalAppend(result.output)
        terminalAppend('✓ All packages updated', 'info')
        await fetchPackages()
        await fetchStats()
      } else {
        if (result.output) terminalAppend(result.output, 'error')
        terminalAppend(`✗ Error: ${result.error}`, 'error')
      }
      return result
    } finally {
      off()
      activeOperation.value = null
    }
  }

  async function fetchBuckets() {
    loading.value.buckets = true
    try {
      buckets.value = await api.getBuckets()
    } finally {
      loading.value.buckets = false
    }
  }

  async function addBucket(name, url = '') {
    terminalAppend(`> scoop bucket add ${name}${url ? ' ' + url : ''}`, 'info')
    const result = await api.addBucket(name, url)
    if (result.output) terminalAppend(result.output, result.success ? 'normal' : 'error')
    if (result.success) {
      terminalAppend(`✓ Bucket '${name}' added`, 'info')
      await fetchBuckets()
      await fetchStats()
    } else {
      terminalAppend(`✗ ${result.error}`, 'error')
    }
    return result
  }

  async function removeBucket(name) {
    terminalAppend(`> scoop bucket rm ${name}`, 'info')
    const result = await api.removeBucket(name)
    if (result.output) terminalAppend(result.output, result.success ? 'normal' : 'error')
    if (result.success) {
      terminalAppend(`✓ Bucket '${name}' removed`, 'info')
      await fetchBuckets()
      await fetchStats()
    } else {
      terminalAppend(`✗ ${result.error}`, 'error')
    }
    return result
  }

  async function fetchStats() {
    loading.value.stats = true
    try {
      stats.value = await api.getStats()
    } finally {
      loading.value.stats = false
    }
  }

  async function cleanup() {
    terminalClear()
    terminalAppend('> scoop cleanup *', 'info')
    const off = api.onEvent('install:output', (data) => {
      terminalAppend(data)
    })
    try {
      const result = await api.cleanupScoop()
      if (result.success) {
        if (result.output) terminalAppend(result.output)
        terminalAppend('✓ Cleanup complete', 'info')
      } else {
        if (result.output) terminalAppend(result.output, 'error')
        terminalAppend(`✗ ${result.error}`, 'error')
      }
      return result
    } finally {
      off()
    }
  }

  return {
    scoopInstalled, scoopVersion, packages, buckets,
    stats, systemInfo, loading, terminalLines, activeOperation,
    installedCount, bucketCount,
    init, fetchPackages, fetchBuckets, fetchStats,
    installPackage, uninstallPackage, updatePackage, updateAllPackages,
    addBucket, removeBucket, cleanup,
    terminalAppend, terminalClear,
  }
})

