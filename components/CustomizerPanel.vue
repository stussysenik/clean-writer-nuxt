<script setup lang="ts">
import { ref, computed } from "vue"
import type { RisoTheme, SyntaxColorKey, HighlightConfig } from "~/types"
import { FONT_OPTIONS, FONT_CATEGORIES, ALL_THEMES, getFont } from "~/constants"
import { useThemeStore } from "~/composables/useThemeStore"
import { isValidHex } from "~/types"

const props = defineProps<{ theme: RisoTheme }>()
const emit = defineEmits<{ (e: "close"): void }>()

const themeStore = useThemeStore()

// ── Tabs ──
type Tab = "colors" | "type"
const tab = ref<Tab>("colors")

// ── Color editing state ──
// Live hex string per editor key; initialized from the resolved theme.
const editorKeys = ["background", "text", "accent", "cursor", "selection", "strikethrough"] as const
type EditorKey = (typeof editorKeys)[number]
const syntaxKeys: { key: SyntaxColorKey; label: string }[] = [
  { key: "noun", label: "Noun" }, { key: "pronoun", label: "Pronoun" }, { key: "verb", label: "Verb" },
  { key: "adjective", label: "Adjective" }, { key: "adverb", label: "Adverb" }, { key: "preposition", label: "Preposition" },
  { key: "conjunction", label: "Conjunction" }, { key: "article", label: "Article" }, { key: "interjection", label: "Interjection" },
  { key: "url", label: "URL" }, { key: "number", label: "Number" }, { key: "hashtag", label: "Hashtag" },
]

const editorDraft = ref<Record<EditorKey, string>>({ background: "", text: "", accent: "", cursor: "", selection: "", strikethrough: "" })
const rhymeDraft = ref<string[]>([])

const hex = (e: Event) => (e.target as HTMLInputElement).value
const num = (e: Event) => +(e.target as HTMLInputElement).value

function syncDraftsFromTheme() {
  const t = props.theme
  editorDraft.value = {
    background: t.background, text: t.text, accent: t.accent,
    cursor: t.cursor, selection: t.selection, strikethrough: t.strikethrough,
  }
  rhymeDraft.value = t.rhymeColors ? [...t.rhymeColors] : []
}
syncDraftsFromTheme()

function commitEditor(key: EditorKey) {
  const hex = editorDraft.value[key]
  if (!isValidHex(hex)) return
  themeStore.setColor({ type: "editor", key }, hex)
}
function commitRhyme(index: number) {
  const hex = rhymeDraft.value[index]
  if (!isValidHex(hex)) return
  themeStore.setColor({ type: "rhyme", index }, hex)
}
function resetEditor(key: EditorKey) {
  themeStore.resetColor({ type: "editor", key })
  syncDraftsFromTheme()
}
function resetRhyme(index: number) {
  themeStore.resetColor({ type: "rhyme", index })
  syncDraftsFromTheme()
}
function isEditorOverridden(key: EditorKey) {
  return themeStore.isOverridden({ type: "editor", key })
}
function isSyntaxOverridden(key: SyntaxColorKey) {
  return themeStore.isOverridden({ type: "syntax", key })
}
function isRhymeOverridden(index: number) {
  return themeStore.isOverridden({ type: "rhyme", index })
}

function onSyntaxInput(key: SyntaxColorKey, hex: string) {
  if (isValidHex(hex)) themeStore.setColor({ type: "syntax", key }, hex)
}
function resetSyntax(key: SyntaxColorKey) {
  themeStore.resetColor({ type: "syntax", key })
}

function resetAll() {
  themeStore.resetAllOverrides()
  syncDraftsFromTheme()
}

// ── Custom theme saving ──
const customName = ref("")
const savedName = ref("")
function saveCustom() {
  const name = customName.value.trim() || "My Theme"
  themeStore.saveCustomTheme(name)
  savedName.value = name
  customName.value = ""
  setTimeout(() => (savedName.value = ""), 1500)
}

// ── Typography ──
const fontCategory = ref(getFont(themeStore.state.fontId).category)
const fontTab = computed(() => (FONT_CATEGORIES as readonly string[]).includes(fontCategory.value) ? fontCategory.value : "Mono")
function selectFont(id: string) { themeStore.setFont(id) }

// Typography numeric state (local mirrors; committed on input)
const tSize = ref(themeStore.state.fontSizeOffset)
const tLine = ref(themeStore.state.lineHeight ?? 1.6)
const tLetter = ref(themeStore.state.letterSpacing ?? 0)
const tPara = ref(themeStore.state.paragraphSpacing ?? 0)
function commitSize(v: number) { tSize.value = v; themeStore.setFontSizeOffset(v) }
function commitLine(v: number | null) { tLine.value = v ?? 1.6; themeStore.setLineHeight(v) }
function commitLetter(v: number | null) { tLetter.value = v ?? 0; themeStore.setLetterSpacing(v) }
function commitPara(v: number | null) { tPara.value = v ?? 0; themeStore.setParagraphSpacing(v) }

