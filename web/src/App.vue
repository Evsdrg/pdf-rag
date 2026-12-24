<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { darkTheme, zhCN, dateZhCN, NConfigProvider, NDialogProvider, NGlobalStyle, NMessageProvider, NButton } from 'naive-ui'
import type { GlobalThemeOverrides } from 'naive-ui'
import './theme.css'

const route = useRoute()
const menuOpen = ref(false)
watch(() => route.fullPath, () => { menuOpen.value = false })

// Group by tasks while preserving legacy hash route names and URLs.
const menuGroups = [
  { label: '工作台', items: [{ label: '总览', name: 'overview' }, { label: '检索与证据', name: 'search' }] },
  { label: '知识库', items: [{ label: '手册库统计', name: 'library' }, { label: '文档列表', name: 'files' }, { label: '独立知识库', name: 'collections' }, { label: '数据源', name: 'providers' }, { label: '插件', name: 'plugins' }] },
  { label: '运维', items: [{ label: '任务与健康', name: 'status' }, { label: '运行统计', name: 'runtime' }, { label: '配置中心', name: 'settings' }, { label: '备份与迁移', name: 'data' }] },
]

const themeOverrides: GlobalThemeOverrides = {
  common: {
    bodyColor: '#151621',
    cardColor: '#1e1e2c',
    borderColor: '#38394b',
    textColorBase: '#e2e6f1',
    textColor1: '#e2e6f1',
    textColor2: '#c5cbdb',
    textColor3: '#acb2c4',
    primaryColor: '#89b4fa',
    primaryColorHover: '#a7ccff',
    primaryColorPressed: '#76a5ef',
    borderRadius: '4px',
  },
  Card: { borderRadius: '4px' },
}
</script>

<template>
  <n-config-provider :theme="darkTheme" :theme-overrides="themeOverrides" :locale="zhCN" :date-locale="dateZhCN">
    <n-global-style />
    <n-message-provider>
      <n-dialog-provider>
      <div class="app-shell">
        <aside class="sidebar" aria-label="侧栏">
          <header class="brand-row">
            <router-link class="brand" to="/overview">PDF-RAG <span class="subtitle">本地知识库</span></router-link>
            <n-button class="mobile-toggle" text :aria-expanded="menuOpen" aria-controls="main-navigation" @click="menuOpen = !menuOpen">
              {{ menuOpen ? '收起导航' : '展开导航' }}
            </n-button>
          </header>
          <nav id="main-navigation" :class="{ expanded: menuOpen }" aria-label="主导航">
            <div v-for="group in menuGroups" :key="group.label" class="nav-group">
              <div class="nav-heading">{{ group.label }}</div>
              <router-link v-for="item in group.items" :key="item.name" class="nav-link" :to="{ name: item.name }">
                {{ item.label }}
              </router-link>
            </div>
          </nav>
        </aside>
        <main class="content" id="main-content">
          <router-view />
        </main>
      </div>
    </n-dialog-provider>
    </n-message-provider>
  </n-config-provider>
</template>

<style scoped>
.app-shell { display: grid; grid-template-columns: 208px minmax(0, 1fr); height: 100vh; height: 100dvh; background: var(--rag-canvas); }
.sidebar { border-right: 1px solid var(--rag-border); padding: 18px 12px; overflow: auto; background: var(--rag-surface); }
.brand-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.brand { padding: 4px 8px; font-size: 19px; font-weight: 700; color: var(--rag-accent); text-decoration: none; letter-spacing: 1px; line-height: 1.4; }
.subtitle { display: block; font-size: 12px; margin-top: 4px; letter-spacing: 0; color: var(--rag-muted); font-weight: normal; }
.mobile-toggle { display: none; }
.nav-group { margin-top: 22px; }
.nav-heading { color: var(--rag-muted); font-size: 12px; padding: 4px 10px; }
.nav-link { display: block; margin: 3px 0; padding: 9px 10px; text-decoration: none; color: var(--rag-text); border-left: 2px solid transparent; }
.nav-link:hover { background: #282e40; }
.nav-link.router-link-exact-active { background: #25324c; border-left-color: var(--rag-accent); color: var(--rag-accent); font-weight: 600; }
.content { min-width: 0; overflow: auto; padding: 16px; }
@media (max-width: 820px) {
  .app-shell { height: auto; min-height: 100vh; min-height: 100dvh; display: block; }
  .sidebar { border-right: 0; border-bottom: 1px solid var(--rag-border); padding: 10px 14px; }
  .brand .subtitle { display: inline; margin-left: 6px; }
  .brand { padding: 3px 0; }
  .mobile-toggle { display: inline-flex; }
  nav { display: none; }
  nav.expanded { display: block; }
  .nav-group { margin-top: 12px; }
  .content { overflow: visible; padding: 10px; }
}
</style>
