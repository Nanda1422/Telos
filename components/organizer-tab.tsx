"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Folder, Plus, Tag, Search, Clock, AlertTriangle } from "lucide-react"

interface OrganizerItem {
  id: string
  title: string
  description: string
  type: "request" | "response" | "finding" | "note"
  tags: string[]
  priority: "low" | "medium" | "high"
  status: "new" | "in-progress" | "completed"
  createdAt: string
  url?: string
}

export function OrganizerTab() {
  const [items, setItems] = useState<OrganizerItem[]>([
    {
      id: "1",
      title: "SQL Injection in login form",
      description: "Potential SQL injection vulnerability found in the login endpoint",
      type: "finding",
      tags: ["sqli", "authentication", "critical"],
      priority: "high",
      status: "new",
      createdAt: "2024-01-15T10:30:00Z",
      url: "https://example.com/login",
    },
    {
      id: "2",
      title: "API endpoint enumeration",
      description: "Document all discovered API endpoints for further testing",
      type: "note",
      tags: ["api", "enumeration"],
      priority: "medium",
      status: "in-progress",
      createdAt: "2024-01-15T09:15:00Z",
    },
  ])

  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [sortBy, setSortBy] = useState("createdAt")
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [newItem, setNewItem] = useState({
    title: "",
    description: "",
    type: "note" as const,
    tags: "",
    priority: "medium" as const,
    url: "",
  })

  const addItem = () => {
    const item: OrganizerItem = {
      id: Date.now().toString(),
      title: newItem.title,
      description: newItem.description,
      type: newItem.type,
      tags: newItem.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      priority: newItem.priority,
      status: "new",
      createdAt: new Date().toISOString(),
      url: newItem.url || undefined,
    }

    setItems((prev) => [...prev, item])
    setNewItem({
      title: "",
      description: "",
      type: "note",
      tags: "",
      priority: "medium",
      url: "",
    })
    setShowAddDialog(false)
  }

  const updateItemStatus = (id: string, status: OrganizerItem["status"]) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)))
  }

  const deleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const filteredItems = items
    .filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()))

      const matchesType = filterType === "all" || item.type === filterType
      const matchesStatus = filterStatus === "all" || item.status === filterStatus

      return matchesSearch && matchesType && matchesStatus
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "priority":
          const priorityOrder = { high: 3, medium: 2, low: 1 }
          return priorityOrder[b.priority] - priorityOrder[a.priority]
        case "title":
          return a.title.localeCompare(b.title)
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
    })

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "finding":
        return <AlertTriangle className="w-4 h-4" />
      case "request":
        return <Clock className="w-4 h-4" />
      case "response":
        return <Clock className="w-4 h-4" />
      default:
        return <Folder className="w-4 h-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-700 text-white"
      case "medium":
        return "bg-yellow-700 text-white"
      default:
        return "bg-gray-700 text-gray-300"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-700 text-white"
      case "in-progress":
        return "bg-blue-700 text-white"
      default:
        return "bg-gray-700 text-gray-300"
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center">
          <Folder className="w-5 h-5 mr-2" />
          Task Organizer
        </h3>

        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button className="bg-orange-600 hover:bg-orange-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-800 border-gray-700">
            <DialogHeader>
              <DialogTitle>Add New Item</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-2 block">Title</label>
                <Input
                  value={newItem.title}
                  onChange={(e) => setNewItem((prev) => ({ ...prev, title: e.target.value }))}
                  className="bg-gray-700 border-gray-600"
                  placeholder="Enter item title..."
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Description</label>
                <Textarea
                  value={newItem.description}
                  onChange={(e) => setNewItem((prev) => ({ ...prev, description: e.target.value }))}
                  className="bg-gray-700 border-gray-600"
                  rows={3}
                  placeholder="Enter description..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Type</label>
                  <Select
                    value={newItem.type}
                    onValueChange={(value: any) => setNewItem((prev) => ({ ...prev, type: value }))}
                  >
                    <SelectTrigger className="bg-gray-700 border-gray-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="note">Note</SelectItem>
                      <SelectItem value="finding">Finding</SelectItem>
                      <SelectItem value="request">Request</SelectItem>
                      <SelectItem value="response">Response</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Priority</label>
                  <Select
                    value={newItem.priority}
                    onValueChange={(value: any) => setNewItem((prev) => ({ ...prev, priority: value }))}
                  >
                    <SelectTrigger className="bg-gray-700 border-gray-600">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Tags (comma-separated)</label>
                <Input
                  value={newItem.tags}
                  onChange={(e) => setNewItem((prev) => ({ ...prev, tags: e.target.value }))}
                  className="bg-gray-700 border-gray-600"
                  placeholder="tag1, tag2, tag3"
                />
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">URL (optional)</label>
                <Input
                  value={newItem.url}
                  onChange={(e) => setNewItem((prev) => ({ ...prev, url: e.target.value }))}
                  className="bg-gray-700 border-gray-600"
                  placeholder="https://example.com"
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={addItem} disabled={!newItem.title}>
                  Add Item
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters and Search */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-gray-800 border-gray-600"
          />
        </div>

        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-32 bg-gray-800 border-gray-600">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="note">Notes</SelectItem>
            <SelectItem value="finding">Findings</SelectItem>
            <SelectItem value="request">Requests</SelectItem>
            <SelectItem value="response">Responses</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-32 bg-gray-800 border-gray-600">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="in-progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-32 bg-gray-800 border-gray-600">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="createdAt">Date</SelectItem>
            <SelectItem value="priority">Priority</SelectItem>
            <SelectItem value="title">Title</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Items List */}
      <div className="space-y-3">
        {filteredItems.map((item) => (
          <div key={item.id} className="bg-gray-800 rounded border border-gray-700 p-4">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center space-x-3">
                {getTypeIcon(item.type)}
                <div>
                  <h4 className="font-medium text-gray-200">{item.title}</h4>
                  <p className="text-sm text-gray-400 mt-1">{item.description}</p>
                  {item.url && <p className="text-xs text-blue-400 mt-1 font-mono">{item.url}</p>}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Badge className={getPriorityColor(item.priority)}>{item.priority}</Badge>
                <Select value={item.status} onValueChange={(value: any) => updateItemStatus(item.id, value)}>
                  <SelectTrigger className="w-32 h-8 bg-gray-700 border-gray-600">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">New</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  onClick={() => deleteItem(item.id)}
                  size="sm"
                  variant="ghost"
                  className="text-red-400 hover:text-red-300"
                >
                  Delete
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {item.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="border-gray-600 text-gray-400 text-xs">
                    <Tag className="w-3 h-3 mr-1" />
                    {tag}
                  </Badge>
                ))}
              </div>

              <div className="text-xs text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</div>
            </div>
          </div>
        ))}

        {filteredItems.length === 0 && (
          <div className="text-center py-12">
            <Folder className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-300 mb-2">No items found</h3>
            <p className="text-sm text-gray-500">
              {searchTerm || filterType !== "all" || filterStatus !== "all"
                ? "Try adjusting your filters or search terms"
                : "Add your first item to get started"}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
