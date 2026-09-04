<script setup lang="ts">
import { onMounted, onBeforeUnmount } from "vue"
import type { RisoTheme } from "~/types"

const props = defineProps<{ theme: RisoTheme }>()
const emit = defineEmits<{ (e: "dismiss"): void }>()

let timer: ReturnType<typeof setTimeout> | null = null
onMounted(() => { timer = setTimeout(() => emit("dismiss"), 8000) })
onBeforeUnmount(() => { if (timer) clearTimeout(timer) })
</script>

<template>
  <div
    class="fixed bottom-[80px] left-4 right-4 z-[90] rounded-2xl p-5 shadow-xl"
    :style="{
      backgroundColor: `${theme.background}f0`,
      border: `1px solid ${theme.text}15`,
      color: theme.text,
      backdropFilter: 'blur(12px)',
      maxWidth: '360px',
      marginLeft: 'auto',
      marginRight: 'auto',
    }"
  >
    <h3 class="text-sm font-bold mb-3" :style="{ color: theme.accent }">Welcome to Clean Writer</h3>
    <ul class="space-y-2 text-xs opacity-70">
      <li class="flex gap-2"><span :style="{ color: theme.accent }">~</span><span>Your writing stays on this device — nothing is sent to the cloud</span></li>
      <li class="flex gap-2"><span :style="{ color: theme.accent }">~</span><span>Select text + tap strikethrough to mark for deletion</span></li>
      <li class="flex gap-2"><span :style="{ color: theme.accent }">?</span><span>Tap <strong>?</strong> for tips and shortcuts</span></li>
    </ul>
    <button
      class="mt-4 w-full min-h-[44px] rounded-xl text-xs font-bold uppercase tracking-wider transition-colors"
      :style="{ backgroundColor: `${theme.accent}20`, color: theme.accent, border: `1px solid ${theme.accent}30` }"
      @click="emit('dismiss')"
    >Got it</button>
  </div>
</template>
