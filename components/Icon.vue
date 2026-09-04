<script setup lang="ts">
/**
 * Zero-dependency inline icon set.
 * Matches the original app's Radix-style 24x24 stroke icons, plus the three
 * custom SVGs (focus crosshair, plain-text T, magic-wand clean).
 * Stroke/fill colors inherit from currentColor so they theme automatically.
 */
const props = withDefaults(defineProps<{ name: string; size?: number }>(), { size: 24 })

const s = props.size
</script>

<template>
  <!-- View: eye open -->
  <svg v-if="name === 'eye'" :width="s" :height="s" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M7.5 11C4.80285 11 2.52952 9.62184 1.09622 7.50001C2.52952 5.37816 4.80285 4 7.5 4C10.1971 4 12.4705 5.37816 13.9038 7.50001C12.4705 9.62184 10.1971 11 7.5 11ZM7.5 3C4.30786 3 1.65639 4.70638 0.0760002 7.23501C-0.0253338 7.39715 -0.0253334 7.60288 0.0760014 7.76501C1.65639 10.2936 4.30786 12 7.5 12C10.6921 12 13.3436 10.2936 14.924 7.76501C15.0253 7.60288 15.0253 7.39715 14.924 7.23501C13.3436 4.70638 10.6921 3 7.5 3ZM7.5 9.5C8.60457 9.5 9.5 8.60457 9.5 7.5C9.5 6.39543 8.60457 5.5 7.5 5.5C6.39543 5.5 5.5 6.39543 5.5 7.5C5.5 8.60457 6.39543 9.5 7.5 9.5Z" fill="currentColor" fill-rule="evenodd" clip-rule="evenodd"/>
  </svg>

  <!-- View: eye closed -->
  <svg v-else-if="name === 'eye-off'" :width="s" :height="s" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M13.3536 2.35355C13.5488 2.15829 13.5488 1.84171 13.3536 1.64645C13.1583 1.45118 12.8417 1.45118 12.6464 1.64645L10.6828 3.61012C9.70652 3.21671 8.63759 3 7.5 3C4.30786 3 1.65639 4.70638 0.0760002 7.23501C-0.0253338 7.39715 -0.0253334 7.60288 0.0760014 7.76501C0.906939 9.02107 2.02095 10.0544 3.33544 10.7716L1.64645 12.4606C1.45118 12.6559 1.45118 12.9724 1.64645 13.1677C1.84171 13.363 2.15829 13.363 2.35355 13.1677L4.47943 11.0418C5.41426 11.3714 6.43026 11.5789 7.5 11.5789C10.6921 11.5789 13.3436 9.87252 14.924 7.34389C15.0253 7.18176 15.0253 6.97602 14.924 6.81389C14.0931 5.55783 12.9791 4.52451 11.6646 3.80726L13.3536 2.35355ZM9.90428 4.38861L8.72857 5.56432C8.36455 5.24373 7.90268 5.04903 7.39878 5.04903C6.39543 5.04903 5.5 5.94446 5.5 6.94781C5.5 7.45171 5.6947 7.91358 6.01529 8.2776L4.59099 9.7019C3.52615 9.08437 2.59511 8.23783 1.86547 7.23594C3.23324 5.38319 5.26194 4.15534 7.5625 4.06074C8.36116 4.02726 9.13849 4.14069 9.90428 4.38861ZM7.5 10.5217C6.32661 10.5217 5.27202 9.96777 4.57096 9.10141L5.83562 7.83675C6.18275 8.24072 6.68863 8.49781 7.25276 8.49781C7.85798 8.49781 8.39377 8.20371 8.73766 7.75658L10.162 6.33224C10.3794 6.88647 10.5 7.48737 10.5 8.11615C10.5 9.46828 9.61255 10.5217 7.5 10.5217Z" fill="currentColor" fill-rule="evenodd" clip-rule="evenodd"/>
  </svg>

  <!-- Strikethrough -->
  <svg v-else-if="name === 'strike'" :width="s" :height="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <line x1="5" y1="12" x2="19" y2="12" />
    <path d="M16 6c0-1.5-1.5-3-4-3S8 4.5 8 6s4 3 4 3" />
    <path d="M8 18c0 1.5 1.5 3 4 3s4-1.5 4-3-4-3-4-3" />
  </svg>

  <!-- Download / export -->
  <svg v-else-if="name === 'download'" :width="s" :height="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>

  <!-- Trash / clear -->
  <svg v-else-if="name === 'trash'" :width="s" :height="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>

  <!-- Sample / reader (book) -->
  <svg v-else-if="name === 'sample'" :width="s" :height="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>

  <!-- Novel / fullscreen -->
  <svg v-else-if="name === 'novel'" :width="s" :height="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="15 3 21 3 21 9" />
    <polyline points="9 21 3 21 3 15" />
    <line x1="21" y1="3" x2="14" y2="10" />
    <line x1="3" y1="21" x2="10" y2="14" />
  </svg>

  <!-- Plain text mode: monospace T -->
  <svg v-else-if="name === 'plain'" :width="s" :height="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="4 7 4 4 20 4 20 7" />
    <line x1="12" y1="4" x2="12" y2="20" />
    <line x1="8" y1="20" x2="16" y2="20" />
  </svg>

  <!-- Focus mode: crosshair/target -->
  <svg v-else-if="name === 'focus'" :width="s" :height="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="12" cy="12" r="7" />
    <circle cx="12" cy="12" r="3" />
    <line x1="12" y1="2" x2="12" y2="5" />
    <line x1="12" y1="19" x2="12" y2="22" />
    <line x1="2" y1="12" x2="5" y2="12" />
    <line x1="19" y1="12" x2="22" y2="12" />
  </svg>

  <!-- Clean struck text: magic wand -->
  <svg v-else-if="name === 'clean'" :width="s" :height="s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M15 4V2" />
    <path d="M15 16v-2" />
    <path d="M8 9h2" />
    <path d="M20 9h2" />
    <path d="M17.8 11.8L22 7.6" />
    <path d="M15 9h.01" />
    <path d="M17.8 6.2L22 2" />
    <path d="M3 21l9-9" />
    <path d="M12.2 6.2L2 16.4" />
  </svg>
</template>
