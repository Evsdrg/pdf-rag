import { computed, ref } from 'vue'
import { darkTheme, type GlobalThemeOverrides } from 'naive-ui'

export type ThemePreference = 'system' | 'dark' | 'light'
export type ResolvedTheme = 'dark' | 'light'

const STORAGE_KEY = 'pdf_rag_theme'

export interface ThemeStorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function defaultStorage(): ThemeStorageLike | null {
  try {
    return typeof window === 'undefined' || typeof window.localStorage === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function parseThemePreference(raw: unknown): ThemePreference {
  return raw === 'dark' || raw === 'light' || raw === 'system' ? raw : 'system'
}

export function readThemePreference(storage: ThemeStorageLike | null = defaultStorage()): ThemePreference {
  if (!storage) return 'system'
  try {
    return parseThemePreference(storage.getItem(STORAGE_KEY))
  } catch {
    return 'system'
  }
}

export function writeThemePreference(pref: ThemePreference, storage: ThemeStorageLike | null = defaultStorage()): void {
  if (!storage) return
  try {
    storage.setItem(STORAGE_KEY, pref)
  } catch {
    // 忽略受限环境写入失败
  }
}

export function resolveTheme(pref: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (pref === 'dark' || pref === 'light') return pref
  return systemDark ? 'dark' : 'light'
}

/** 保持克制的微圆角工程风（3–5px），不使用大圆角或胶囊风。 */
export function themeOverridesFor(mode: ResolvedTheme): GlobalThemeOverrides {
  if (mode === 'light') {
    return {
      common: {
        bodyColor: '#f3f5f9',
        cardColor: '#ffffff',
        modalColor: '#ffffff',
        popoverColor: '#ffffff',
        tableColor: '#ffffff',
        borderColor: '#d5dce6',
        dividerColor: '#e2e7f0',
        textColorBase: '#1b2230',
        textColor1: '#1b2230',
        textColor2: '#3c4659',
        textColor3: '#5a657a',
        primaryColor: '#2563eb',
        primaryColorHover: '#1d4ed8',
        primaryColorPressed: '#1e40af',
        successColor: '#15803d',
        warningColor: '#b45309',
        errorColor: '#b91c1c',
        borderRadius: '4px',
        borderRadiusSmall: '3px',
      },
      Card: { borderRadius: '5px' },
      Button: { borderRadiusTiny: '3px', borderRadiusSmall: '3px', borderRadiusMedium: '4px', borderRadiusLarge: '4px' },
      Tag: { borderRadius: '3px' },
      Alert: { borderRadius: '4px' },
      Menu: { borderRadius: '4px' },
    }
  }
  return {
    common: {
      bodyColor: '#151621',
      cardColor: '#1e1e2c',
      modalColor: '#1e1e2c',
      popoverColor: '#222334',
      tableColor: '#1e1e2c',
      borderColor: '#38394b',
      dividerColor: '#2e3042',
      textColorBase: '#e2e6f1',
      textColor1: '#e2e6f1',
      textColor2: '#c5cbdb',
      textColor3: '#acb2c4',
      primaryColor: '#89b4fa',
      primaryColorHover: '#a7ccff',
      primaryColorPressed: '#76a5ef',
      successColor: '#83d4ad',
      warningColor: '#f3c083',
      errorColor: '#f09b97',
      borderRadius: '4px',
      borderRadiusSmall: '3px',
    },
    Card: { borderRadius: '5px' },
    Button: { borderRadiusTiny: '3px', borderRadiusSmall: '3px', borderRadiusMedium: '4px', borderRadiusLarge: '4px' },
    Tag: { borderRadius: '3px' },
    Alert: { borderRadius: '4px' },
    Menu: { borderRadius: '4px' },
  }
}

const preference = ref<ThemePreference>(readThemePreference())
const systemDark = ref(true)
let initialized = false

function applyDomTheme(mode: ResolvedTheme) {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = mode
    document.documentElement.style.colorScheme = mode
  }
}

function initSystemTheme() {
  if (initialized) return
  initialized = true
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    systemDark.value = mq.matches
    mq.addEventListener?.('change', (ev) => {
      systemDark.value = ev.matches
      applyDomTheme(resolveTheme(preference.value, systemDark.value))
    })
  }
  applyDomTheme(resolveTheme(preference.value, systemDark.value))
}

export function useTheme() {
  initSystemTheme()
  const resolved = computed<ResolvedTheme>(() => resolveTheme(preference.value, systemDark.value))
  const naiveTheme = computed(() => (resolved.value === 'dark' ? darkTheme : null))
  const themeOverrides = computed(() => themeOverridesFor(resolved.value))

  function setPreference(next: ThemePreference) {
    preference.value = parseThemePreference(next)
    writeThemePreference(preference.value)
    applyDomTheme(resolved.value)
  }

  return { preference, resolved, naiveTheme, themeOverrides, setPreference }
}
