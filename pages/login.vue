<script setup lang="ts">
import { ref, onMounted, computed } from "vue"
import { useRouter } from "vue-router"
import { useAuth } from "~/composables/useAuth"
import { useExperiments } from "~/composables/useExperiments"

const auth = useAuth()
const router = useRouter()
const experiments = useExperiments()

const DEFAULT_TAGLINE = "A forward-only typewriter."
const tagline = computed(() => {
  const variant = experiments.variantFor("login-tagline")
  if (variant === "analytics") return "Write with insight. Built on DuckDB + SQLite analytics."
  return DEFAULT_TAGLINE
})

onMounted(async () => {
  await auth.checkSession()
  if (auth.isAuthenticated.value) router.push("/")
  await experiments.load()
  experiments.track("login-tagline", "exposure")
})

const mode = ref<"login" | "register">("login")
const username = ref("")
const password = ref("")
const error = ref("")
const loading = ref(false)

async function submit() {
  error.value = ""
  loading.value = true
  try {
    if (mode.value === "login") {
      await auth.login(username.value, password.value)
    } else {
      await auth.register(username.value, password.value)
    }
    router.push("/")
  } catch (e: any) {
    error.value = e?.data?.statusMessage || e?.message || "Something went wrong"
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center px-6" style="background: var(--color-background, #f4f1ea)">
    <div class="w-full max-w-sm">
      <div class="text-center mb-8">
        <h1 class="text-2xl font-bold tracking-tight" style="color: var(--color-text, #1a1a1a)">Clean Writer</h1>
        <p class="text-sm mt-1 opacity-60">{{ tagline }}</p>
      </div>

      <form
        @submit.prevent="submit"
        class="rounded-xl p-6 space-y-4 liquid-glass border"
        style="border-color: var(--color-text, #1a1a1a); border-opacity: 0.12"
      >
        <div class="flex gap-2 mb-2">
          <button
            type="button"
            class="flex-1 py-2 text-sm rounded-md transition-colors"
            :class="mode === 'login' ? 'font-bold' : 'opacity-60'"
            :style="mode === 'login' ? { background: 'var(--color-accent, #1a1a1a)', color: 'var(--color-background, #f4f1ea)' } : {}"
            @click="mode = 'login'"
          >
            Log in
          </button>
          <button
            type="button"
            class="flex-1 py-2 text-sm rounded-md transition-colors"
            :class="mode === 'register' ? 'font-bold' : 'opacity-60'"
            :style="mode === 'register' ? { background: 'var(--color-accent, #1a1a1a)', color: 'var(--color-background, #f4f1ea)' } : {}"
            @click="mode = 'register'"
          >
            Register
          </button>
        </div>

        <label class="block">
          <span class="text-xs uppercase tracking-wider opacity-60">Username</span>
          <input
            v-model="username"
            type="text"
            autocomplete="username"
            required
            class="mt-1 w-full px-3 py-2 rounded-md bg-transparent border outline-none focus:ring-2"
            style="border-color: inherit; border-opacity: 0.2"
          />
        </label>

        <label class="block">
          <span class="text-xs uppercase tracking-wider opacity-60">Password</span>
          <input
            v-model="password"
            type="password"
            :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
            required
            class="mt-1 w-full px-3 py-2 rounded-md bg-transparent border outline-none focus:ring-2"
            style="border-color: inherit; border-opacity: 0.2"
          />
        </label>

        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-2.5 rounded-md font-bold text-sm transition-opacity disabled:opacity-50"
          style="background: var(--color-accent, #1a1a1a); color: var(--color-background, #f4f1ea)"
        >
          {{ loading ? "..." : mode === "login" ? "Log in" : "Create account" }}
        </button>
      </form>
    </div>
  </div>
</template>
