"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useWebSocket } from "../hooks/useWebSocket"
import { useApi } from "../hooks/useApi"
import {
  Search,
  Filter,
  Settings,
  Minimize2,
  Maximize2,
  X,
  FileText,
  Activity,
  Target,
  Zap,
  RotateCcw,
  Users,
  Hash,
  Shuffle,
  Code,
  GitCompare,
  FileSearch,
  Folder,
  BookOpen,
  Plus,
  Eye,
  Info,
  Play,
} from "lucide-react"

import { NavigationMenu } from "../components/navigation-menu"
import { TargetTab } from "../components/target-tab"
import { IntruderTab } from "../components/intruder-tab"
import { CollaboratorTab } from "../components/collaborator-tab"
import { SequencerTab } from "../components/sequencer-tab"
import { OrganizerTab } from "../components/organizer-tab"
import { ExtensionsTab } from "../components/extensions-tab"
import { ProxyTab } from "../components/proxy-tab"
import { BAppStoreTab } from "../components/bapp-store-tab"
import { DashboardTab } from "../components/dashboard-tab"
import DecoderTab from "../components/decoder-tab"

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
}

interface ScanResult {
  id: string
  url: string
  status: string
  results: Array<{
    type: string
    severity: string
    description: string
    location: string
    confidence: string
  }>
}

