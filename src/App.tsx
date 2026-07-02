import { useStore } from './store/useStore'
import AdminDashboard from './components/AdminDashboard'
import UserDashboard from './components/UserDashboard'
import { User, LayoutDashboard } from 'lucide-react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

function App() {
  const { currentView, setCurrentView } = useStore()

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navigation Tab */}
      <nav className="glass sticky top-0 z-40 border-b border-white/30">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold" style={{ color: '#00338D' }}>
              KPMG
            </span>
          </div>

          <div className="flex gap-2 bg-white/30 p-1.5 rounded-2xl">
            <button 
              onClick={() => setCurrentView('admin')}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium transition-all duration-300",
                currentView === 'admin' 
                  ? "bg-white text-indigo-700 shadow-sm" 
                  : "text-gray-600 hover:text-gray-800 hover:bg-white/30"
              )}
            >
              <LayoutDashboard className="w-4.5 h-4.5" />
              管理端
            </button>
            <button 
              onClick={() => setCurrentView('user')}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium transition-all duration-300",
                currentView === 'user' 
                  ? "bg-white text-emerald-700 shadow-sm" 
                  : "text-gray-600 hover:text-gray-800 hover:bg-white/30"
              )}
            >
              <User className="w-4.5 h-4.5" />
              用户端
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1">
        {currentView === 'admin' ? <AdminDashboard /> : <UserDashboard />}
      </main>
    </div>
  )
}

export default App