const previewText = "The quick brown fox jumps over the lazy dog."
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="emit('close')" />
      <div
        class="relative w-full max-w-2xl max-h-[88vh] rounded-2xl shadow-2xl border flex flex-col overflow-hidden"
        :style="{ backgroundColor: theme.background, borderColor: `${theme.text}18`, color: theme.text }
      ">
        <!-- Header -->
        <div class="flex items-center justify-between px-5 py-3 border-b" :style="{ borderColor: `${theme.text}12` }">
          <h2 class="text-sm font-bold tracking-tight uppercase">Customize</h2>
          <button
            class="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold opacity-60 hover:opacity-100 transition-opacity"
            :style="{ backgroundColor: `${theme.text}10` }"
            @click="emit('close')"
          >✕</button>
        </div>

        <!-- Tabs -->
        <div class="flex gap-1 px-5 pt-3">
          <button
            v-for="t in (['colors', 'type'] as Tab[])" :key="t"
            class="px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors capitalize"
            :style="tab === t ? { backgroundColor: theme.accent, color: theme.background } : { color: theme.text, opacity: 0.6 }"
            @click="tab = t"
          >{{ t }}</button>
        </div>

        <div class="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          <!-- ═══════════════ COLORS TAB ═══════════════ -->
          <template v-if="tab === 'colors'">
            <!-- Theme grid -->
            <section>
              <div class="text-[10px] font-semibold uppercase tracking-widest mb-2" style="opacity:0.45">Themes</div>
              <div class="grid grid-cols-4 sm:grid-cols-6 gap-2">
                <button
                  v-for="t in ALL_THEMES" :key="t.id"
                  class="group relative h-12 rounded-lg border overflow-hidden transition-transform hover:scale-105"
                  :style="{ borderColor: themeStore.state.themeId === t.id ? theme.accent : `${theme.text}18` }"
                  :title="t.name"
                  @click="themeStore.setTheme(t.id); syncDraftsFromTheme()"
                >
                  <div class="absolute inset-0 flex">
                    <div class="flex-1 h-full" :style="{ backgroundColor: t.background }" />
                    <div class="w-1/2 h-full flex flex-col">
                      <div class="flex-1" :style="{ backgroundColor: t.accent }" />
                      <div class="flex-1" :style="{ backgroundColor: t.highlight?.noun || t.text }" />
                    </div>
                  </div>
                  <span class="absolute bottom-0 inset-x-0 text-[8px] font-bold py-0.5 text-center" :style="{ backgroundColor: `${t.background}cc`, color: t.text }">{{ t.name }}</span>
                </button>
              </div>
            </section>

            <!-- Editor colors -->
            <section>
              <div class="text-[10px] font-semibold uppercase tracking-widest mb-2" style="opacity:0.45">Editor</div>
              <div class="space-y-1.5">
                <div v-for="key in editorKeys" :key="key" class="flex items-center gap-2">
                  <label class="text-xs capitalize w-24 shrink-0" style="opacity:0.7">{{ key }}</label>
                  <label class="relative w-8 h-8 rounded-md cursor-pointer border overflow-hidden" :style="{ borderColor: `${theme.text}20` }">
                    <input type="color" class="absolute inset-0 opacity-0 cursor-pointer w-full h-full" :value="editorDraft[key]" @input="(e)=>{(editorDraft[key]=hex(e)); commitEditor(key)}" />
                    <span class="block w-full h-full" :style="{ backgroundColor: editorDraft[key] }" />
                  </label>
                  <input
                    type="text"
                    class="flex-1 text-xs font-mono px-2 py-1 rounded-md bg-transparent border outline-none"
                    :style="{ borderColor: `${theme.text}18`, color: theme.text }"
                    :value="editorDraft[key]"
                    @change="(e)=>{const v=hex(e); editorDraft[key]=v; commitEditor(key)}"
                  />
                  <button v-if="isEditorOverridden(key)" class="text-[10px] px-1.5 py-1 rounded opacity-60 hover:opacity-100" @click="resetEditor(key)">reset</button>
                </div>
              </div>
            </section>

            <!-- Syntax colors -->
            <section>
              <div class="text-[10px] font-semibold uppercase tracking-widest mb-2" style="opacity:0.45">Syntax Colors</div>
              <div class="grid grid-cols-2 gap-1.5">
                <label v-for="s in syntaxKeys" :key="s.key" class="flex items-center gap-2 cursor-pointer">
                  <span class="relative w-6 h-6 rounded cursor-pointer border shrink-0" :style="{ borderColor: `${theme.text}20` }">
                    <input type="color" class="absolute inset-0 opacity-0 cursor-pointer w-full h-full" :value="theme.highlight[s.key]" @input="(e)=>onSyntaxInput(s.key,hex(e))" />
                    <span class="block w-full h-full rounded" :style="{ backgroundColor: theme.highlight[s.key] }" />
                  </span>
                  <span class="text-[11px] flex-1" style="opacity:0.75">{{ s.label }}</span>
                  <button v-if="isSyntaxOverridden(s.key)" class="text-[9px] opacity-50 hover:opacity-90" @click="resetSyntax(s.key)">reset</button>
                </label>
              </div>
            </section>

            <!-- Rhyme colors -->
            <section v-if="rhymeDraft.length">
              <div class="text-[10px] font-semibold uppercase tracking-widest mb-2" style="opacity:0.45">Rhyme Colors</div>
              <div class="flex flex-wrap gap-2">
                <label v-for="(_, i) in rhymeDraft" :key="i" class="relative w-8 h-8 rounded-md cursor-pointer border overflow-hidden" :style="{ borderColor: `${theme.text}20` }">
                  <input type="color" class="absolute inset-0 opacity-0 cursor-pointer w-full h-full" :value="rhymeDraft[i]" @input="(e)=>{rhymeDraft[i]=hex(e); commitRhyme(i)}" />
                  <span class="block w-full h-full" :style="{ backgroundColor: rhymeDraft[i] }" />
                </label>
              </div>
            </section>

            <!-- Save custom + reset -->
            <section class="flex flex-wrap items-center gap-2 pt-1">
              <input
                v-model="customName"
                type="text"
                placeholder="Name your theme…"
                class="flex-1 min-w-[140px] text-xs px-2 py-1.5 rounded-md bg-transparent border outline-none"
                :style="{ borderColor: `${theme.text}18`, color: theme.text }"
              />
              <button class="text-xs font-semibold px-3 py-1.5 rounded-md" :style="{ backgroundColor: theme.accent, color: theme.background }" @click="saveCustom">Save as Custom</button>
              <button class="text-xs px-3 py-1.5 rounded-md opacity-70 hover:opacity-100" :style="{ border: `1px solid ${theme.text}20` }" @click="resetAll">Reset Overrides</button>
              <span v-if="savedName" class="text-[10px] opacity-60">✓ saved “{{ savedName }}”</span>
            </section>
          </template>

          <!-- ═══════════════ TYPOGRAPHY TAB ═══════════════ -->
          <template v-if="tab === 'type'">
            <!-- Font category tabs -->
            <div class="flex gap-1 flex-wrap">
              <button
                v-for="c in FONT_CATEGORIES" :key="c"
                class="px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors"
                :style="fontTab === c ? { backgroundColor: theme.accent, color: theme.background } : { opacity: 0.55 }"
                @click="fontCategory = c"
              >{{ c }}</button>
            </div>

            <!-- Font list -->
            <section class="space-y-1">
              <button
                v-for="f in FONT_OPTIONS.filter(f => f.category === fontTab)" :key="f.id"
                class="w-full text-left px-3 py-2 rounded-lg border transition-colors"
                :style="themeStore.state.fontId === f.id
                  ? { borderColor: theme.accent, backgroundColor: `${theme.accent}12` }
                  : { borderColor: `${theme.text}12` }"
                @click="selectFont(f.id)"
              >
                <div class="text-sm" :style="{ fontFamily: f.family }">{{ f.name }}</div>
                <div class="text-[10px] mt-0.5" style="opacity:0.5" :style="{ fontFamily: f.family }">{{ previewText }}</div>
              </button>
            </section>

            <!-- Live preview -->
            <section class="rounded-lg border p-4" :style="{ borderColor: `${theme.text}15` }">
              <p class="text-sm leading-relaxed" :style="{ fontFamily: getFont(themeStore.state.fontId).family, fontSize: (16 + themeStore.state.fontSizeOffset) + 'px', lineHeight: tLine, letterSpacing: tLetter + 'em' }">
                {{ previewText }}
              </p>
            </section>

            <!-- Sliders -->
            <section class="space-y-4">
              <div>
                <div class="flex justify-between text-[11px] mb-1"><span style="opacity:0.6">Size</span><span class="font-mono" style="opacity:0.5">{{ tSize > 0 ? '+' : '' }}{{ tSize }}px</span></div>
                <input type="range" min="-4" max="8" step="1" :value="tSize" @input="commitSize(num($event))" class="w-full accent-current" />
              </div>
              <div>
                <div class="flex justify-between text-[11px] mb-1"><span style="opacity:0.6">Line Height</span><span class="font-mono" style="opacity:0.5">{{ tLine.toFixed(2) }}</span></div>
                <input type="range" min="1.2" max="2.2" step="0.05" :value="tLine" @input="commitLine(num($event))" class="w-full accent-current" />
              </div>
              <div>
                <div class="flex justify-between text-[11px] mb-1"><span style="opacity:0.6">Letter Spacing</span><span class="font-mono" style="opacity:0.5">{{ tLetter.toFixed(3) }}em</span></div>
                <input type="range" min="-0.05" max="0.15" step="0.005" :value="tLetter" @input="commitLetter(num($event))" class="w-full accent-current" />
              </div>
              <div>
                <div class="flex justify-between text-[11px] mb-1"><span style="opacity:0.6">Paragraph Spacing</span><span class="font-mono" style="opacity:0.5">{{ tPara.toFixed(2) }}em</span></div>
                <input type="range" min="0" max="2.5" step="0.1" :value="tPara" @input="commitPara(num($event))" class="w-full accent-current" />
              </div>
            </section>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>
