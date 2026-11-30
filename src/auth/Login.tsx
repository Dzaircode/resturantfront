import React, { useCallback, useMemo, useState,useContext  } from 'react'
import { useNavigate } from 'react-router-dom'
import login from '../shared/api/Login'
import { AuthContext } from '../shared/context/Authservice'
import { ShoppingCart, User, Lock } from 'lucide-react'
interface LoginFormState {
  username: string
  password: string
}

export default function Login(): JSX.Element {

  const navigate = useNavigate()
  const [form, setForm] = useState<LoginFormState>({ username: '', password: '' })
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const isDisabled = useMemo(() => !form.username || !form.password, [form.username, form.password])
  const auth = useContext(AuthContext)
  const { isAuthenticated, role, loading,setIsAuthenticated } = auth

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }, [])

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const data = await login(form.username, form.password)
      setIsAuthenticated(true)
      navigate('/')
    } catch (err: any) {
      const message = err?.response?.data?.detail || err?.message || 'Login failed. Please check your credentials.'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }, [form.username, form.password, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8" style={{ background: '#EAF3FD' }}>
      <div className="w-full max-w-5xl flex flex-col md:flex-row items-center gap-8 md:gap-12">
        {/* Left: photo */}
        <div className="hidden md:block w-full md:w-[55%] h-[600px] rounded-3xl overflow-hidden shadow-lg">
          <img
            src="/images/login.jpg"
            alt=""
            className="w-full h-full object-cover"
          />
        </div>

        {/* Right: sign-in card */}
        <div className="w-full md:w-[42%] max-w-md bg-white rounded-2xl shadow-sm px-7 py-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-2">
              <ShoppingCart size={34} strokeWidth={2.2} style={{ color: '#1E7FD8' }} />
              <span className="text-2xl font-bold tracking-tight" style={{ color: '#1E7FD8' }}>Dzaircode</span>
            </div>
            <p className="mt-2 text-base font-medium" style={{ color: '#1F2A44' }}>Point Of Sale</p>
            <h1 className="mt-3 text-2xl font-semibold" style={{ color: '#0F2E4A' }}>Sign-In</h1>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {error && (
              <div className="px-3 py-2 rounded-lg text-sm" style={{ background: '#FEF2F2', color: '#991B1B' }}>{error}</div>
            )}

            <div className="relative">
              <label htmlFor="username" className="sr-only">Username</label>
              <input
                id="username"
                name="username"
                type="text"
                value={form.username}
                onChange={handleChange}
                className="w-full h-12 pl-4 pr-11 rounded-xl border bg-white text-[15px] shadow-sm outline-none transition focus:border-[#4DB3E6] focus:ring-2 focus:ring-[#4DB3E6]/30"
                style={{ borderColor: '#DDE6F0', color: '#1F2A44' }}
                placeholder="Username"
                autoComplete="username"
                required
              />
              <User size={18} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#1F2A44' }} />
            </div>

            <div className="relative">
              <label htmlFor="password" className="sr-only">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                className="w-full h-12 pl-4 pr-11 rounded-xl border bg-white text-[15px] shadow-sm outline-none transition focus:border-[#4DB3E6] focus:ring-2 focus:ring-[#4DB3E6]/30"
                style={{ borderColor: '#DDE6F0', color: '#1F2A44' }}
                placeholder="Password"
                autoComplete="current-password"
                required
              />
              <Lock size={18} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: '#1F2A44' }} />
            </div>

            <button
              type="submit"
              disabled={isDisabled || isSubmitting}
              className="w-full h-12 rounded-xl text-base font-medium text-white transition hover:brightness-95 disabled:cursor-not-allowed"
              style={{ background: '#4DB3E6', opacity: isDisabled || isSubmitting ? 0.75 : 1 }}
            >
              {isSubmitting ? 'Signing in…' : 'Login'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
