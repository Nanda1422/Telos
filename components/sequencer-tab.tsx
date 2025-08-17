"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { useApi } from "../hooks/useApi"
import { useWebSocket } from "../hooks/useWebSocket"
import { Hash, Play, BarChart3, TrendingUp } from "lucide-react"

interface SequencerSession {
  id: string
  request: string
  tokenLocation: string
  samples: Array<{ id: number; token: string; timestamp: string }>
  analysis: {
    entropy: number
    compression: number
    correlation: number
    recommendation: string
  } | null
  status: string
}

export function SequencerTab() {
  const [request, setRequest] = useState(`GET /api/token HTTP/1.1
Host: example.com
Cookie: sessionid=ABCD1234

`)
  const [tokenLocation, setTokenLocation] = useState("sessionid")
  const [sessions, setSessions] = useState<SequencerSession[]>([])
  const [activeSession, setActiveSession] = useState<SequencerSession | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const { apiCall, loading } = useApi()
  const { socket } = useWebSocket("http://localhost:8080")

  useEffect(() => {
    if (!socket) return

    socket.on("sequencer_analysis", (session: SequencerSession) => {
      setSessions((prev) => prev.map((s) => (s.id === session.id ? session : s)))
      if (activeSession?.id === session.id) {
        setActiveSession(session)
      }
      setIsAnalyzing(false)
    })

    return () => {
      socket.off("sequencer_analysis")
    }
  }, [socket, activeSession])

  useEffect(() => {
    loadSessions()
  }, [])

  const loadSessions = async () => {
    try {
      const data = await apiCall("/sequencer/sessions")
      setSessions(data)
    } catch (err) {
      console.error("Failed to load sequencer sessions:", err)
    }
  }

  const startAnalysis = async () => {
    try {
      setIsAnalyzing(true)
      const response = await apiCall("/sequencer/analyze", {
        method: "POST",
        body: JSON.stringify({ request, tokenLocation }),
      })

      const newSession: SequencerSession = {
        id: response.sessionId,
        request,
        tokenLocation,
        samples: [],
        analysis: null,
        status: "collecting",
      }

      setSessions((prev) => [...prev, newSession])
      setActiveSession(newSession)
    } catch (err) {
      console.error("Failed to start analysis:", err)
      setIsAnalyzing(false)
    }
  }

  const getRecommendationColor = (recommendation: string) => {
    switch (recommendation) {
      case "SECURE":
        return "text-green-400"
      case "WEAK":
        return "text-red-400"
      default:
        return "text-yellow-400"
    }
  }

  return (
    <div className="flex h-full">
      {/* Configuration Panel */}
      <div className="w-1/2 border-r border-gray-700 p-4 space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Hash className="w-5 h-5 mr-2" />
            Token Analysis
          </h3>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Request Template</label>
              <Textarea
                value={request}
                onChange={(e) => setRequest(e.target.value)}
                className="bg-gray-800 border-gray-600 font-mono text-sm"
                rows={8}
                placeholder="Enter HTTP request containing tokens to analyze..."
              />
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-2 block">Token Location</label>
              <input
                type="text"
                value={tokenLocation}
                onChange={(e) => setTokenLocation(e.target.value)}
                className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded text-gray-200 text-sm"
                placeholder="e.g., sessionid, csrf_token"
              />
              <p className="text-xs text-gray-500 mt-1">
                Specify the parameter name or location of the token to analyze
              </p>
            </div>

            <Button
              onClick={startAnalysis}
              disabled={isAnalyzing || loading}
              className="bg-orange-600 hover:bg-orange-700 w-full"
            >
              {isAnalyzing ? (
                <>
                  <Hash className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Start Analysis
                </>
              )}
            </Button>
          </div>
        </div>

        <div>
          <h4 className="text-md font-semibold mb-3">Analysis Sessions</h4>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {sessions.map((session) => (
              <div
                key={session.id}
                onClick={() => setActiveSession(session)}
                className={`p-3 bg-gray-800 rounded border cursor-pointer hover:bg-gray-700 ${
                  activeSession?.id === session.id ? "border-orange-500" : "border-gray-700"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-300">{session.tokenLocation}</span>
                  <Badge variant={session.status === "completed" ? "default" : "secondary"}>{session.status}</Badge>
                </div>
                <div className="text-xs text-gray-500">{session.samples.length} samples collected</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Results Panel */}
      <div className="w-1/2 p-4">
        {activeSession ? (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <BarChart3 className="w-5 h-5 mr-2" />
                Analysis Results
              </h3>

              {activeSession.analysis ? (
                <div className="space-y-4">
                  <div className="bg-gray-800 rounded border border-gray-700 p-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm text-gray-400 mb-1">Entropy</div>
                        <div className="text-lg font-semibold text-gray-200">
                          {activeSession.analysis.entropy.toFixed(2)}%
                        </div>
                        <Progress value={activeSession.analysis.entropy} className="mt-2" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">Compression</div>
                        <div className="text-lg font-semibold text-gray-200">
                          {activeSession.analysis.compression.toFixed(2)}%
                        </div>
                        <Progress value={activeSession.analysis.compression} className="mt-2" />
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-gray-700">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-400">Recommendation:</span>
                        <span
                          className={`font-semibold ${getRecommendationColor(activeSession.analysis.recommendation)}`}
                        >
                          {activeSession.analysis.recommendation}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-800 rounded border border-gray-700 p-4">
                    <h5 className="font-medium mb-3">Token Samples</h5>
                    <div className="max-h-48 overflow-y-auto">
                      <div className="space-y-1">
                        {activeSession.samples.slice(0, 20).map((sample) => (
                          <div key={sample.id} className="flex items-center justify-between text-sm">
                            <span className="font-mono text-gray-300">{sample.token}</span>
                            <span className="text-gray-500 text-xs">
                              {new Date(sample.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      Showing {Math.min(20, activeSession.samples.length)} of {activeSession.samples.length} samples
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-64 bg-gray-800 rounded border border-gray-700">
                  <div className="text-center">
                    <TrendingUp className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-300 mb-2">
                      {activeSession.status === "collecting" ? "Collecting samples..." : "Analysis pending"}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {activeSession.status === "collecting"
                        ? "Gathering token samples for randomness analysis"
                        : "Select a session to view analysis results"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Hash className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-300 mb-2">No session selected</h3>
              <p className="text-sm text-gray-500">Start a new analysis or select an existing session</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
