<script setup lang="ts">
import { ref } from "vue"

const props = withDefaults(defineProps<{
  content: string
  shortcut?: string
  position?: "top" | "bottom"
  delay?: number
  disabled?: boolean
}>(), { position: "top", delay: 300, disabled: false })

const isVisible = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

function show() {
  if (props.disabled || isTouchPrimary()) return
  timer = setTimeout(() => { isVisible.value = true }, props.delay)
}
function hide() {
  if (timer) clearTimeout(timer)
  isVisible.value = false
}

function isTouchPrimary() {
  if (typeof window === "undefined") return false
  return window.matchMedia("(pointer: coarse)").matches
}

const text = props.shortcut ? `${props.content} (${props.shortcut})` : props.content
</script>

<template>
  <div class="inline-flex" @mouseenter="show" @mouseleave="hide" @focus="show" @blur="hide">
    <slot />
  </div>
  <Teleport to="body">
    <div
      v-if="isVisible"
      role="tooltip"
      class="fixed z-[9999] px-2 py-1 text-xs font-medium whitespace-nowrap rounded shadow-lg pointer-events-none"
      :style="{ top: '50%', left: '50%', backgroundColor: '#1a1a1a', color: '#fff' }"
    >{{ text }}</div>
  </Teleport>
</template>
