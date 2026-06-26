import React, { useState } from 'react'
import { useStore, Recommendation } from '../store/useStore'
import { Search, X, ChevronLeft, ChevronRight, ChevronDown, ShieldCheck } from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const KnowledgeCardModal = ({ recommendation, onClose }: { recommendation: Recommendation; onClose: () => void }) => {
  const [currentSlide, setCurrentSlide] = useState(0)
  const slides = [
    { type: 'text', title: recommendation.cardContent.title, content: recommendation.cardContent.content },
    ...recommendation.cardContent.images.map(img => ({ type: 'image', src: img }))
  ]








  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="glass rounded-3xl shadow-xl w-full max-w-4xl overflow-hidden relative neumorph-card">
        <button 
          onClick={onClose}
          className="absolute top-5 right-5 p-3 modern-input rounded-2xl z-10"
        >
          <X className="w-5 h-5 text-gray-600" />
        </button>

        <div className="aspect-[16/9] bg-gradient-to-br from-white/80 to-gray-50/80 flex items-center justify-center relative">
          {slides[currentSlide].type === 'text' ? (
            <div className="p-10 text-center max-w-3xl">
              <div className="flex justify-center mb-5">
                <ShieldCheck className="w-11 h-11 text-indigo-500" />
              </div>
              <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-purple-600 mb-4">{slides[currentSlide].title}</h3>
              <p className="text-lg text-gray-700 leading-relaxed">{slides[currentSlide].content}</p>
            </div>
          ) : (
            <img src={slides[currentSlide].src} alt="Knowledge Card" className="w-full h-full object-cover" />
          )}

          {slides.length > 1 && (
            <>
              <button 
                onClick={() => setCurrentSlide(prev => (prev - 1 + slides.length) % slides.length)}
                className="absolute left-6 p-3 modern-input rounded-full"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
              <button 
                onClick={() => setCurrentSlide(prev => (prev + 1) % slides.length)}
                className="absolute right-6 p-3 modern-input rounded-full"
              >
                <ChevronRight className="w-5 h-5 text-gray-700" />
              </button>
            </>
          )}
        </div>

        <div className="p-6 flex justify-center gap-2.5 bg-white/30">
          {slides.map((_, idx) => (
            <div 
              key={idx}
              className={cn(
                "h-2.5 rounded-full transition-all duration-300",
                currentSlide === idx ? "bg-gradient-to-r from-indigo-500 to-purple-600 w-8" : "bg-gray-300 w-2.5 hover:bg-gray-400"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

const AdminDashboard = () => {
  const { 
    recommendations, 
    searchQuery, 
    setSearchQuery, 
    filterEmployeeId, 
    setFilterEmployeeId, 
    filterTheme, 
    setFilterTheme,
    filterScenario,
    setFilterScenario
  } = useStore()
  
  const [selectedRec, setSelectedRec] = useState<Recommendation | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const filteredData = recommendations.filter(rec => {
    const matchesSearch = 
      rec.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.errorDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.knowledgePoint.toLowerCase().includes(searchQuery.toLowerCase())
    
    const matchesId = filterEmployeeId === '' || rec.employeeId === filterEmployeeId
    const matchesTheme = filterTheme === '' || rec.trainingTheme === filterTheme
    const matchesScenario = filterScenario === '' || rec.scenario === filterScenario

    return matchesSearch && matchesId && matchesTheme && matchesScenario
  })

  const totalPages = Math.ceil(filteredData.length / pageSize)
  const paginatedData = filteredData.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const uniqueEmployeeIds = Array.from(new Set(recommendations.map(r => r.employeeId))).filter(Boolean).sort()
  const uniqueThemes = Array.from(new Set(recommendations.map(r => r.trainingTheme))).filter(Boolean).sort()
  const uniqueScenarios = Array.from(new Set(recommendations.map(r => r.scenario))).filter(Boolean).sort()

  return (
    <div className="p-10 min-h-screen">
      <div className="max-w-[1600px] mx-auto space-y-8">
        {/* Header & Controls */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 glass p-8 rounded-3xl neumorph-card">
          <div className="shrink-0">
            <h1 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 via-purple-600 to-blue-600">
              知识推荐管理
            </h1>
            <p className="text-gray-500 mt-2">管理和查看员工的合规知识推荐</p>
          </div>
          
          <div className="flex flex-wrap gap-4 w-full justify-end">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input 
                type="text"
                placeholder="搜索员工、错误情形、知识点..."
                className="w-full pl-12 pr-5 py-3.5 modern-input text-sm placeholder:text-gray-400"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="relative">
              <select 
                className="px-5 py-3.5 pr-10 modern-input text-sm min-w-[130px] cursor-pointer"
                value={filterEmployeeId}
                onChange={(e) => setFilterEmployeeId(e.target.value)}
              >
                <option value="">所有员工ID</option>
                {uniqueEmployeeIds.map(id => <option key={id} value={id}>{id}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>

            <div className="relative">
              <select 
                className="px-5 py-3.5 pr-10 modern-input text-sm min-w-[130px] cursor-pointer"
                value={filterScenario}
                onChange={(e) => setFilterScenario(e.target.value)}
              >
                <option value="">所有场景</option>
                {uniqueScenarios.map(sc => <option key={sc} value={sc}>{sc}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>

            <div className="relative">
              <select 
                className="px-5 py-3.5 pr-10 modern-input text-sm min-w-[160px] cursor-pointer"
                value={filterTheme}
                onChange={(e) => setFilterTheme(e.target.value)}
              >
                <option value="">所有培训主题</option>
                {uniqueThemes.map(theme => <option key={theme} value={theme}>{theme}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="glass rounded-3xl overflow-hidden neumorph-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse table-fixed">
              <thead className="bg-white/40 text-gray-700 font-semibold border-b border-white/30">
                <tr>
                  <th className="px-8 py-5 w-[110px]">员工ID</th>
                  <th className="px-8 py-5 w-[130px]">场景</th>
                  <th className="px-8 py-5 w-[30%]">错误情形</th>
                  <th className="px-8 py-5 w-[20%]">涉及知识点</th>
                  <th className="px-8 py-5 w-[15%]">涉及培训主题</th>
                  <th className="px-8 py-5 w-[170px]">知识推送时间</th>
                  <th className="px-8 py-5 w-[140px]">推荐知识卡片</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/20">
                {paginatedData.map((rec, idx) => (
                  <tr key={rec.id} className="hover:bg-white/30 transition-all duration-300">
                    <td className="px-8 py-5 font-semibold text-gray-800 truncate">{rec.employeeId}</td>
                    <td className="px-8 py-5">
                      <span className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap",
                        rec.scenario === '合规考试' 
                          ? "bg-purple-100/70 text-purple-700" 
                          : "bg-emerald-100/70 text-emerald-700"
                      )}>
                        {rec.scenario}
                      </span>
                    </td>
                    <td className="px-8 py-5">
                      <div className="line-clamp-2 text-gray-700" title={rec.errorDescription}>
                        {rec.errorDescription}
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="line-clamp-2 text-gray-600" title={rec.knowledgePoint}>
                        {rec.knowledgePoint}
                      </div>
                    </td>
                    <td className="px-8 py-5 truncate text-gray-600" title={rec.trainingTheme}>{rec.trainingTheme}</td>
                    <td className="px-8 py-5 text-gray-500 whitespace-nowrap">{rec.pushedAt}</td>
                    <td className="px-8 py-5">
                      <button 
                        onClick={() => setSelectedRec(rec)}
                        className="px-4 py-2 modern-btn text-sm"
                      >
                        查看卡片
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-8 py-6 border-t border-white/30 flex items-center justify-between bg-white/20">
            <div className="flex items-center gap-5">
              <span className="text-gray-600">每页显示</span>
              <div className="relative">
                <select 
                  className="modern-input px-4 pr-10 py-2.5 cursor-pointer"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value))
                    setCurrentPage(1)
                  }}
                >
                  {[5, 10, 20, 50].map(size => <option key={size} value={size}>{size}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button 
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
                className="p-3 modern-input disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
              <span className="text-base text-gray-700">
                第 {currentPage} 页 / 共 {totalPages} 页
              </span>
              <button 
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
                className="p-3 modern-input disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5 text-gray-700" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {selectedRec && (
        <KnowledgeCardModal 
          recommendation={selectedRec} 
          onClose={() => setSelectedRec(null)} 
        />
      )}
    </div>
  )
}

export default AdminDashboard
