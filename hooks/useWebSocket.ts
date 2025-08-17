"use client"

import { useEffect, useState } from "react"
import { io, type Socket } from "socket.io-client"

export function useWebSocket(url: string) {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (socket) return;
    const socketInstance = io(url, {
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketInstance.on("connect", () => {
      setConnected(true)
      console.log("Connected to WebSocket server")
    })

    socketInstance.on("disconnect", () => {
      setConnected(false)
      console.log("Disconnected from WebSocket server")
    })

    setSocket(socketInstance)

    return () => {
      socketInstance.close()
    }
  }, [url])

  return { socket, connected }
}
