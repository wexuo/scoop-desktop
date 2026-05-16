/**
 * wails.js - Bridge between Vue and Go backend
 * In production, window.go is injected by Wails runtime.
 * In dev/browser mode, we use mock data.
 */

const isBrowser = !window.go

// Mock data for browser development
const mockData = {
  packages: [
    { name: 'git', version: '2.44.0', source: 'main', bucket: 'main', installed: true },
    { name: 'nodejs', version: '20.12.0', source: 'main', bucket: 'main', installed: true },
    { name: 'python', version: '3.12.2', source: 'main', bucket: 'main', installed: true },
    { name: 'vscode', version: '1.88.0', source: 'extras', bucket: 'extras', installed: true },
    { name: '7zip', version: '23.01', source: 'main', bucket: 'main', installed: true },
    { name: 'curl', version: '8.7.1', source: 'main', bucket: 'main', installed: true },
    { name: 'neovim', version: '0.9.5', source: 'main', bucket: 'main', installed: true },
    { name: 'ripgrep', version: '14.1.0', source: 'main', bucket: 'main', installed: true },
  ],
  buckets: [
    { name: 'main', source: 'https://github.com/ScoopInstaller/Main' },
    { name: 'extras', source: 'https://github.com/ScoopInstaller/Extras' },
    { name: 'versions', source: 'https://github.com/ScoopInstaller/Versions' },
  ],
  searchResults: [
    { name: 'fzf', version: '0.50.0', source: 'main', bucket: 'main', installed: false },
    { name: 'lazygit', version: '0.41.0', source: 'extras', bucket: 'extras', installed: false },
    { name: 'delta', version: '0.17.0', source: 'main', bucket: 'main', installed: false },
    { name: 'bat', version: '0.24.0', source: 'main', bucket: 'main', installed: false },
    { name: 'starship', version: '1.18.0', source: 'main', bucket: 'main', installed: false },
  ],
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

function mockResult(output = 'OK') {
  return { output, success: true, error: '' }
}

// ─── Exported API ───

export async function getAppVersion() {
  if (!isBrowser) return window.go.main.App.GetAppVersion()
  await sleep(100)
  return '0.1.0'
}

export async function getStartupState() {
  if (!isBrowser) return window.go.main.App.GetStartupState()
  await sleep(350)
  return {
    installed: true,
    version: '0.4.0',
    stats: { installed: 8, buckets: 3, updates: 2 },
    buckets: mockData.buckets,
  }
}

export async function checkScoopInstalled() {
  if (!isBrowser) return window.go.main.App.CheckScoopInstalled()
  await sleep(300)
  return true
}

export async function getScoopVersion() {
  if (!isBrowser) return window.go.main.App.GetScoopVersion()
  await sleep(200)
  return 'v0.4.0'
}

export async function installScoop() {
  if (!isBrowser) return window.go.main.App.InstallScoop()
  await sleep(1000)
  return mockResult('Scoop installed successfully')
}

export async function getInstalledPackages() {
  if (!isBrowser) return window.go.main.App.GetInstalledPackages()
  await sleep(400)
  return mockData.packages
}

export async function searchPackages(query) {
  if (!isBrowser) return window.go.main.App.SearchPackages(query)
  await sleep(600)
  if (!query) return mockData.searchResults
  return mockData.searchResults.filter(p => p.name.includes(query.toLowerCase()))
}

export async function installPackage(name) {
  if (!isBrowser) return window.go.main.App.InstallPackage(name)
  await sleep(1200)
  return mockResult(`Installing ${name}...\nDone.`)
}

export async function uninstallPackage(name) {
  if (!isBrowser) return window.go.main.App.UninstallPackage(name)
  await sleep(800)
  return mockResult(`Uninstalled ${name}`)
}

export async function updatePackage(name) {
  if (!isBrowser) return window.go.main.App.UpdatePackage(name)
  await sleep(900)
  return mockResult(`Updated ${name}`)
}

export async function updateAllPackages() {
  if (!isBrowser) return window.go.main.App.UpdateAllPackages()
  await sleep(1500)
  return mockResult('All packages updated')
}

export async function getBuckets() {
  if (!isBrowser) return window.go.main.App.GetBuckets()
  await sleep(300)
  return mockData.buckets
}

export async function addBucket(name, url) {
  if (!isBrowser) return window.go.main.App.AddBucket(name, url || '')
  await sleep(800)
  return mockResult(`Added bucket: ${name}`)
}

export async function removeBucket(name) {
  if (!isBrowser) return window.go.main.App.RemoveBucket(name)
  await sleep(500)
  return mockResult(`Removed bucket: ${name}`)
}

export async function getKnownBuckets() {
  if (!isBrowser) return window.go.main.App.GetKnownBuckets()
  await sleep(300)
  return [
    { name: 'main', source: '' },
    { name: 'extras', source: '' },
    { name: 'versions', source: '' },
    { name: 'nirsoft', source: '' },
    { name: 'sysinternals', source: '' },
    { name: 'php', source: '' },
    { name: 'nerd-fonts', source: '' },
    { name: 'nonportable', source: '' },
    { name: 'java', source: '' },
    { name: 'games', source: '' },
  ]
}

export async function getScoopConfig() {
  if (!isBrowser) return window.go.main.App.GetScoopConfig()
  await sleep(200)
  return {
    lastUpdate: new Date().toISOString(),
    scoopRoot: 'C:\\Users\\User\\scoop',
    scoopGlobalRoot: 'C:\\ProgramData\\scoop',
    proxy: '',
    autoUpdate: true,
  }
}

export async function setScoopProxy(proxy) {
  if (!isBrowser) return window.go.main.App.SetScoopProxy(proxy)
  await sleep(300)
  return mockResult('Proxy updated')
}

export async function cleanupScoop() {
  if (!isBrowser) return window.go.main.App.CleanupScoop()
  await sleep(1000)
  return mockResult('Cleanup complete')
}

export async function scoopStatus() {
  if (!isBrowser) return window.go.main.App.ScoopStatus()
  await sleep(400)
  return [
    { name: 'git', version: '2.44.0', installed: true },
    { name: 'nodejs', version: '20.12.0', installed: true },
  ]
}

export async function getStats() {
  if (!isBrowser) return window.go.main.App.GetStats()
  await sleep(300)
  return { installed: 8, buckets: 3, updates: 2 }
}

export async function getSystemInfo() {
  if (!isBrowser) return window.go.main.App.GetSystemInfo()
  await sleep(300)
  return {
    os: 'Microsoft Windows 11 Pro (10.0.22631.0)',
    arch: 'AMD64',
    user: 'User',
    computer: 'WORKSTATION',
    pwsh: '7.4.1',
    git: '2.44.0',
  }
}

export async function exportPackageList() {
  if (!isBrowser) return window.go.main.App.ExportPackageList()
  await sleep(200)
  return JSON.stringify(mockData.packages, null, 2)
}

export async function getPackageInfo(name) {
  if (!isBrowser) return window.go.main.App.GetPackageInfo(name)
  await sleep(400)
  return `Name: ${name}\nVersion: 1.0.0\nDescription: A useful package\nHomepage: https://example.com`
}

export function openExternalUrl(url) {
  if (!url) return
  if (!isBrowser && window.runtime?.BrowserOpenURL) {
    window.runtime.BrowserOpenURL(url)
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

// Window controls
export function windowMinimize() {
  if (!isBrowser) window.go.main.App.WindowMinimize()
}
export function windowMaximize() {
  if (!isBrowser) window.go.main.App.WindowMaximize()
}
export function windowClose() {
  if (!isBrowser) window.go.main.App.WindowClose()
}

// Event listeners (Wails runtime events)
export function onEvent(name, cb) {
  if (!isBrowser && window.runtime) {
    window.runtime.EventsOn(name, cb)
    return () => window.runtime.EventsOff(name)
  }
  return () => {}
}
