import { io } from 'socket.io-client'

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api')
  .replace(/\/api\/?$/, '')
  .replace(/\/$/, '')

let socketInstance = null

export function connectNotificationSocket(token) {
  if (!token) return null

  if (socketInstance) {
    const existingToken = socketInstance.auth?.token
    if (existingToken === token && socketInstance.connected) return socketInstance
    socketInstance.disconnect()
    socketInstance = null
  }

  socketInstance = io(API_ORIGIN, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    timeout: 10000,
  })

  socketInstance.on('connect_error', (error) => {
    console.error('[notifications] Socket connection error:', error.message)
  })

  return socketInstance
}

export function disconnectNotificationSocket() {
  if (socketInstance) {
    socketInstance.removeAllListeners()
    socketInstance.disconnect()
    socketInstance = null
  }
}
