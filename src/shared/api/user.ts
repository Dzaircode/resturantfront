import api from './axiosInstance';

interface UserResponse {
  username: string;
  [key: string]: any;
}

export default async function fetchuser(): Promise<UserResponse> {
    try {
      const response = await api.get<UserResponse>(`/user/`)
      return response.data
    } catch (error) {
        throw error
    }
}


