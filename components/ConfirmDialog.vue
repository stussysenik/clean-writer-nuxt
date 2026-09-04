<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from "vue"
import type { RisoTheme } from "~/types"

const props = withDefaults(defineProps<{
  isOpen: boolean
  theme: RisoTheme
  title?: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
}>(), {
  title: "Start Fresh?",
  message: "",
  confirmLabel: "CLEAR PAGE",
  cancelLabel: "CANCEL",
})

const emit = defineEmits<{ (e: "confirm"): void; (e: "cancel"): void }>()

const dialogRef = ref<HTMLDivElement | null>(null)

function onKeydown(e: KeyboardEvent) {
  if (!props.isOpen) return
  if (e.key === "Enter") { emit("confirm") }
  else if (e.key === "Escape" || e.key === "Delete" || e.key === "Backspace") { emit("cancel") }
}

watch(() => props.isOpen, (v) => {
  if (v) {
    setTimeout(() => dialogRef.value?.focus(), 0)
    window.addEventListener("keydown", onKeydown)
  } else {
    window.removeEventListener("keydown", onKeydown)
  }
})

onBeforeUnmount(() => window.removeEventListener("keydown", onKeydown))
</script>

<template>
  <Teleport to="body">
    <div v-if="isOpen" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/20 backdrop-blur-sm" @click="emit('cancel')" />
      <div
        ref="dialogRef"
        tabindex="-1"
        class="relative p-8 rounded-lg shadow-xl max-w-sm w-full border-2 outline-none"
        :style="{ borderColor: theme.accent, backgroundColor: theme.background, color: theme.text }"
      >
        <h2 class="text-xl font-bold mb-4" :style="{ color: theme.highlight.verb }">{{ title }}</h2>
        <p class="mb-8 opacity-70 text-sm leading-relaxed">
          <template v-if="message">{{ message }}</template>
          <template v-else>
            This will wipe the page clean.<br />
            <span class="opacity-50 text-xs uppercase tracking-wider">This action cannot be undone.</span>
          </template>
        </p>
        <div class="flex justify-end gap-4 items-center">
          <button
            class="px-4 py-2 text-sm font-bold opacity-50 hover:opacity-100 transition-opacity"
            :style="{ color: theme.text }"
            @click="emit('cancel')"
          >{{ cancelLabel }} <span class="text-[9px] opacity-60">Esc</span></button>
          <button
            class="px-6 py-2 text-sm font-bold text-white rounded shadow-sm hover:scale-105 transition-transform"
            :style="{ backgroundColor: theme.highlight.verb }"
            @click="emit('confirm')"
          >{{ confirmLabel }} <span class="text-[9px] opacity-80">↵</span></button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
