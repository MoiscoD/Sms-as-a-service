import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
})

api.interceptors.request.use((config) => {
  const isAdminRequest = config.url?.startsWith('/admin/')
  const token = isAdminRequest
    ? localStorage.getItem('sms_admin_token')
    : sessionStorage.getItem('sms_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api
