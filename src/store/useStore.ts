import { create } from 'zustand'
import mockData from '../data/mockData.json'

export interface KnowledgeCard {
  title: string
  content: string
  images: string[]
}

export interface Recommendation {
  id: string
  employeeId: string
  scenario: string
  errorDescription: string
  knowledgePoint: string
  trainingTheme: string
  pushedAt: string
  cardContent: KnowledgeCard
}

interface AppState {
  currentView: 'admin' | 'user'
  recommendations: Recommendation[]
  searchQuery: string
  filterEmployeeId: string
  filterTheme: string
  filterScenario: string
  setCurrentView: (view: 'admin' | 'user') => void
  setSearchQuery: (query: string) => void
  setFilterEmployeeId: (id: string) => void
  setFilterTheme: (theme: string) => void
  setFilterScenario: (scenario: string) => void
}

export const useStore = create<AppState>((set) => ({
  currentView: 'admin',
  recommendations: mockData as Recommendation[],
  searchQuery: '',
  filterEmployeeId: '',
  filterTheme: '',
  filterScenario: '',
  setCurrentView: (view) => set({ currentView: view }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setFilterEmployeeId: (id) => set({ filterEmployeeId: id }),
  setFilterTheme: (theme) => set({ filterTheme: theme }),
  setFilterScenario: (scenario) => set({ filterScenario: scenario }),
}))
