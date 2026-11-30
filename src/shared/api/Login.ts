import api from './axiosInstance'
import { setTokens } from './tokenStore'

export default async function login(username: string, password: string) {
    try {
        const response = await api.post(`/login/`, { username, password })
        const { access, refresh } = response.data;
        
        setTokens(access || null, refresh || null)
        
        console.log(response.data)
        return response.data

    } catch (error) {
        console.error(error)
        throw error
    }
}

