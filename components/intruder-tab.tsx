"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { useApi } from "../hooks/useApi"
import { useWebSocket } from "../hooks/useWebSocket"
import { Play, Square, Zap, Target } from "lucide-react"
import { useEffect } from "react"

interface AttackResult {
  id: number
  payload: string
  status: number
  length: number
  time: number
  error?: string
}

export function IntruderTab() {
  const [request, setRequest] = useState(`GET /search?q=§test§ HTTP/1.1
Host: example.com
User-Agent: Mozilla/5.0
Accept: text/html,application/xhtml+xml
Connection: close

`)
  const [positions, setPositions] = useState<string[]>(["test"])
  const [payloads, setPayloads] = useState("admin\ntest\nuser\nroot\nguest")
  const [attackType, setAttackType] = useState("sniper")
  const [isAttacking, setIsAttacking] = useState(false)
  const [results, setResults] = useState<AttackResult[]>([])
  const [attackId, setAttackId] = useState<string | null>(null)

  const { apiCall, loading } = useApi()
  const { socket } = useWebSocket("http://localhost:8080")

  useEffect(() => {
    if (!socket) return

    socket.on("intruder_results", (data: { attackId: string; results: AttackResult[] }) => {
      if (data.attackId === attackId) {
        setResults(data.results)
        setIsAttacking(false)
      }
    })

    return () => {
      socket.off("intruder_results")
    }
  }, [socket, attackId])

  const startAttack = async () => {
    try {
      setIsAttacking(true)
      setResults([])

      const response = await apiCall("/intruder/attack", {
        method: "POST",
        body: JSON.stringify({
          request,
          positions,
          payloads,
          attackType,
        }),
      })

      setAttackId(response.attackId)
    } catch (err) {
      console.error("Failed to start attack:", err)
      setIsAttacking(false)
    }
  }

  const stopAttack = () => {
    setIsAttacking(false)
    setAttackId(null)
  }

  const highlightPositions = (text: string) => {
    return text.replace(/§([^§]+)§/g, '<span class="bg-orange-600 text-white px-1 rounded">§$1§</span>')
  }

  const attackTypes = [
    { value: "sniper", label: "Sniper", description: "Single payload set, single position" },
    { value: "battering-ram", label: "Battering Ram", description: "Single payload set, multiple positions" },
    { value: "pitchfork", label: "Pitchfork", description: "Multiple payload sets, iterate together" },
    { value: "cluster-bomb", label: "Cluster Bomb", description: "Multiple payload sets, all combinations" },
  ]

  return (
    <div className="flex h-full">
      {/* Configuration Panel */}
      <div className="w-1/2 border-r border-gray-700 p-4 space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <Target className="w-5 h-5 mr-2" />
            Target Configuration
          </h3>

          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Request Template</label>
              <Textarea
                value={request}
                onChange={(e) => setRequest(e.target.value)}
                className="bg-gray-800 border-gray-600 font-mono text-sm"
                rows={8}
                placeholder="Enter HTTP request with §payload§ positions..."
              />
              <p className="text-xs text-gray-500 mt-1">Mark payload positions with §payload§ syntax</p>
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-2 block">Attack Type</label>
              <Select value={attackType} onValueChange={setAttackType}>
                <SelectTrigger className="bg-gray-800 border-gray-600">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {attackTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div>
                        <div className="font-medium">{type.label}</div>
                        <div className="text-xs text-gray-400">{type.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-2 block">Payloads</label>
              <Textarea
                value={payloads}
                onChange={(e) => setPayloads(e.target.value)}
                className="bg-gray-800 border-gray-600 font-mono text-sm"
                rows={6}
                placeholder="Enter payloads (one per line)..."
              />
              <p className="text-xs text-gray-500 mt-1">
                {payloads.split("\n").filter((p) => p.trim()).length} payloads loaded
              </p>
            </div>

            <div className="flex space-x-2">
              <Button
                onClick={startAttack}
                disabled={isAttacking || loading}
                className="bg-orange-600 hover:bg-orange-700 flex-1"
              >
                {isAttacking ? (
                  <>
                    <Square className="w-4 h-4 mr-2" />
                    Attacking...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Start Attack
                  </>
                )}
              </Button>

              {isAttacking && (
                <Button onClick={stopAttack} variant="outline" className="border-gray-600 text-gray-300 bg-transparent">
                  <Square className="w-4 h-4 mr-2" />
                  Stop
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Results Panel */}
      <div className="w-1/2 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            Attack Results
          </h3>
          {results.length > 0 && (
            <Badge variant="secondary" className="bg-gray-700 text-gray-300">
              {results.length} requests
            </Badge>
          )}
        </div>

        {results.length > 0 ? (
          <div className="bg-gray-800 rounded border border-gray-700">
            <div className="grid grid-cols-5 gap-2 p-3 border-b border-gray-700 text-xs font-medium text-gray-400 uppercase">
              <div>Payload</div>
              <div>Status</div>
              <div>Length</div>
              <div>Time (ms)</div>
              <div>Error</div>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {results.map((result) => (
                <div
                  key={result.id}
                  className="grid grid-cols-5 gap-2 p-3 border-b border-gray-700 text-sm hover:bg-gray-700 cursor-pointer"
                >
                  <div className="text-gray-300 font-mono truncate">{result.payload}</div>
                  <div className={`${result.status < 400 ? "text-green-400" : "text-red-400"}`}>{result.status}</div>
                  <div className="text-gray-400">{result.length}</div>
                  <div className="text-gray-400">{result.time}</div>
                  <div className="text-red-400 text-xs">{result.error || "-"}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64 bg-gray-800 rounded border border-gray-700">
            <div className="text-center">
              <Zap className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-300 mb-2">
                {isAttacking ? "Attack in progress..." : "No results yet"}
              </h3>
              <p className="text-sm text-gray-500">
                {isAttacking
                  ? "Please wait while the attack is running"
                  : "Configure and start an attack to see results"}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
