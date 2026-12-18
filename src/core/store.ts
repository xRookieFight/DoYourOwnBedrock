import { create } from 'zustand'
import { parseDesign } from './design'
import { createElement, createPreset } from './presets'
import type { EditorStore, MenuDesign, MenuElement } from './types'

const STORAGE_KEY = 'bedrock-menu.design.v1'
const HISTORY_LIMIT = 100

function restore() {
  try {
    const json = localStorage.getItem(STORAGE_KEY)
    if (json) return parseDesign(json)
  } catch {
    // Storage may be disabled or contain an invalid design.
  }
  return createPreset('new_2026')
}

function save(design: MenuDesign) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(design))
  } catch {
    // Uploaded textures can exceed the browser quota.
  }
}

function push(history: MenuDesign[], design: MenuDesign) {
  return [...history.slice(1 - HISTORY_LIMIT), design]
}

function selection(design: MenuDesign, ids: string[]) {
  const available = new Set(design.elements.map(element => element.id))
  return [...new Set(ids)].filter(id => available.has(id))
}

function nextLayer(elements: MenuElement[]) {
  return elements.reduce((next, item) => Math.max(next, item.zIndex + 1), 0)
}

function differs<T extends object>(current: T, patch: Partial<T>) {
  return (Object.keys(patch) as (keyof T)[]).some(key => patch[key] !== current[key])
}

export const useEditorStore = create<EditorStore>((set, get) => {
  let transaction: AbortController | undefined
  let changed = false

  function finish() {
    transaction?.abort()
    transaction = undefined
    if (changed) save(get().design)
    changed = false
  }

  function edit(patch: Partial<MenuDesign>, selectedIds = get().selectedIds) {
    const { design, past } = get()
    const next = { ...design, ...patch, updatedAt: Date.now() }
    const record = !changed
    changed = !!transaction
    set({
      design: next, selectedIds, future: [],
      past: record ? push(past, design) : past,
    })
    if (!transaction) save(next)
  }

  function travel(from: 'past' | 'future', to: 'past' | 'future') {
    finish()
    const state = get()
    const design = state[from].at(-1)
    if (!design) return
    set({
      design, selectedIds: selection(design, state.selectedIds),
      [from]: state[from].slice(0, -1), [to]: push(state[to], state.design),
    })
    save(design)
  }

  return {
    design: restore(), selectedIds: [], zoom: 1, showGrid: false, snap: 8, past: [], future: [],
    loadDesign(design) {
      finish()
      set({ design, selectedIds: [], past: [], future: [] })
      save(design)
    },
    resetToPreset(preset) {
      get().loadDesign(createPreset(preset))
    },
    addElement(kind) {
      finish()
      const { elements } = get().design
      const element = createElement(kind, nextLayer(elements))
      edit({ elements: [...elements, element] }, [element.id])
      return element.id
    },
    updateElement(id, patch) {
      const { elements } = get().design
      const index = elements.findIndex(item => item.id === id)
      if (index < 0) return
      const current = elements[index]
      const { style, ...fields } = patch
      if (!differs(current, fields) && (!style || !differs(current.style, style))) return
      const next = elements.slice()
      next[index] = { ...current, ...fields, id, style: style ? { ...current.style, ...style } : current.style }
      edit({ elements: next })
    },
    removeElements(ids) {
      finish()
      const { design, selectedIds } = get()
      const removed = new Set(ids)
      const elements = design.elements.filter(item => !removed.has(item.id))
      if (elements.length !== design.elements.length) {
        edit({ elements }, selectedIds.filter(id => !removed.has(id)))
      }
    },
    duplicateElements(ids) {
      finish()
      const { elements } = get().design
      const layer = nextLayer(elements)
      const copies = elements.filter(item => ids.includes(item.id))
        .sort((a, b) => a.zIndex - b.zIndex)
        .map((item, i) => ({
          ...item, id: crypto.randomUUID(), name: `${item.name} copy`,
          x: item.x + 24, y: item.y + 24, zIndex: layer + i,
        }))
      if (copies.length) edit({ elements: [...elements, ...copies] }, copies.map(item => item.id))
    },
    reorder(id, direction) {
      finish()
      const elements = [...get().design.elements].sort((a, b) => a.zIndex - b.zIndex)
      const index = elements.findIndex(item => item.id === id)
      const target = { top: elements.length - 1, bottom: 0, up: index + 1, down: index - 1 }[direction]
      if (index < 0 || target < 0 || target >= elements.length || index === target) return
      elements.splice(target, 0, ...elements.splice(index, 1))
      edit({ elements: elements.map((item, zIndex) => ({ ...item, zIndex })) })
    },
    select(ids, additive = false) {
      const { design, selectedIds } = get()
      const next = new Set(additive ? selectedIds : [])
      for (const id of ids) {
        if (additive && next.has(id)) next.delete(id)
        else next.add(id)
      }
      set({ selectedIds: selection(design, [...next]) })
    },
    setBackground(patch) {
      const { background } = get().design
      if (differs(background, patch)) edit({ background: { ...background, ...patch } })
    },
    setView: patch => set(patch),
    beginTransaction() {
      finish()
      transaction = new AbortController()
      if (typeof window !== 'undefined') {
        const { signal } = transaction
        for (const event of ['pointerup', 'pointercancel', 'click', 'blur', 'pagehide']) {
          window.addEventListener(event, finish, { signal })
        }
        window.addEventListener('keyup', event => {
          if (event.key.startsWith('Arrow')) finish()
        }, { signal })
      }
    },
    undo: () => travel('past', 'future'),
    redo: () => travel('future', 'past'),
  }
})