export default function TelosInterface() {
  const [activeMainTab, setActiveMainTab] = useState("Dashboard")
  const [activeSubTab, setActiveSubTab] = useState("Summary")
  const [capturingEnabled, setCapturingEnabled] = useState(true)
  const [footerTab, setFooterTab] = useState("Event log")

  // Backend integration state
  const [proxyLogs, setProxyLogs] = useState<ProxyLog[]>([])
  const [scanResults, setScanResults] = useState<ScanResult[]>([])
  const [activeTasks, setActiveTasks] = useState<any[]>([])
  const [selectedIssue, setSelectedIssue] = useState<any>(null)
  const [scanUrl, setScanUrl] = useState("")
  const [showScanDialog, setShowScanDialog] = useState(false)
  const [showTaskDialog, setShowTaskDialog] = useState(false)

  // Repeater state
  const [repeaterRequest, setRepeaterRequest] = useState({
    method: "GET",
    url: "",
    headers: "{}",
    body: "",
  })
  const [repeaterResponse, setRepeaterResponse] = useState<any>(null)

  // Comparer state
  const [comparerPayload1, setComparerPayload1] = useState("")
  const [comparerPayload2, setComparerPayload2] = useState("")
  const [comparerResult, setComparerResult] = useState<any>(null)

  const { socket, connected } = useWebSocket("http://localhost:8080")
  const { apiCall, loading, error } = useApi()

  // WebSocket event listeners
  useEffect(() => {
    if (!socket) return

    socket.on("proxy_log", (log: ProxyLog) => {
      setProxyLogs((prev) => [log, ...prev.slice(0, 99)])
    })

    socket.on("capture_status", (status: { enabled: boolean }) => {
      setCapturingEnabled(status.enabled)
    })

    socket.on("scan_completed", (result: any) => {
      setScanResults((prev) =>
        prev.map((scan) =>
          scan.id === result.scanId ? { ...scan, status: "completed", results: result.results } : scan,
        ),
      );
      setActiveTasks((prev) =>
        prev.map((task) =>
          task.id === result.scanId ? { ...task, status: "completed" } : task
        )
      );
    })

    socket.on("task_started", (task: any) => {
      setActiveTasks((prev) => [...prev, task])
    })

    socket.on("scan_progress", (data: { scanId: string; progress: number }) => {
      setActiveTasks((prev) =>
        prev.map((task) =>
          task.id === data.scanId ? { ...task, progress: data.progress } : task
        )
      );
    });

    return () => {
      socket.off("proxy_log")
      socket.off("capture_status")
      socket.off("scan_completed")
      socket.off("task_started")
      socket.off("scan_progress")
    }
  }, [socket])

  // Load initial data
  useEffect(() => {
    if (connected) {
      loadProxyLogs()
      loadScanResults()
      loadActiveTasks()
    }
  }, [connected])

  const loadProxyLogs = async () => {
    try {
      const logs = await apiCall("/proxy/logs")
      setProxyLogs(logs)
    } catch (err) {
      console.error("Failed to load proxy logs:", err)
    }
  }

  const loadScanResults = async () => {
    try {
      const results = await apiCall("/scan-results")
      setScanResults(results)
    } catch (err) {
      console.error("Failed to load scan results:", err)
    }
  }

  const loadActiveTasks = async () => {
    try {
      const tasks = await apiCall("/live-tasks")
      setActiveTasks(tasks)
    } catch (err) {
      console.error("Failed to load active tasks:", err)
    }
  }

  const toggleCapturing = async () => {
    try {
      const result = await apiCall("/proxy/capture", {
        method: "POST",
        body: JSON.stringify({ enabled: !capturingEnabled }),
      });
  
      if (result.success) {
        setCapturingEnabled(result.capturing);
      }
    } catch (err) {
      console.error("Failed to toggle capturing:", err);
    }
  };

  const startScan = async (config: any) => {
    try {
      const result = await apiCall("/scan", {
        method: "POST",
        body: JSON.stringify({ url: config.details.urls }),
      });
  
      if (result.scanId) {
        const newScan = {
          id: result.scanId,
          url: config.details.urls,
          status: "running",
          results: [],
        };
        const newTask = {
          id: result.scanId,
          name: `Scan of ${config.details.urls}`,
          status: "running",
          itemsAdded: 100, // Mock data
          responsesProcessed: 0,
          responsesQueued: 100, // Mock data
          progress: 0,
        };
  
        setScanResults((prev) => [...prev, newScan]);
        setActiveTasks((prev) => [...prev, newTask]);
      }
    } catch (err) {
      console.error("Failed to start scan:", err);
    }
  };
  
  const handleStartScan = async (config: any) => {
    await startScan(config);
  };
  

  const startLiveTask = async () => {
    try {
      const result = await apiCall("/live-task", {
        method: "POST",
        body: JSON.stringify({
          name: "Live passive crawl from Proxy (all traffic)",
          config: { scope: "all", passive: true },
        }),
      });
  
      if (result.taskId) {
        const newTask = {
          id: result.taskId,
          name: "Live passive crawl from Proxy (all traffic)",
          status: "running",
          itemsAdded: 0,
          responsesProcessed: 0,
          responsesQueued: 0,
          progress: 0,
        };
        setActiveTasks((prev) => [...prev, newTask]);
      }
  
      setShowTaskDialog(false);
    } catch (err) {
      console.error("Failed to start live task:", err);
    }
  };

  const sendRepeaterRequest = async () => {
    try {
      const response = await apiCall("/repeater", {
        method: "POST",
        body: JSON.stringify(repeaterRequest),
      })
      setRepeaterResponse(response)
    } catch (err) {
      console.error("Failed to send repeater request:", err)
    }
  }

  const comparePayloads = async () => {
    try {
      const result = await apiCall("/compare", {
        method: "POST",
        body: JSON.stringify({ payload1: comparerPayload1, payload2: comparerPayload2 }),
      })
      setComparerResult(result)
    } catch (err) {
      console.error("Failed to compare payloads:", err)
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

  const mainTabs = [
    { name: "Dashboard", icon: Activity },
    { name: "Target", icon: Target },
    { name: "Proxy", icon: Zap },
    { name: "Intruder", icon: Zap },
    { name: "Repeater", icon: RotateCcw },
    { name: "Collaborator", icon: Users },
    { name: "Sequencer", icon: Hash },
    { name: "Decoder", icon: Code },
    { name: "Comparer", icon: GitCompare },
    { name: "Logger", icon: FileSearch },
    { name: "Organizer", icon: Folder },
    { name: "Extensions", icon: Shuffle },
    { name: "BApp Store", icon: Code },
    { name: "Learn", icon: BookOpen },
  ]

  const headerTabs = ["Telos", "Project", "Intruder", "Repeater", "View", "Help"]

  const handleSendToRepeater = (log: ProxyLog) => {
    setRepeaterRequest({
      method: log.method,
      url: `http://${log.host}${log.url}`,
      headers: log.request_headers || "{}",
      body: log.request_body || "",
    });
    setActiveMainTab("Repeater");
  };

  const handleSendToIntruder = (log: ProxyLog) => {
    // TODO: Implement this
    setActiveMainTab("Intruder");
  };

  const renderMainContent = () => {
    switch (activeMainTab) {
      case "Dashboard":
        return (
          <DashboardTab
            activeTasks={activeTasks}
            scanResults={scanResults}
            proxyLogs={proxyLogs}
            selectedIssue={selectedIssue}
            onSelectIssue={setSelectedIssue}
            onStartScan={startScan}
            onStartLiveTask={startLiveTask}
            onToggleCapturing={toggleCapturing}
            capturingEnabled={capturingEnabled}
          />
        )
      case "Target":
        return <TargetTab />
      case "Proxy":
        return <ProxyTab onSendToRepeater={handleSendToRepeater} onSendToIntruder={handleSendToIntruder} />
      case "Intruder":
        return <IntruderTab />
      case "Collaborator":
        return <CollaboratorTab />
      case "Sequencer":
        return <SequencerTab />
      case "Organizer":
        return <OrganizerTab />
      case "Extensions":
        return <ExtensionsTab />
      case "BApp Store":
        return <BAppStoreTab />
      case "Repeater":
        return (
          <div className="flex-1 p-4 bg-gray-900">
            <div className="grid grid-cols-2 gap-4 h-full">
              <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                <h3 className="text-lg font-semibold mb-4">Request</h3>
                <div className="space-y-4">
                  <div className="flex space-x-2">
                    <Select
                      value={repeaterRequest.method}
                      onValueChange={(value) => setRepeaterRequest((prev) => ({ ...prev, method: value }))}
                    >
                      <SelectTrigger className="w-24 bg-gray-700 border-gray-600">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="GET">GET</SelectItem>
                        <SelectItem value="POST">POST</SelectItem>
                        <SelectItem value="PUT">PUT</SelectItem>
                        <SelectItem value="DELETE">DELETE</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      placeholder="https://example.com/api"
                      value={repeaterRequest.url}
                      onChange={(e) => setRepeaterRequest((prev) => ({ ...prev, url: e.target.value }))}
                      className="flex-1 bg-gray-700 border-gray-600"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Headers (JSON)</label>
                    <Textarea
                      placeholder='{"Content-Type": "application/json"}'
                      value={repeaterRequest.headers}
                      onChange={(e) => setRepeaterRequest((prev) => ({ ...prev, headers: e.target.value }))}
                      className="bg-gray-700 border-gray-600 font-mono text-sm"
                      rows={4}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 mb-2 block">Body</label>
                    <Textarea
                      placeholder="Request body..."
                      value={repeaterRequest.body}
                      onChange={(e) => setRepeaterRequest((prev) => ({ ...prev, body: e.target.value }))}
                      className="bg-gray-700 border-gray-600 font-mono text-sm"
                      rows={6}
                    />
                  </div>
                  <Button
                    onClick={sendRepeaterRequest}
                    disabled={loading}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Send Request
                  </Button>
                </div>
              </div>

              <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
                <h3 className="text-lg font-semibold mb-4">Response</h3>
                {repeaterResponse ? (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-4">
                      <Badge variant={repeaterResponse.status < 400 ? "default" : "destructive"}>
                        {repeaterResponse.status} {repeaterResponse.statusText}
                      </Badge>
                      <span className="text-sm text-gray-400">{repeaterResponse.timestamp}</span>
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Headers</label>
                      <pre className="bg-gray-700 p-3 rounded text-xs overflow-auto max-h-32">
                        {JSON.stringify(repeaterResponse.headers, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <label className="text-sm text-gray-400 mb-2 block">Body</label>
                      <pre className="bg-gray-700 p-3 rounded text-xs overflow-auto max-h-64">
                        {repeaterResponse.body}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-8">Send a request to see the response</div>
                )}
              </div>
            </div>
          </div>
        )

      case "Decoder":
        return <DecoderTab />

      case "Comparer":
        return (
          <div className="flex-1 p-4 bg-gray-900">
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold">Comparer</h3>
                <Button onClick={comparePayloads} disabled={loading} className="bg-orange-600 hover:bg-orange-700">
                  Compare
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Payload 1</label>
                  <Textarea
                    placeholder="Enter first payload..."
                    value={comparerPayload1}
                    onChange={(e) => setComparerPayload1(e.target.value)}
                    className="bg-gray-700 border-gray-600 font-mono"
                    rows={10}
                  />
                </div>

                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Payload 2</label>
                  <Textarea
                    placeholder="Enter second payload..."
                    value={comparerPayload2}
                    onChange={(e) => setComparerPayload2(e.target.value)}
                    className="bg-gray-700 border-gray-600 font-mono"
                    rows={10}
                  />
                </div>
              </div>

              {comparerResult && (
                <div className="bg-gray-700 rounded p-4">
                  <h4 className="text-md font-semibold mb-4">Differences ({comparerResult.summary.changes} changes)</h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {comparerResult.diff.map((change: any, index: number) => (
                      <div
                        key={index}
                        className={`p-2 rounded text-sm ${
                          change.type === "added"
                            ? "bg-green-900"
                            : change.type === "removed"
                              ? "bg-red-900"
                              : "bg-yellow-900"
                        }`}
                      >
                        <span className="text-gray-400">Line {change.lineNumber}: </span>
                        <span className="font-mono">
                          {change.type === "modified" ? (
                            <>
                              <span className="line-through text-red-400">{change.original}</span>
                              {" → "}
                              <span className="text-green-400">{change.modified}</span>
                            </>
                          ) : change.type === "added" ? (
                            <span className="text-green-400">+ {change.modified}</span>
                          ) : (
                            <span className="text-red-400">- {change.original}</span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )

      case "Logger":
        return (
          <div className="flex-1 p-4 bg-gray-900">
            <div className="bg-gray-800 rounded-lg border border-gray-700 h-full">
              <div className="p-4 border-b border-gray-700">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Request Logger</h3>
                  <Button
                    onClick={clearLogs}
                    size="sm"
                    variant="outline"
                    className="border-gray-600 text-gray-300 bg-transparent"
                  >
                    Clear All
                  </Button>
                </div>
              </div>
              <div className="p-4">
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {proxyLogs.map((log) => (
                    <div key={log.id} className="bg-gray-700 p-3 rounded border border-gray-600">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className="border-blue-500 text-blue-400">
                            {log.method}
                          </Badge>
                          <span className="text-sm text-gray-300">{log.url}</span>
                        </div>
                        <span className="text-xs text-gray-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <div className="text-xs text-gray-400">
                        Host: {log.host} | Status: {log.status_code || "Pending"} | Size: {log.size || 0}B
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )

      default:
        return (
          <div className="flex-1 p-4 bg-gray-900">
            <div className="bg-gray-800 rounded-lg border border-gray-700 h-full">
              <div className="p-4 border-b border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-gray-400" />
                    <span className="text-sm font-medium">Items added to site map</span>
                  </div>
                  <Button variant="link" className="text-orange-400 hover:text-orange-300 p-0 h-auto">
                    View site map
                  </Button>
                </div>
              </div>

              <div className="p-4">
                <div className="bg-gray-850 rounded border border-gray-700">
                  <div className="grid grid-cols-5 gap-4 p-3 border-b border-gray-700 text-xs font-medium text-gray-400 uppercase tracking-wide">
                    <div>Host</div>
                    <div>Method</div>
                    <div>URL</div>
                    <div>Status code</div>
                    <div>MIME type</div>
                  </div>

                  <div className="p-8 text-center">
                    <div className="flex justify-center mb-4">
                      <div className="relative">
                        <FileText className="w-12 h-12 text-gray-600" />
                        <FileText className="w-12 h-12 text-gray-600 absolute -top-2 -left-2 opacity-50" />
                        <FileText className="w-12 h-12 text-gray-600 absolute -top-4 -left-4 opacity-25" />
                      </div>
                    </div>
                    <h3 className="text-lg font-medium text-gray-300 mb-2">No items to show</h3>
                    <p className="text-sm text-gray-500">Items found in the crawl will display here.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="h-screen bg-gray-900 text-gray-100 flex flex-col font-mono">
      {/* Header Bar */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 flex items-center justify-between">
        <NavigationMenu onMenuAction={(action) => console.log("Menu action:", action)} />

        <div className="text-sm text-gray-300 flex-1 text-center">
          Dusty Interface
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
            <Minimize2 className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
            <Maximize2 className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 overflow-x-auto">
        <div className="flex space-x-1">
          {mainTabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.name}
                onClick={() => setActiveMainTab(tab.name)}
                className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors flex items-center space-x-2 ${
                  activeMainTab === tab.name
                    ? "border-orange-500 text-orange-400 bg-gray-700"
                    : "border-transparent text-gray-400 hover:text-gray-200 hover:bg-gray-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {renderMainContent()}
      </div>

      {/* Footer */}
      <div className="bg-gray-800 border-t border-gray-700 px-4 py-2 flex items-center justify-between">
        <div className="flex space-x-4">
          <button
            onClick={() => setFooterTab("Event log")}
            className={`text-sm px-3 py-1 rounded transition-colors ${
              footerTab === "Event log"
                ? "bg-gray-700 text-orange-400"
                : "text-gray-400 hover:text-gray-200 hover:bg-gray-700"
            }`}
          >
            Event log
          </button>
          <button
            onClick={() => setFooterTab("All issues")}
            className={`text-sm px-3 py-1 rounded transition-colors ${
              footerTab === "All issues"
                ? "bg-gray-700 text-orange-400"
                : "text-gray-400 hover:text-gray-200 hover:bg-gray-700"
            }`}
          >
            All issues
          </button>
        </div>

        <div className="flex items-center space-x-4 text-sm text-gray-400">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4" />
            <span>Memory: 150.6MB</span>
          </div>
          <Badge variant="secondary" className={`${connected ? "bg-green-700" : "bg-red-700"} text-white`}>
            {connected ? "Connected" : "Disconnected"}
          </Badge>
        </div>
      </div>
    </div>
  )
}
