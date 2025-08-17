"use client"

import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable"
import { TasksCard } from "./tasks-card"
import { IssueActivityCard } from "./issue-activity-card"
import { EventLogCard } from "./event-log-card"
import { AdvisoryCard } from "./advisory-card"

interface Task {
  id: string;
  name: string;
  status: string;
  itemsAdded: number;
  responsesProcessed: number;
  responsesQueued: number;
  progress?: number;
}

interface ScanResult {
  id: string;
  url: string;
  status: string;
  results: Array<{
    type: string;
    severity: string;
    description: string;
    location: string;
    confidence: string;
  }>;
}

interface ProxyLog {
  id: number;
  timestamp: string;
  method: string;
  url: string;
  host: string;
  status_code?: number;
  mime_type?: string;
  size?: number;
  request_headers?: string;
  request_body?: string;
}

interface DashboardTabProps {
  activeTasks: Task[];
  scanResults: ScanResult[];
  proxyLogs: ProxyLog[];
  selectedIssue: any;
  onSelectIssue: (issue: any) => void;
  onStartScan: (config: any) => void;
  onStartLiveTask: () => void;
  onToggleCapturing: () => void;
  capturingEnabled: boolean;
}

export function DashboardTab({
  activeTasks,
  scanResults,
  proxyLogs,
  selectedIssue,
  onSelectIssue,
  onStartScan,
  onStartLiveTask,
  onToggleCapturing,
  capturingEnabled,
}: DashboardTabProps) {
  return (
    <div className="flex-1 p-4 flex flex-col">
      <ResizablePanelGroup direction="vertical" className="flex-1 gap-1.5">
        <ResizablePanel defaultSize={30}>
          <ResizablePanelGroup direction="horizontal" className="gap-1.5">
            <ResizablePanel defaultSize={60}>
              <TasksCard
                activeTasks={activeTasks}
                onStartScan={onStartScan}
                onStartLiveTask={onStartLiveTask}
                onToggleCapturing={onToggleCapturing}
                capturingEnabled={capturingEnabled}
              />
            </ResizablePanel>
            <ResizableHandle className="bg-transparent" />
            <ResizablePanel defaultSize={50}>
              <IssueActivityCard scanResults={scanResults} onSelectIssue={onSelectIssue} selectedIssue={selectedIssue} />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
        <ResizableHandle className="bg-transparent" />
        <ResizablePanel defaultSize={20}>
          <ResizablePanelGroup direction="horizontal" className="gap-1.5">
            <ResizablePanel defaultSize={60}>
              <EventLogCard eventLogs={proxyLogs} />
            </ResizablePanel>
            <ResizableHandle className="bg-transparent" />
            <ResizablePanel defaultSize={60}>
              <AdvisoryCard selectedIssue={selectedIssue} />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
