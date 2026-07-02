import { useState, useRef, useEffect } from 'react'
import { useStore, Recommendation } from '../store/useStore'
import { BookOpen, Calendar, ArrowRight, ChevronLeft, ChevronRight, Search, ChevronDown, UserCircle, AlertTriangle, ShieldCheck, FileText } from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import RecommendationEvidence from './RecommendationEvidence'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

type SlideItem =
  | { type: 'text'; title: string; content: string }
  | { type: 'image'; src: string }

const SearchableUserSelect = ({ 
  users, 
  activeUserId, 
  onSelect 
}: { 
  users: string[], 
  activeUserId: string, 
  onSelect: (id: string) => void 
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const filteredUsers = search 
    ? users.filter(id => id.toLowerCase().includes(search.toLowerCase()))
    : users // 没有搜索词时显示所有用户

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative" ref={containerRef} style={{ zIndex: 99999 }}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-4 py-3 modern-input text-sm min-w-[160px] justify-between"
      >
        <div className="flex items-center gap-2">
          <UserCircle className="w-5 h-5 text-indigo-600" />
          <span className="text-gray-700">{activeUserId || '选择用户'}</span>
        </div>
        <ChevronDown className={cn("w-4 h-4 text-gray-500 transition-transform duration-300", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 glass rounded-2xl shadow-2xl border border-white/50 z-[999999] overflow-hidden" style={{ position: 'absolute', zIndex: 999999 }}>
          <div className="p-3 border-b border-white/30">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                autoFocus
                type="text"
                placeholder="搜索员工 ID..."
                className="w-full pl-10 pr-4 py-3 modern-input text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto py-2">
            {filteredUsers.length > 0 ? (
              filteredUsers.map(id => (
                <button
                  key={id}
                  onClick={() => {
                    onSelect(id)
                    setIsOpen(false)
                    setSearch('')
                  }}
                  className={cn(
                    "w-full text-left px-5 py-3 text-sm hover:bg-indigo-50/40 transition-all duration-300 flex items-center gap-2",
                    id === activeUserId 
                      ? "text-indigo-700 font-semibold bg-indigo-50/60" 
                      : "text-gray-700 hover:text-gray-900"
                  )}
                >
                  <UserCircle className="w-4 h-4 opacity-50" />
                  {id}
                </button>
              ))
            ) : (
              <div className="px-5 py-4 text-sm text-gray-400 text-center">未找到相关用户</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

const UserDashboard = () => {
  const { recommendations } = useStore()
  const [selectedRec, setSelectedRec] = useState<Recommendation | null>(null)
  const [currentSlide, setCurrentSlide] = useState(0)

  // For demo, we just show all for current "user" or allow selecting a user
  const [activeUserId, setActiveUserId] = useState(recommendations[0]?.employeeId || '')
  
  const userRecs = recommendations.filter(r => r.employeeId === activeUserId)
  const uniqueUsers = Array.from(new Set(recommendations.map(r => r.employeeId))).filter(Boolean).sort()

  const slides: SlideItem[] = selectedRec ? [
    { type: 'text' as const, title: selectedRec.cardContent.title, content: selectedRec.cardContent.content },
    ...selectedRec.cardContent.images.map(img => ({ type: 'image' as const, src: img }))
  ] : []

  return (
    <div className="p-10 min-h-screen">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600">
              我的合规学习
            </h1>
            <p className="text-gray-600 mt-3 text-lg">根据您的表现，为您推荐以下合规知识点</p>
          </div>
          
          <div className="flex items-center gap-4 glass p-3 px-4 rounded-2xl neumorph-card">
            <span className="text-sm text-gray-600">切换用户:</span>
            <SearchableUserSelect 
              users={uniqueUsers} 
              activeUserId={activeUserId} 
              onSelect={setActiveUserId} 
            />
          </div>
        </div>

        {selectedRec ? (
          <div className="space-y-8">
            <button 
              onClick={() => setSelectedRec(null)}
              className="flex items-center gap-3 text-indigo-700 hover:text-indigo-900 text-lg transition-all duration-300"
            >
              <ChevronLeft className="w-6 h-6" />
              返回列表
            </button>

            <div className="glass rounded-3xl shadow-xl overflow-hidden neumorph-card max-w-4xl mx-auto">
              <div className="aspect-[16/9] bg-gradient-to-br from-white/70 to-indigo-50/50 relative flex items-center justify-center">
                {slides[currentSlide].type === 'text' ? (
                  <div className="p-10 max-w-3xl w-full text-left">
                    <div className="flex justify-start mb-6">
                      <ShieldCheck className="w-12 h-12 text-indigo-500" />
                    </div>
                    <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-purple-700 mb-5">{slides[currentSlide].title}</h2>
                    <p className="text-xs text-gray-500 mb-4">
                      来源页码：{selectedRec.cardContent.sourcePage || selectedRec.cardContent.sourcePages?.join(', ') || '未标注'}
                    </p>
                    <p className="text-lg text-gray-700 leading-relaxed whitespace-pre-line">{slides[currentSlide].content}</p>
                  </div>
                ) : (
                  <img src={slides[currentSlide].src} alt="Knowledge" className="w-full h-full object-contain p-4" />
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
              
              <div className="p-6 bg-white/30 border-t border-white/30 flex items-center justify-between">
                <div className="flex gap-2.5">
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
                <div className="text-sm text-gray-600">
                  {currentSlide + 1} / {slides.length}
                </div>
              </div>
            </div>

            <div className="glass rounded-3xl p-6 neumorph-card max-w-4xl mx-auto">
              <h3 className="mb-4 text-sm font-bold text-gray-800">错误具体信息</h3>
              <RecommendationEvidence recommendation={selectedRec} />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {userRecs.map((rec) => (
              <div 
                key={rec.id}
                className="glass rounded-2xl overflow-hidden flex flex-col neumorph-card hover:scale-[1.01] transition-all duration-300"
              >
                <div className="p-5 space-y-4 flex-1">
                  <div className="flex justify-between items-start">
                    <span className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold",
                      rec.scenario === '合规考试' 
                        ? "bg-purple-100/70 text-purple-700" 
                        : "bg-indigo-100/70 text-indigo-700"
                    )}>
                      {rec.scenario === '合规考试' ? <FileText className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                      {rec.scenario}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Calendar className="w-3.5 h-3.5" />
                      {rec.pushedAt.split(' ')[0]}
                    </span>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 line-clamp-2 leading-snug">
                      {rec.cardContent.title}
                    </h3>
                    <p className="text-sm text-gray-600 mt-2 line-clamp-3">
                      {rec.errorDescription}
                    </p>
                  </div>

                  <div className="pt-4 flex items-center gap-2 text-xs text-gray-500 border-t border-white/20">
                    <BookOpen className="w-4 h-4" />
                    <span className="truncate">{rec.trainingTheme}</span>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button 
                    onClick={() => {
                      setSelectedRec(rec)
                      setCurrentSlide(0)
                    }}
                    className="w-full py-3 modern-btn flex items-center justify-center gap-2 font-medium text-sm rounded-xl"
                  >
                    开始学习
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            
            {userRecs.length === 0 && (
              <div className="col-span-full py-20 text-center glass rounded-3xl border-2 border-dashed border-white/40 neumorph-card">
                <div className="text-3xl mb-4">🎉</div>
                <p className="text-gray-600 text-lg">暂无待学习的合规卡片，保持得很棒！</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default UserDashboard
