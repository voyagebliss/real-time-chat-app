import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../services/api'

const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null })
        try {
          const { data } = await api.post('/auth/login', { email, password })
          set({ 
            user: data.user, 
            token: data.token, 
            isAuthenticated: true,
            isLoading: false 
          })
          localStorage.setItem('token', data.token)
          return { success: true }
        } catch (error) {
          set({ 
            error: error.response?.data?.error || 'Login failed',
            isLoading: false 
          })
          return { 
            success: false, 
            error: error.response?.data?.error || 'Login failed' 
          }
        }
      },

      register: async (username, email, password) => {
        set({ isLoading: true, error: null })
        try {
          const { data } = await api.post('/auth/register', { 
            username, 
            email, 
            password 
          })
          set({ 
            user: data.user, 
            token: data.token, 
            isAuthenticated: true,
            isLoading: false 
          })
          localStorage.setItem('token', data.token)
          return { success: true }
        } catch (error) {
          set({ 
            error: error.response?.data?.error || 'Registration failed',
            isLoading: false 
          })
          return { 
            success: false, 
            error: error.response?.data?.error || 'Registration failed' 
          }
        }
      },

      logout: () => {
        localStorage.removeItem('token')
        set({ 
          user: null, 
          token: null, 
          isAuthenticated: false,
          error: null 
        })
      },

      loadUser: async () => {
        const token = localStorage.getItem('token')
        if (!token) {
          set({ isAuthenticated: false, isLoading: false })
          return
        }

        set({ isLoading: true })
        try {
          const { data } = await api.get('/auth/me')
          set({ 
            user: data.user, 
            token, 
            isAuthenticated: true,
            isLoading: false 
          })
        } catch (error) {
          localStorage.removeItem('token')
          set({ 
            user: null, 
            token: null, 
            isAuthenticated: false,
            isLoading: false 
          })
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token,
        isAuthenticated: state.isAuthenticated 
      })
    }
  )
)

export default useAuthStore