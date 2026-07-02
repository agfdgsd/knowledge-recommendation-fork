import { create } from 'zustand'
import mockData from '../data/mockData.json'

export interface KnowledgeCard {
  title: string
  content: string
  images: string[]
  sourcePage?: string
  sourcePages?: number[]
  sourceText?: string
  sourceContext?: string
  pptOriginal?: string[]
  employeeCard?: string[]
  curationStatus?: string
  curatedId?: string
}

export interface Recommendation {
  id: string
  employeeId: string
  scenario: string
  questionId?: string
  questionText?: string
  optionText?: string
  explanation?: string
  userAnswer?: string
  correctAnswer?: string
  activityId?: string
  activityType?: string
  activityIssue?: string
  activityIssueSource?: string
  trainingContent?: string
  mappingIssue?: string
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
