import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'

import Dashboard from './views/Dashboard.vue'
import Packages from './views/Packages.vue'
import Buckets from './views/Buckets.vue'
import Search from './views/Search.vue'
import Settings from './views/Settings.vue'
import Terminal from './views/Terminal.vue'

import './assets/main.css'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: Dashboard },
    { path: '/packages', component: Packages },
    { path: '/buckets', component: Buckets },
    { path: '/search', component: Search },
    { path: '/settings', component: Settings },
    { path: '/terminal', component: Terminal },
  ],
})

const pinia = createPinia()
const app = createApp(App)

app.use(pinia)
app.use(router)
app.mount('#app')
