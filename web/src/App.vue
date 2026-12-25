<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  zhCN, dateZhCN,
  NButton, NConfigProvider, NDialogProvider, NDrawer, NDrawerContent,
  NGlobalStyle, NLayout, NLayoutContent, NLayoutSider, NMenu, NMessageProvider,
  NRadioButton, NRadioGroup,
} from 'naive-ui'
import type { MenuOption } from 'naive-ui'
import { useTheme, type ThemePreference } from './theme'
import './theme.css'

const route = useRoute()
const router = useRouter()
const mobileOpen = ref(false)
const { preference, naiveTheme, themeOverrides, setPreference } = useTheme()

watch(() => route.fullPath, () => { mobileOpen.value = false })

const activeKey = computed(() => (typeof route.name === 'string' ? route.name : 'overview'))

function navItem(label: string, name: string): MenuOption {
  return {
    key: name,
    label: () => h(RouterLink, { to: { name } }, { default: () => label }),
  }
}

// 按核心用户功能分组，保留全部独立页面与原有路由路径。
const menuOptions: MenuOption[] = [
  {
    type: 'group',
    label: '检索与阅读',
    key: 'group-search',
    children: [
      navItem('检索与证据', 'search'),
      navItem('独立知识库', 'collections'),
    ],
  },
  {
    type: 'group',
    label: '资料与扩展',
    key: 'group-content',
    children: [
      navItem('文档列表', 'files'),
      navItem('数据源', 'providers'),
      navItem('插件', 'plugins'),
    ],
  },
  {
    type: 'group',
    label: '监控与统计',
    key: 'group-observe',
    children: [
      navItem('总览', 'overview'),
      navItem('手册库统计', 'library'),
      navItem('任务与健康', 'status'),
      navItem('运行统计', 'runtime'),
    ],
  },
  {
    type: 'group',
    label: '系统维护',
    key: 'group-ops',
    children: [
      navItem('配置中心', 'settings'),
      navItem('备份与迁移', 'data'),
    ],
  },
]

function handleMenuSelect(key: string) {
  if (key !== activeKey.value) void router.push({ name: key })
  mobileOpen.value = false
}

function handleThemeChange(value: ThemePreference) {
  setPreference(value)
}
</script>

<template>
  <n-config-provider :theme="naiveTheme" :theme-overrides="themeOverrides" :locale="zhCN" :date-locale="dateZhCN">
    <n-global-style />
    <n-message-provider>
      <n-dialog-provider>
        <n-layout class="app-shell" has-sider>
          <n-layout-sider
            class="desktop-sider"
            bordered
            :width="216"
            :native-scrollbar="false"
            content-style="display: flex; flex-direction: column; min-height: 100%; padding: 14px 8px;"
          >
            <router-link class="brand" to="/overview">
              PDF-RAG
              <span class="subtitle">本地知识库</span>
            </router-link>
            <n-menu
              class="side-menu"
              :value="activeKey"
              :options="menuOptions"
              :indent="16"
              @update:value="handleMenuSelect"
            />
            <div class="theme-bar">
              <span class="theme-label">外观</span>
              <n-radio-group
                size="small"
                :value="preference"
                aria-label="外观主题"
                @update:value="handleThemeChange"
              >
                <n-radio-button value="dark">暗色</n-radio-button>
                <n-radio-button value="light">亮色</n-radio-button>
                <n-radio-button value="system">跟随</n-radio-button>
              </n-radio-group>
            </div>
          </n-layout-sider>

          <n-layout class="main-column">
            <header class="mobile-bar">
              <router-link class="brand mobile-brand" to="/overview">
                PDF-RAG <span class="subtitle">本地知识库</span>
              </router-link>
              <n-button size="small" secondary @click="mobileOpen = true">导航</n-button>
            </header>
            <n-layout-content
              id="main-content"
              class="content"
              :native-scrollbar="false"
              content-style="padding: 16px;"
            >
              <router-view />
            </n-layout-content>
          </n-layout>
        </n-layout>

        <n-drawer v-model:show="mobileOpen" placement="left" :width="240">
          <n-drawer-content title="导航" :native-scrollbar="false" body-content-style="padding: 8px; display: flex; flex-direction: column; min-height: 100%;">
            <n-menu
              :value="activeKey"
              :options="menuOptions"
              :indent="16"
              @update:value="handleMenuSelect"
            />
            <div class="theme-bar">
              <span class="theme-label">外观</span>
              <n-radio-group
                size="small"
                :value="preference"
                aria-label="外观主题"
                @update:value="handleThemeChange"
              >
                <n-radio-button value="dark">暗色</n-radio-button>
                <n-radio-button value="light">亮色</n-radio-button>
                <n-radio-button value="system">跟随</n-radio-button>
              </n-radio-group>
            </div>
          </n-drawer-content>
        </n-drawer>
      </n-dialog-provider>
    </n-message-provider>
  </n-config-provider>
</template>

<style scoped>
.app-shell { height: 100vh; height: 100dvh; background: var(--rag-canvas); }
.main-column { min-width: 0; background: var(--rag-canvas); }
.content { background: var(--rag-canvas); }
.brand {
  display: block;
  padding: 6px 12px 12px;
  font-size: 18px;
  font-weight: 700;
  color: var(--rag-accent);
  text-decoration: none;
  letter-spacing: 0.6px;
  line-height: 1.3;
  border-bottom: 1px solid var(--rag-border);
  margin-bottom: 8px;
}
.subtitle {
  display: block;
  font-size: 12px;
  margin-top: 3px;
  letter-spacing: 0;
  color: var(--rag-muted);
  font-weight: 400;
}
.side-menu { flex: 1; }
.theme-bar {
  margin-top: auto;
  padding: 12px 8px 4px;
  border-top: 1px solid var(--rag-border);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.theme-label { font-size: 12px; color: var(--rag-muted); }
.mobile-bar { display: none; }
.mobile-brand { border-bottom: 0; margin-bottom: 0; padding: 0; }
.mobile-brand .subtitle { display: inline; margin-left: 6px; }
@media (max-width: 820px) {
  .desktop-sider { display: none; }
  .mobile-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    background: var(--rag-surface);
    border-bottom: 1px solid var(--rag-border);
  }
}
</style>
