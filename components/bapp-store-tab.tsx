"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useApi } from "../hooks/useApi"
import {
  Search,
  Filter,
} from "lucide-react"

interface BApp {
  id: number
  name: string
  type: string
  enabled: boolean
  description: string
}

export function BAppStoreTab() {
  const [bapps, setBapps] = useState<BApp[]>([])
  const { apiCall, loading, error } = useApi()

  useEffect(() => {
    loadBapps()
  }, [])

  const loadBapps = async () => {
    try {
      const data = await apiCall("/extensions")
      setBapps(data)
    } catch (err) {
      console.error("Failed to load BApps:", err)
    }
  }

  const toggleBapp = async (id: number) => {
    try {
      await apiCall(`/extensions/${id}/toggle`, { method: "POST" })
      loadBapps()
    } catch (err) {
      console.error("Failed to toggle BApp:", err)
    }
  }

  return (
    <div className="flex-1 p-4 bg-gray-900">
      <div className="bg-gray-800 rounded-lg border border-gray-700 h-full">
        <div className="p-4 border-b border-gray-700">
          <h3 className="text-lg font-semibold">BApp Store</h3>
        </div>
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Filter className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-400">Filter</span>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search"
                className="pl-10 bg-gray-800 border-gray-600 text-gray-200 placeholder-gray-500"
              />
            </div>
          </div>
          <div className="space-y-4">
            {bapps.map((bapp) => (
              <div key={bapp.id} className="bg-gray-700 p-4 rounded-lg border border-gray-600 flex items-center justify-between">
                <div>
                  <h4 className="text-lg font-semibold">{bapp.name}</h4>
                  <p className="text-sm text-gray-400">{bapp.description}</p>
                  <Badge variant="outline" className="mt-2">{bapp.type}</Badge>
                </div>
                <Button
                  onClick={() => toggleBapp(bapp.id)}
                  variant={bapp.enabled ? "secondary" : "default"}
                  className={bapp.enabled ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"}
                >
                  {bapp.enabled ? "Disable" : "Enable"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
