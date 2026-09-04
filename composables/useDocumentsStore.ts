import { reactive, computed } from "vue"
import type { Project, Document, JournalEntry } from "~/types"

interface DocumentsState {
  projects: Project[]
  documents: Document[]
  journal: JournalEntry[]
  activeProjectId: string | null
  activeDocumentId: string | null
  loading: boolean
}

const state = reactive<DocumentsState>({
  projects: [],
  documents: [],
  journal: [],
  activeProjectId: null,
  activeDocumentId: null,
  loading: false,
})

export function useDocumentsStore() {
  const activeProject = computed(() =>
    state.projects.find((p) => p.id === state.activeProjectId) ?? null,
  )

  async function fetchProjects() {
    state.loading = true
    try {
      state.projects = await $fetch<Project[]>("/api/projects")
    } catch {
      // 401 or network error — leave the empty list; auth redirect is owned by checkSession().
      state.projects = []
    } finally {
      state.loading = false
    }
  }

  async function createProject(title: string): Promise<Project | null> {
    try {
      const proj = await $fetch<Project>("/api/projects", { method: "POST", body: { title } })
      state.projects = [...state.projects, proj]
      return proj
    } catch { return null }
  }

  async function deleteProject(id: string) {
    await $fetch(`/api/projects/${id}`, { method: "DELETE" })
    state.projects = state.projects.filter((p) => p.id !== id)
    state.documents = state.documents.filter((d) => d.projectId !== id)
    if (state.activeProjectId === id) state.activeProjectId = null
  }

  async function fetchDocuments(projectId?: string) {
    const qs = projectId ? `?projectId=${encodeURIComponent(projectId)}` : ""
    try {
      return (state.documents = await $fetch<Document[]>(`/api/documents${qs}`))
    } catch {
      state.documents = []
      return state.documents
    }
  }

  async function createDocument(title: string, projectId?: string): Promise<Document | null> {
    try {
      const doc = await $fetch<Document>("/api/documents", {
        method: "POST",
        body: { title, content: "", projectId: projectId ?? null },
      })
      state.documents = [...state.documents, doc]
      return doc
    } catch { return null }
  }

  async function saveDocument(id: string, patch: Partial<Pick<Document, "title" | "content" | "docType">>) {
    await $fetch(`/api/documents/${id}`, { method: "PUT", body: patch })
    const idx = state.documents.findIndex((d) => d.id === id)
    if (idx >= 0) {
      // If content changed, recompute counts locally for responsiveness
      const existing = state.documents[idx]
      const next = { ...existing, ...patch, updatedAt: new Date().toISOString() }
      if (patch.content !== undefined) {
        next.wordCount = patch.content.trim() ? patch.content.trim().split(/\s+/).length : 0
        next.charCount = [...patch.content].length
      }
      state.documents = [...state.documents]
      state.documents[idx] = next
    }
  }

  async function deleteDocument(id: string) {
    await $fetch(`/api/documents/${id}`, { method: "DELETE" })
    state.documents = state.documents.filter((d) => d.id !== id)
    if (state.activeDocumentId === id) state.activeDocumentId = null
  }

  async function fetchJournal(from?: string, to?: string) {
    const qs = from && to ? `?from=${from}&to=${to}` : ""
    try {
      return (state.journal = await $fetch<JournalEntry[]>(`/api/journal${qs}`))
    } catch {
      state.journal = []
      return state.journal
    }
  }

  async function saveJournal(entry: { entryDate: string; content: string; mood?: string; writingDurationSeconds?: number }) {
    const res = await $fetch<{ id: string; updated: boolean }>("/api/journal", { method: "POST", body: entry })
    const idx = state.journal.findIndex((j) => j.entryDate === entry.entryDate)
    const full: JournalEntry = {
      id: res.id,
      userId: "",
      entryDate: entry.entryDate,
      content: entry.content,
      mood: entry.mood,
      wordCount: entry.content.trim() ? entry.content.trim().split(/\s+/).length : 0,
      charCount: [...entry.content].length,
      writingDurationSeconds: entry.writingDurationSeconds ?? 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    if (idx >= 0) {
      state.journal = [...state.journal]
      state.journal[idx] = { ...state.journal[idx], ...full }
    } else {
      state.journal = [...state.journal, full]
    }
    return res
  }

  function setActiveProject(id: string | null) { state.activeProjectId = id }
  function setActiveDocument(id: string | null) { state.activeDocumentId = id }

  return {
    state,
    activeProject,
    fetchProjects,
    createProject,
    deleteProject,
    fetchDocuments,
    createDocument,
    saveDocument,
    deleteDocument,
    fetchJournal,
    saveJournal,
    setActiveProject,
    setActiveDocument,
  }
}
