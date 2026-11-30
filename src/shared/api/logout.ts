import api from './axiosInstance'
import { clearTokens, getRefreshToken } from './tokenStore'

export default async function logout() {
  try {
    const response = await api.post(`/logout/`, {
      refresh_token: getRefreshToken(),
    })
    
    clearTokens()
    
    console.log(response.data)
    return response.data
  } catch (error) {
    console.error('Logout failed:', error)
    
    // Fallback: Clear LocalStorage even if network fails
    clearTokens()
    throw error
  }
}
