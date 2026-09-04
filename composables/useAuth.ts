import { ref, computed } from "vue"
import { enableServerSync, disableServerSync, loadFromServer } from "./useThemeStore"

export interface AuthUser {
  id: string
  username: string
  createdAt?: string
}

const user = ref<AuthUser | null>(null)
const ready = ref(false)

export function useAuth() {
  const isAuthenticated = computed(() => !!user.value)

  async function checkSession() {
    try {
      const me = await $fetch<AuthUser>("/api/auth/me")
      user.value = me
    } catch {
      user.value = null
    } finally {
      ready.value = true
    }
  }

  async function login(username: string, password: string) {
    const me = await $fetch<AuthUser>("/api/auth/login", {
      method: "POST",
      body: { username, password },
    })
    user.value = me
    await applyServerSettings()
    return me
  }

  async function register(username: string, password: string) {
    const me = await $fetch<AuthUser>("/api/auth/register", {
      method: "POST",
      body: { username, password },
    })
    user.value = me
    await applyServerSettings()
    return me
  }

  async function logout() {
    disableServerSync()
    await $fetch("/api/auth/logout", { method: "POST" })
    user.value = null
  }

  async function applyServerSettings() {
    await loadFromServer()
    enableServerSync()
  }

  return { user, ready, isAuthenticated, checkSession, login, register, logout, applyServerSettings }
}
