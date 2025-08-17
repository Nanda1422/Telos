"use client"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Filter, Search } from "lucide-react"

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
  type?: string; // Assuming type is available in the log
  source?: string; // Assuming source is available in the log
  message?: string; // Assuming message is available in the log
}

interface EventLogCardProps {
  eventLogs: ProxyLog[];
}

export function EventLogCard({ eventLogs = [] }: EventLogCardProps) {
  const [showFilterDialog, setShowFilterDialog] = useState(false)
  const [filters, setFilters] = useState({
    logLevel: { critical: true, error: true, info: true, debug: true },
  })
  const [searchTerm, setSearchTerm] = useState("")

  const handleFilterChange = (category: 'logLevel', key: string, value: boolean) => {
    setFilters(prev => ({
      ...prev,
      [category]: { ...prev[category], [key]: value }
    }))
  }

  const filteredLogs = eventLogs.filter(log => {
    const logLevelKey = log.type?.toLowerCase() as keyof typeof filters.logLevel;
    return (
      filters.logLevel[logLevelKey] &&
      (log.message?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.source?.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  });

  return (
    <Card className="h-full flex flex-col bg-gray-800 text-white border-0">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold">Event log</CardTitle>
        <div className="flex items-center gap-2">
          <Dialog open={showFilterDialog} onOpenChange={setShowFilterDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="border-gray-600 text-gray-300 bg-transparent hover:bg-gray-700">
                <Filter className="mr-2 h-4 w-4" />
                Filter
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-gray-800 border-gray-700">
              <DialogHeader>
                <DialogTitle>Filter Event Log</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Log Level</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(filters.logLevel).map(([key, value]) => (
                      <div key={key} className="flex items-center space-x-2">
                        <Checkbox
                          id={`log-${key}`}
                          checked={value}
                          onCheckedChange={(checked) => handleFilterChange('logLevel', key, !!checked)}
                        />
                        <label htmlFor={`log-${key}`} className="capitalize">{key}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button onClick={() => setShowFilterDialog(false)}>Apply</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Critical</Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Error</Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Info</Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Debug</Button>
          <div className="relative ml-auto">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
            <Input 
              placeholder="Search..." 
              className="pl-8 bg-gray-700 border-gray-600 text-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-gray-700">
              <TableHead className="text-white px-2">Time</TableHead>
              <TableHead className="text-white px-2">Method</TableHead>
              <TableHead className="text-white px-2">URL</TableHead>
              <TableHead className="text-white px-2">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {eventLogs.length > 0 ? (
              eventLogs.map((log) => (
                <TableRow key={log.id} className="border-gray-700">
                  <TableCell className="px-2">{new Date(log.timestamp).toLocaleTimeString()}</TableCell>
                  <TableCell className="px-2">{log.method}</TableCell>
                  <TableCell className="px-2" style={{ maxWidth: '300px', whiteSpace: 'normal', wordWrap: 'break-word' }}>{log.url}</TableCell>
                  <TableCell className="px-2">{log.status_code}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow className="border-gray-700">
                <TableCell colSpan={4} className="text-center text-gray-400">
                  No events found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
