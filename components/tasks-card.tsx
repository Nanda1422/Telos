"use client"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useApi } from "@/hooks/useApi"
import { Filter, Play, Pause, Square, Settings, Trash2, Plus, Search } from "lucide-react"
import { ScanWizard } from "./scan-wizard"

interface Task {
  id: string;
  name: string;
  status: string;
  itemsAdded: number;
  responsesProcessed: number;
  responsesQueued: number;
  progress?: number;
}

interface TasksCardProps {
  activeTasks: Task[];
  onStartScan: (config: any) => void;
  onStartLiveTask: () => void;
  onToggleCapturing: () => void;
  capturingEnabled: boolean;
}

export function TasksCard({
  activeTasks = [],
  onStartScan,
  onStartLiveTask,
  onToggleCapturing,
  capturingEnabled,
}: TasksCardProps) {
  const [showScanWizard, setShowScanWizard] = useState(false)
  const [showTaskDialog, setShowTaskDialog] = useState(false)
  const { loading } = useApi()

  const handleStartScan = async (config: any) => {
    await onStartScan(config)
    setShowScanWizard(false)
  }

  const handleStartLiveTask = () => {
    onStartLiveTask()
    setShowTaskDialog(false)
  }

  return (
    <Card className="h-full flex flex-col bg-gray-800 text-white border-0">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold">Tasks</CardTitle>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="border-orange-500 text-orange-500 bg-transparent hover:bg-orange-500/10" onClick={() => setShowScanWizard(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New scan
          </Button>
          <ScanWizard open={showScanWizard} onOpenChange={setShowScanWizard} onStartScan={handleStartScan} />

          <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="border-orange-500 text-orange-500 bg-transparent hover:bg-orange-500/10">
                <Plus className="mr-2 h-4 w-4" />
                New live task
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-gray-800 border-gray-700">
              <DialogHeader>
                <DialogTitle>Start New Live Task</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <p className="text-sm text-gray-400">This will start a live passive crawl from proxy traffic.</p>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setShowTaskDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleStartLiveTask} disabled={loading}>
                    Start Task
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="border-gray-600 text-gray-300 bg-transparent hover:bg-gray-700">
            <Filter className="mr-2 h-4 w-4" />
            Filter
          </Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Running</Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Paused</Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Finished</Button>
          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-800 hover:bg-white">
              <Play className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-800 hover:bg-white">
              <Pause className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-800 hover:bg-white">
              <Square className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-800 hover:bg-white">
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-800 hover:bg-white">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="border border-gray-700 rounded-lg p-4 flex-1 flex flex-col gap-4">
          {activeTasks.map((task, index) => (
            <div key={task.id}>
              <div className="flex justify-between">
                <div>
                  <h4 className="font-semibold">{index + 1}. {task.name}</h4>
                  <p className="text-sm text-gray-400">Crawl and Audit - Balanced</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-800 hover:bg-white">
                    <Pause className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-800 hover:bg-white">
                    <Settings className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="w-full bg-gray-700 rounded-full h-2.5">
                  <div
                    className="bg-blue-500 h-2.5 rounded-full"
                    style={{ width: `${task.progress || 0}%` }}
                  ></div>
                </div>
                <span className="text-sm text-gray-400">{task.progress || 0}%</span>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-400">Crawling</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-400">Issues:</span>
                  <span className="px-2 py-1 text-xs text-white bg-red-500 rounded-full">0</span>
                  <span className="px-2 py-1 text-xs text-white bg-orange-500 rounded-full">0</span>
                  <span className="px-2 py-1 text-xs text-white bg-blue-500 rounded-full">0</span>
                  <span className="px-2 py-1 text-xs text-white bg-gray-500 rounded-full">0</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
