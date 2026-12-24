import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/overview' },
    { path: '/overview', name: 'overview', component: () => import('../views/OverviewView.vue') },
    { path: '/status', name: 'status', component: () => import('../views/IndexStatusView.vue') },
    { path: '/library', name: 'library', component: () => import('../views/LibraryView.vue') },
    { path: '/files', name: 'files', component: () => import('../views/FileListView.vue') },
    { path: '/collections', name: 'collections', component: () => import('../views/CollectionsView.vue') },
    { path: '/search', name: 'search', component: () => import('../views/SearchView.vue') },
    { path: '/providers', name: 'providers', component: () => import('../views/ProvidersView.vue') },
    { path: '/plugins', name: 'plugins', component: () => import('../views/PluginsView.vue') },
    { path: '/runtime', name: 'runtime', component: () => import('../views/RuntimeView.vue') },
    { path: '/settings', name: 'settings', component: () => import('../views/SettingsView.vue') },
    { path: '/data', name: 'data', component: () => import('../views/DataView.vue') },
  ],
})

export default router
