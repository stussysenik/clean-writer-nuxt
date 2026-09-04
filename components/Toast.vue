<script setup lang="ts">
import { ref, watch } from "vue"

const props = withDefaults(defineProps<{
  message: string
  modelValue?: boolean
  duration?: number
  type?: "info" | "warning" | "error" | "success"
}>(), { modelValue: false, duration: 3000, type: "warning" })

const emit = defineEmits<{ (e: "update:modelValue", v: boolean): void }>()

watch(() => props.modelValue, (v) => {
  if (v && props.duration > 0) {
    setTimeout(() => emit("update:modelValue", false), props.duration)
  }
})

const colors: Record<string, string> = {
  error: "#ef4444", warning: "#f59e0b", success: "#22c55e", info: "#3b82f6",
}
const bg = () => colors[props.type] || colors.info
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="fixed top-20 left-1/2 z-[100] pointer-events-none"
      style="transform: translateX(-50%)"
      role="status"
      aria-live="polite"
    >
      <div
        class="flex items-center gap-3 px-5 py-3 rounded-2xl text-white font-medium shadow-lg cursor-pointer hover:opacity-90 transition-opacity pointer-events-auto"
        :style="{ backgroundColor: bg(), boxShadow: `0 8px 32px ${bg()}40` }"
        @click="emit('update:modelValue', false)"
      >
        <span class="text-sm">{{ message }}</span>
        <button class="ml-2 opacity-70 hover:opacity-100 text-xs" @click.stop="emit('update:modelValue', false)">✕</button>
      </div>
    </div>
  </Teleport>
</template>
