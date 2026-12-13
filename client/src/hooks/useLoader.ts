import { create } from 'zustand'

interface LoaderState {
  isLoading: boolean
  activeTasks: ReadonlySet<symbol>
  beginLoading: () => () => void
}

const useLoader = create<LoaderState>((set) => ({
  isLoading: false,
  activeTasks: new Set(),
  beginLoading: () => {
    const task = Symbol('loading-task')
    set((state) => {
      const activeTasks = new Set(state.activeTasks)
      activeTasks.add(task)
      return { activeTasks, isLoading: true }
    })

    let finished = false
    return () => {
      if (finished) {
        return
      }
      finished = true

      set((state) => {
        if (!state.activeTasks.has(task)) {
          return state
        }

        const activeTasks = new Set(state.activeTasks)
        activeTasks.delete(task)
        return { activeTasks, isLoading: activeTasks.size > 0 }
      })
    }
  },
}))

export default useLoader
