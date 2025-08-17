"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApi } from "../hooks/useApi"
import { Copy, RefreshCw, Users, Globe, NetworkIcon as Dns, Mail } from "lucide-react"

interface CollaboratorPayload {
  id: string
  payload: string
  type: string
  timestamp: string
  interactions: number
}

export function CollaboratorTab() {
  const [payloads, setPayloads] = useState<CollaboratorPayload[]>([])
  const [payloadType, setPayloadType] = useState("http")
  const { apiCall, loading } = useApi()

  useEffect(() => {
    loadEvents()
    const interval = setInterval(loadEvents, 5000) // Poll every 5 seconds
    return () => clearInterval(interval)
  }, [])

  const loadEvents = async () => {
    try {
      const data = await apiCall("/collaborator/events")
      setPayloads(data)
    } catch (err) {
      console.error("Failed to load collaborator events:", err)
    }
  }

  const generatePayload = async () => {
    try {
      const response = await apiCall("/collaborator/generate", {
        method: "POST",
        body: JSON.stringify({ type: payloadType }),
      })

      // Copy to clipboard
      navigator.clipboard.writeText(response.payload)

      // Refresh the list
      loadEvents()
    } catch (err) {
      console.error("Failed to generate payload:", err)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const getTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "http":
        return <Globe className="w-4 h-4" />
      case "dns":
        return <Dns className="w-4 h-4" />
      case "smtp":
        return <Mail className="w-4 h-4" />
      default:
        return <Globe className="w-4 h-4" />
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center">
          <Users className="w-5 h-5 mr-2" />
          Telos
        </h3>

        <div className="bg-gray-800 rounded-lg border border-gray-700 p-4 mb-6">
          <p className="text-sm text-gray-400 mb-4">
            Generate payloads to detect blind vulnerabilities. The Collaborator server will log any interactions with
            these payloads, helping you identify out-of-band vulnerabilities.
          </p>

          <div className="flex items-center space-x-4">
            <Select value={payloadType} onValueChange={setPayloadType}>
              <SelectTrigger className="w-32 bg-gray-700 border-gray-600">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="http">HTTP</SelectItem>
                <SelectItem value="dns">DNS</SelectItem>
                <SelectItem value="smtp">SMTP</SelectItem>
              </SelectContent>
            </Select>

            <Button onClick={generatePayload} disabled={loading} className="bg-orange-600 hover:bg-orange-700">
              Generate Payload
            </Button>

            <Button
              onClick={loadEvents}
              variant="outline"
              size="sm"
              className="border-gray-600 text-gray-300 bg-transparent"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-md font-semibold">Generated Payloads</h4>
          <Badge variant="secondary" className="bg-gray-700 text-gray-300">
            {payloads.length} payloads
          </Badge>
        </div>

        <div className="bg-gray-800 rounded border border-gray-700">
          <div className="grid grid-cols-5 gap-4 p-3 border-b border-gray-700 text-xs font-medium text-gray-400 uppercase">
            <div>Payload</div>
            <div>Type</div>
            <div>Generated</div>
            <div>Interactions</div>
            <div>Actions</div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {payloads.length > 0 ? (
              payloads.map((payload) => (
                <div
                  key={payload.id}
                  className="grid grid-cols-5 gap-4 p-3 border-b border-gray-700 text-sm hover:bg-gray-700"
                >
                  <div className="text-gray-300 font-mono text-xs truncate">{payload.payload}</div>
                  <div className="flex items-center space-x-2">
                    {getTypeIcon(payload.type)}
                    <span className="text-gray-400">{payload.type}</span>
                  </div>
                  <div className="text-gray-400 text-xs">{new Date(payload.timestamp).toLocaleString()}</div>
                  <div>
                    {payload.interactions > 0 ? (
                      <Badge variant="destructive" className="bg-red-700 text-white">
                        {payload.interactions} interactions
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-gray-700 text-gray-400">
                        No interactions
                      </Badge>
                    )}
                  </div>
                  <div>
                    <Button
                      onClick={() => copyToClipboard(payload.payload)}
                      size="sm"
                      variant="ghost"
                      className="text-gray-400 hover:text-white"
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-300 mb-2">No payloads generated</h3>
                <p className="text-sm text-gray-500">Generate your first Collaborator payload to get started</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
