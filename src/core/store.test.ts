import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useEditorStore } from './store'

const state = useEditorStore.getState

beforeEach(() => state().resetToPreset('blank'))
afterEach(() => vi.unstubAllGlobals())

it('restores edits in both directions and discards a stale redo branch', () => {
  const id = state().addElement('button')
  const original = state().design
  state().updateElement(id, { style: { opacity: 0.7 } })
  const edited = state().design
  expect(edited.elements[0].style).toEqual({ ...original.elements[0].style, opacity: 0.7 })
  state().undo()
  expect(state().design).toEqual(original)
  state().redo()
  expect(state().design).toEqual(edited)
  state().undo()
  state().setBackground({ color: '#228877' })
  state().redo()
  expect(state().future).toHaveLength(0)
  expect(state().design.background.color).toBe('#228877')
})

it('groups a drag across layers and separates the next edit on pointer release', () => {
  const target = new EventTarget()
  vi.stubGlobal('window', target)
  const a = state().addElement('button')
  const b = state().addElement('panel')
  const initial = state().design
  state().beginTransaction()
  state().updateElement(a, { x: 32 })
  state().updateElement(a, { x: 64 })
  state().updateElement(b, { y: 56 })
  target.dispatchEvent(new Event('pointerup'))
  const moved = state().design
  state().updateElement(b, { name: 'Panel 2' })
  state().undo()
  expect(state().design).toEqual(moved)
  state().undo()
  expect(state().design).toEqual(initial)
  state().redo()
  expect(state().design).toEqual(moved)
})

it('ignores empty gestures and view changes and keeps only the last 100 edits', () => {
  state().beginTransaction()
  state().beginTransaction()
  state().setView({ showGrid: true })
  state().undo()
  expect(state().past).toHaveLength(0)
  for (let i = 1; i <= 105; i++) state().setBackground({ blur: i })
  expect(state().past).toHaveLength(100)
  for (let i = 0; i <= 100; i++) state().undo()
  expect(state().design.background.blur).toBe(5)
  expect(state().future).toHaveLength(100)
  expect(state().showGrid).toBe(true)
})

it('finishes alignment when the click bubbles and ignores modifier releases during a drag', () => {
  const target = new EventTarget()
  vi.stubGlobal('window', target)
  const id = state().addElement('button')
  state().beginTransaction()
  state().updateElement(id, { x: 0 })
  target.dispatchEvent(new Event('click'))
  state().updateElement(id, { x: 100 })
  state().beginTransaction()
  state().updateElement(id, { x: 200 })
  target.dispatchEvent(Object.assign(new Event('keyup'), { key: 'Alt' }))
  state().updateElement(id, { x: 300 })
  target.dispatchEvent(new Event('pointerup'))
  state().undo()
  expect(state().design.elements[0].x).toBe(100)
  state().undo()
  expect(state().design.elements[0].x).toBe(0)
})

it('updates layers and clears orphaned selections', () => {
  const id = state().addElement('text')
  state().duplicateElements([id])
  const [copy] = state().selectedIds
  expect(copy).not.toBe(id)
  state().reorder(copy, 'bottom')
  expect(state().design.elements.map(item => item.id)).toEqual([copy, id])
  state().removeElements([copy])
  expect(state().selectedIds).toEqual([])
  state().undo()
  expect(state().design.elements).toHaveLength(2)
})

it('restores the last design and tolerates unavailable storage', async () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: data.get.bind(data), setItem: data.set.bind(data) })
  state().addElement('image')
  vi.resetModules()
  const reloaded = (await import('./store')).useEditorStore.getState()
  expect(reloaded.design).toEqual(state().design)
  expect(reloaded.past).toEqual([])
  vi.stubGlobal('localStorage', { setItem() { throw new Error('Quota exceeded') } })
  expect(() => state().addElement('panel')).not.toThrow()
})
