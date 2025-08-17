"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { useApi } from "../hooks/useApi"
import { useWebSocket } from "../hooks/useWebSocket"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { Play, Square, Search, Forward, X, Send } from "lucide-react"

interface ProxyLog {
  id: number
  timestamp: string
  method: string
  url: string
  host: string
  status_code?: number
  mime_type?: string
  size?: number
  request_headers?: string
  request_body?: string
  response_headers?: string
  response_body?: string
}

export function ProxyTab({ onSendToRepeater, onSendToIntruder }: { onSendToRepeater: (log: ProxyLog) => void, onSendToIntruder: (log: ProxyLog) => void }) {
  const [activeSubTab, setActiveSubTab] = useState("Intercept")
  const [proxyLogs, setProxyLogs] = useState<ProxyLog[]>([])
  const [interceptEnabled, setInterceptEnabled] = useState(false)
  const [capturingEnabled, setCapturingEnabled] = useState(true)
  const [currentRequest, setCurrentRequest] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedLog, setSelectedLog] = useState<ProxyLog | null>(null)

  const { apiCall, loading } = useApi()
  const { socket, connected } = useWebSocket("http://localhost:8080")

  useEffect(() => {
    if (!socket) return

    socket.on("proxy_log", (log: ProxyLog) => {
      setProxyLogs((prev) => [log, ...prev.slice(0, 99)])
    })

    socket.on("intercept_status", (status: { enabled: boolean }) => {
      setInterceptEnabled(status.enabled)
    })

    socket.on("request_intercepted", (request: any) => {
      setCurrentRequest(request)
    })

    socket.on("proxy_log_updated", (log: ProxyLog) => {
      setProxyLogs((prev) => prev.map((p) => (p.id === log.id ? log : p)))
      if (selectedLog?.id === log.id) {
        setSelectedLog(log)
      }
    })

    return () => {
      socket.off("proxy_log")
      socket.off("intercept_status")
      socket.off("request_intercepted")
      socket.off("proxy_log_updated")
    }
  }, [socket])

  useEffect(() => {
    loadProxyLogs()
  }, [])

  const loadProxyLogs = async () => {
    try {
      const logs = await apiCall("/proxy/logs")
      setProxyLogs(logs)
    } catch (err) {
      console.error("Failed to load proxy logs:", err)
    }
  }

  const toggleIntercept = async () => {
    try {
      await apiCall("/proxy/intercept", {
        method: "POST",
        body: JSON.stringify({ enabled: !interceptEnabled }),
      })
    } catch (err) {
      console.error("Failed to toggle intercept:", err)
    }
  }

  const toggleCapturing = async () => {
    try {
      await apiCall("/proxy/capture", {
        method: "POST",
        body: JSON.stringify({ enabled: !capturingEnabled }),
      })
      setCapturingEnabled(!capturingEnabled)
    } catch (err) {
      console.error("Failed to toggle capturing:", err)
    }
  }

  const forwardRequest = async () => {
    try {
      await apiCall("/proxy/intercept/forward", { method: "POST" })
      setCurrentRequest(null)
    } catch (err) {
      console.error("Failed to forward request:", err)
    }
  }

  const dropRequest = async () => {
    try {
      await apiCall("/proxy/intercept/drop", { method: "POST" })
      setCurrentRequest(null)
    } catch (err) {
      console.error("Failed to drop request:", err)
    }
  }

  const clearLogs = async () => {
    try {
      await apiCall("/logger/clear", { method: "DELETE" })
      setProxyLogs([])
    } catch (err) {
      console.error("Failed to clear logs:", err)
    }
  }

  const filteredLogs = proxyLogs.filter(
    (log) =>
      log.host.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.url.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.method.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const renderInterceptTab = () => (
    <div className="flex h-full">
      <div className="w-1/2 border-r border-gray-700 p-4">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-md font-semibold">Intercept Controls</h4>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-400">Intercept</span>
              <Switch
                checked={interceptEnabled}
                onCheckedChange={toggleIntercept}
                className="data-[state=checked]:bg-orange-600"
              />
            </div>
            <Badge variant={interceptEnabled ? "destructive" : "secondary"}>{interceptEnabled ? "ON" : "OFF"}</Badge>
          </div>
        </div>

        {currentRequest ? (
          <ContextMenu>
            <ContextMenuTrigger>
              <div className="space-y-4">
                <div className="bg-gray-800 rounded border border-gray-700 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h5 className="font-medium">Intercepted Request</h5>
                    <div className="flex space-x-2">
                      <Button onClick={forwardRequest} size="sm" className="bg-green-600 hover:bg-green-700">
                        <Forward className="w-4 h-4 mr-1" />
                        Forward
                      </Button>
                      <Button onClick={dropRequest} size="sm" variant="destructive">
                        <X className="w-4 h-4 mr-1" />
                        Drop
                      </Button>
                    </div>
                  </div>

                  <Textarea
                    value={JSON.stringify(currentRequest, null, 2)}
                    className="bg-gray-700 border-gray-600 font-mono text-xs"
                    rows={12}
                    readOnly
                  />
                </div>
              </div>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem
                onClick={() =>
                  onSendToRepeater({
                    ...currentRequest,
                    host: currentRequest.headers.host,
                  })
                }
              >
                <Send className="w-4 h-4 mr-2" />
                Send to Repeater
              </ContextMenuItem>
              <ContextMenuItem
                onClick={() =>
                  onSendToIntruder({
                    ...currentRequest,
                    host: currentRequest.headers.host,
                  })
                }
              >
                <Send className="w-4 h-4 mr-2" />
                Send to Intruder
              </ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        ) : (
          <div className="flex items-center justify-center h-64 bg-gray-800 rounded border border-gray-700">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                {interceptEnabled ? (
                  <Play className="w-8 h-8 text-orange-400" />
                ) : (
                  <Square className="w-8 h-8 text-gray-500" />
                )}
              </div>
              <h3 className="text-lg font-medium text-gray-300 mb-2">
                {interceptEnabled ? "Waiting for requests..." : "Intercept is off"}
              </h3>
              <p className="text-sm text-gray-500">
                {interceptEnabled
                  ? "HTTP requests will be intercepted and displayed here"
                  : "Enable intercept to capture and modify requests"}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="w-1/2 p-4">
        <h4 className="text-md font-semibold mb-4">Proxy Settings</h4>
        <div className="space-y-4">
          <div className="bg-gray-800 rounded border border-gray-700 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-400">HTTP Proxy</span>
              <Badge variant="default" className="bg-green-700">
                Running
              </Badge>
            </div>
            <div className="text-sm text-gray-300">
              <div>Host: 127.0.0.1</div>
              <div>Port: 8080</div>
            </div>
          </div>

          <div className="bg-gray-800 rounded border border-gray-700 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-400">Request Capturing</span>
              <Switch
                checked={capturingEnabled}
                onCheckedChange={toggleCapturing}
                className="data-[state=checked]:bg-blue-600"
              />
            </div>
            <p className="text-xs text-gray-500">Capture all HTTP traffic passing through the proxy</p>
          </div>
          <div className="bg-gray-800 rounded border border-gray-700 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">CA Certificate</span>
              <Button
                asChild
                size="sm"
                variant="outline"
                className="border-gray-600 text-gray-300 bg-transparent"
              >
                <a href="/api/proxy/ca.crt" download="TelosCA.crt">
                  Download
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderHistoryTab = () => (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4">
          <h4 className="text-md font-semibold">HTTP History</h4>
          <Badge variant="secondary" className={`${connected ? "bg-green-700" : "bg-red-700"} text-white`}>
            {connected ? "Connected" : "Disconnected"}
          </Badge>
        </div>
        <div className="flex space-x-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Filter requests..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64 bg-gray-800 border-gray-600"
            />
          </div>
          <Button
            onClick={clearLogs}
            size="sm"
            variant="outline"
            className="border-gray-600 text-gray-300 bg-transparent"
          >
            Clear
          </Button>
          <Button
            onClick={loadProxyLogs}
            size="sm"
            variant="outline"
            className="border-gray-600 text-gray-300 bg-transparent"
          >
            Refresh
          </Button>
        </div>
      </div>

      <div className="bg-gray-800 rounded border border-gray-700">
        <div className="grid grid-cols-6 gap-4 p-3 border-b border-gray-700 text-xs font-medium text-gray-400 uppercase">
          <div>Host</div>
          <div>Method</div>
          <div>URL</div>
          <div>Status</div>
          <div>MIME Type</div>
          <div>Size</div>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((log) => (
              <ContextMenu key={log.id}>
                <ContextMenuTrigger>
                  <div
                    onClick={() => setSelectedLog(log)}
                    className={`grid grid-cols-6 gap-4 p-3 border-b border-gray-700 text-sm hover:bg-gray-700 cursor-pointer ${
                      selectedLog?.id === log.id ? "bg-gray-700" : ""
                    }`}
                  >
                    <div className="text-gray-300 truncate">{log.host}</div>
                    <div className="text-blue-400">{log.method}</div>
                    <div className="text-gray-300 truncate">{log.url}</div>
                    <div className={`${log.status_code && log.status_code < 400 ? "text-green-400" : "text-red-400"}`}>
                      {log.status_code || "-"}
                    </div>
                    <div className="text-gray-400 truncate">{log.mime_type || "-"}</div>
                    <div className="text-gray-400">{log.size ? `${log.size}B` : "-"}</div>
                  </div>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem onClick={() => onSendToRepeater(log)}>
                    <Send className="w-4 h-4 mr-2" />
                    Send to Repeater
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => onSendToIntruder(log)}>
                    <Send className="w-4 h-4 mr-2" />
                    Send to Intruder
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            ))
          ) : (
            <div className="p-8 text-center">
              <h3 className="text-lg font-medium text-gray-300 mb-2">No requests captured</h3>
              <p className="text-sm text-gray-500">HTTP requests will appear here when proxy is active</p>
            </div>
          )}
        </div>
      </div>

      {selectedLog && (
        <div className="mt-6 bg-gray-800 rounded border border-gray-700 p-4">
          <h5 className="font-medium mb-3">Request Details</h5>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Request Headers</label>
              <pre className="bg-gray-700 p-3 rounded text-xs overflow-auto max-h-32">
                {selectedLog.request_headers
                  ? JSON.stringify(JSON.parse(selectedLog.request_headers), null, 2)
                  : "No headers"}
              </pre>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Response Headers</label>
              <pre className="bg-gray-700 p-3 rounded text-xs overflow-auto max-h-32">
                {selectedLog.response_headers
                  ? JSON.stringify(JSON.parse(selectedLog.response_headers), null, 2)
                  : "No response"}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="flex flex-col h-full">
      <div className="bg-gray-800 border-b border-gray-700 px-4">
        <div className="flex space-x-6">
          {["Intercept", "HTTP History", "WebSocket History"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveSubTab(tab)}
              className={`px-2 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeSubTab === tab
                  ? "border-orange-500 text-orange-400"
                  : "border-transparent text-gray-400 hover:text-gray-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1">
        {activeSubTab === "Intercept" && renderInterceptTab()}
        {activeSubTab === "HTTP History" && renderHistoryTab()}
        {activeSubTab === "WebSocket History" && (
          <div className="p-8 text-center">
            <h3 className="text-lg font-medium text-gray-300 mb-2">WebSocket History</h3>
            <p className="text-sm text-gray-500">WebSocket traffic will be displayed here</p>
          </div>
        )}
      </div>
    </div>
  )
}
