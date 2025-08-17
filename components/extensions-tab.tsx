"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { useApi } from "../hooks/useApi"
import { Puzzle, Search, Download, Settings, ExternalLink } from "lucide-react"

interface Extension {
  id: number
  name: string
  type: string
  enabled: boolean
  description: string
}

export function ExtensionsTab() {
  const [extensions, setExtensions] = useState<Extension[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const { apiCall, loading } = useApi()

  useEffect(() => {
    loadExtensions()
  }, [])

  const loadExtensions = async () => {
    try {
      const data = await apiCall("/extensions")
      setExtensions(data)
    } catch (err) {
      console.error("Failed to load extensions:", err)
    }
  }

  const toggleExtension = async (id: number) => {
    try {
      const response = await apiCall(`/extensions/${id}/toggle`, {
        method: "POST",
      })

      setExtensions((prev) => prev.map((ext) => (ext.id === id ? { ...ext, enabled: !ext.enabled } : ext)))
    } catch (err) {
      console.error("Failed to toggle extension:", err)
    }
  }

  const filteredExtensions = extensions.filter(
    (ext) =>
      ext.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ext.description.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const getTypeColor = (type: string) => {
    switch (type) {
      case "Built-in":
        return "bg-blue-700 text-white"
      case "BApp Store":
        return "bg-green-700 text-white"
      default:
        return "bg-gray-700 text-gray-300"
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center">
          <Puzzle className="w-5 h-5 mr-2" />
          Extensions
        </h3>

        <div className="flex space-x-2">
          <Button variant="outline" className="border-gray-600 text-gray-300 bg-transparent">
            <Download className="w-4 h-4 mr-2" />
            BApp Store
          </Button>
          <Button variant="outline" className="border-gray-600 text-gray-300 bg-transparent">
            <ExternalLink className="w-4 h-4 mr-2" />
            Load Extension
          </Button>
        </div>
      </div>

      <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
        <p className="text-sm text-gray-400 mb-4">
          Extensions add extra functionality to Telos. You can enable/disable extensions, install new ones from the
          BApp Store, or load custom extensions.
        </p>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search extensions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-gray-700 border-gray-600"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filteredExtensions.map((extension) => (
          <div key={extension.id} className="bg-gray-800 rounded border border-gray-700 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-gray-700 rounded flex items-center justify-center">
                  <Puzzle className="w-5 h-5 text-gray-400" />
                </div>

                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-1">
                    <h4 className="font-medium text-gray-200">{extension.name}</h4>
                    <Badge className={getTypeColor(extension.type)}>{extension.type}</Badge>
                    <Badge variant={extension.enabled ? "default" : "secondary"}>
                      {extension.enabled ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-400">{extension.description}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                  <Settings className="w-4 h-4" />
                </Button>

                <Switch
                  checked={extension.enabled}
                  onCheckedChange={() => toggleExtension(extension.id)}
                  disabled={loading}
                  className="data-[state=checked]:bg-orange-600"
                />
              </div>
            </div>
          </div>
        ))}

        {filteredExtensions.length === 0 && (
          <div className="text-center py-12">
            <Puzzle className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-300 mb-2">No extensions found</h3>
            <p className="text-sm text-gray-500">
              {searchTerm ? "Try adjusting your search terms" : "Install extensions from the BApp Store to get started"}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
