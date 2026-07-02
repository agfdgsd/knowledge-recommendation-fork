import { Fragment, useState } from 'react'
import { useStore, Recommendation } from '../store/useStore'
import { Search, X, ChevronLeft, ChevronRight, ChevronDown, ShieldCheck } from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import RecommendationEvidence from './RecommendationEvidence'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

type SlideItem =
  | { type: 'text'; title: string; content: string }
  | { type: 'image'; src: string }

const KnowledgeCardModal = ({ recommendation, onClose }: { recommendation: Recommendation; onClose: () => void }) => {
  const [currentSlide, setCurrentSlide] = useState(0)
  const slides: SlideItem[] = [
    { type: 'text' as const, title: recommendation.cardContent.title, content: recommendation.cardContent.content },
    ...recommendation.cardContent.images.map(img => ({ type: 'image' as const, src: img }))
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
            <div className="p-10 max-w-3xl w-full text-left">
              <div className="flex justify-start mb-5">
                <ShieldCheck className="w-11 h-11 text-indigo-500" />
              </div>
              <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-purple-600 mb-4">{slides[currentSlide].title}</h3>
              <p className="text-xs text-gray-500 mb-4">
                来源页码：{recommendation.cardContent.sourcePage || recommendation.cardContent.sourcePages?.join(', ') || '未标注'}
              </p>
              <p className="text-lg text-gray-700 leading-relaxed whitespace-pre-line">{slides[currentSlide].content}</p>
            </div>
          ) : (
            <img src={slides[currentSlide].src} alt="Knowledge Card" className="w-full h-full object-contain p-4" />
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
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null)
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
            <table className="w-full min-w-[1480px] text-left text-sm border-collapse table-fixed">
              <colgroup>
                <col className="w-[120px]" />
                <col className="w-[120px]" />
                <col className="w-[360px]" />
                <col className="w-[280px]" />
                <col className="w-[220px]" />
                <col className="w-[180px]" />
                <col className="w-[200px]" />
              </colgroup>
              <thead className="bg-white/40 text-gray-700 font-semibold border-b border-white/30">
                <tr>
                  <th className="px-6 py-5 align-top whitespace-nowrap">员工ID</th>
                  <th className="px-6 py-5 align-top whitespace-nowrap">场景</th>
                  <th className="px-6 py-5 align-top whitespace-nowrap">错误情形</th>
                  <th className="px-6 py-5 align-top whitespace-nowrap">涉及知识点</th>
                  <th className="px-6 py-5 align-top whitespace-nowrap">涉及培训主题</th>
                  <th className="px-6 py-5 align-top whitespace-nowrap">知识推送时间</th>
                  <th className="px-6 py-5 align-top whitespace-nowrap">推荐知识卡片</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/20">
                {paginatedData.map((rec) => {
                  const isExpanded = expandedRowId === rec.id

                  return (
                    <Fragment key={rec.id}>
                      <tr className="hover:bg-white/30 transition-all duration-300">
                        <td className="px-6 py-5 align-top font-semibold text-gray-800 truncate">{rec.employeeId}</td>
                        <td className="px-6 py-5 align-top">
                      <span className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap",
                        rec.scenario === '合规考试' 
                          ? "bg-purple-100/70 text-purple-700" 
                          : "bg-emerald-100/70 text-emerald-700"
                      )}>
                        {rec.scenario}
                      </span>
                        </td>
                        <td className="px-6 py-5 align-top">
                          <div className="line-clamp-2 break-words leading-6 text-gray-700" title={rec.errorDescription}>
                            {rec.errorDescription}
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedRowId(isExpanded ? null : rec.id)}
                            aria-expanded={isExpanded}
                            className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            {isExpanded ? '收起' : '展开'}
                          </button>
                        </td>
                        <td className="px-6 py-5 align-top">
                          <div className="line-clamp-2 break-words leading-6 text-gray-600" title={rec.knowledgePoint}>
                            {rec.knowledgePoint}
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedRowId(isExpanded ? null : rec.id)}
                            aria-expanded={isExpanded}
                            className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            {isExpanded ? '收起' : '展开'}
                          </button>
                        </td>
                        <td className="px-6 py-5 align-top text-gray-600" title={rec.trainingTheme}>
                          <div className="line-clamp-2 break-words leading-6">{rec.trainingTheme}</div>
                          <button
                            type="button"
                            onClick={() => setExpandedRowId(isExpanded ? null : rec.id)}
                            aria-expanded={isExpanded}
                            className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                          >
                            {isExpanded ? '收起' : '展开'}
                          </button>
                        </td>
                        <td className="px-6 py-5 align-top text-gray-500 whitespace-nowrap">{rec.pushedAt}</td>
                        <td className="px-6 py-5 align-top">
                          <div className="flex">
                            <button
                              type="button"
                              onClick={() => setSelectedRec(rec)}
                              className="px-4 py-2 modern-btn text-sm"
                            >
                              查看卡片
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-white/25">
                          <td colSpan={7} className="px-6 pb-6 pt-0">
                            <div className="rounded-2xl border border-white/50 bg-white/40 p-5 shadow-inner space-y-6">
                              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                                <span className="rounded-full bg-white/60 px-3 py-1">员工ID：{rec.employeeId}</span>
                                <span className="rounded-full bg-white/60 px-3 py-1">场景：{rec.scenario}</span>
                                <span className="rounded-full bg-white/60 px-3 py-1">知识推送时间：{rec.pushedAt}</span>
                              </div>

                              <section>
                                <h3 className="mb-3 text-sm font-bold text-gray-800">推荐信息</h3>
                                <div className="overflow-hidden rounded-xl border border-white/50 bg-white/55">
                                  <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-5 border-b border-white/45 px-4 py-3">
                                    <p className="text-xs font-semibold leading-6 text-gray-500">涉及知识点</p>
                                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{rec.knowledgePoint}</p>
                                  </div>
                                  <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-5 border-b border-white/45 px-4 py-3">
                                    <p className="text-xs font-semibold leading-6 text-gray-500">涉及培训主题</p>
                                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{rec.trainingTheme}</p>
                                  </div>
                                  <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-5 px-4 py-3">
                                    <p className="text-xs font-semibold leading-6 text-gray-500">推荐知识卡片</p>
                                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{rec.cardContent.title}</p>
                                  </div>
                                </div>
                              </section>

                              <section>
                                <h3 className="mb-3 text-sm font-bold text-gray-800">错误具体信息</h3>
                                <RecommendationEvidence recommendation={rec} />
                              </section>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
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
