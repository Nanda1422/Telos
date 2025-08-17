"use client"
import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Filter, Search } from "lucide-react"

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

interface IssueActivityCardProps {
  scanResults: ScanResult[];
  onSelectIssue: (issue: any) => void;
  selectedIssue: any;
}

export function IssueActivityCard({ scanResults = [], onSelectIssue, selectedIssue }: IssueActivityCardProps) {
  const [showFilterDialog, setShowFilterDialog] = useState(false)
  const [filters, setFilters] = useState({
    severity: { high: true, medium: true, low: true, info: true },
    confidence: { certain: true, firm: true, tentative: true },
  })
  const [searchTerm, setSearchTerm] = useState("")

  const handleFilterChange = (category: 'severity' | 'confidence', key: string, value: boolean) => {
    setFilters(prev => ({
      ...prev,
      [category]: { ...prev[category], [key]: value }
    }))
  }

  const filteredIssues = scanResults
    .flatMap((scan, scanIndex) => 
      scan.results.map((issue, issueIndex) => ({
        ...issue,
        id: `${scan.id}-${issueIndex}`,
        scanUrl: scan.url,
        time: new Date().toLocaleTimeString(), // Placeholder for time
      }))
    )
    .filter(issue => {
      const severityKey = issue.severity.toLowerCase() as keyof typeof filters.severity;
      const confidenceKey = issue.confidence.toLowerCase() as keyof typeof filters.confidence;
      
      return (
        filters.severity[severityKey] &&
        filters.confidence[confidenceKey] &&
        (issue.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
          issue.scanUrl.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    });

  return (
    <Card className="h-full flex flex-col bg-gray-800 text-white border-0">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-semibold">Issue activity</CardTitle>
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
                <DialogTitle>Filter Issues</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Severity</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(filters.severity).map(([key, value]) => (
                      <div key={key} className="flex items-center space-x-2">
                        <Checkbox
                          id={`sev-${key}`}
                          checked={value}
                          onCheckedChange={(checked) => handleFilterChange('severity', key, !!checked)}
                        />
                        <label htmlFor={`sev-${key}`} className="capitalize">{key}</label>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Confidence</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(filters.confidence).map(([key, value]) => (
                      <div key={key} className="flex items-center space-x-2">
                        <Checkbox
                          id={`conf-${key}`}
                          checked={value}
                          onCheckedChange={(checked) => handleFilterChange('confidence', key, !!checked)}
                        />
                        <label htmlFor={`conf-${key}`} className="capitalize">{key}</label>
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
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">High</Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Medium</Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Low</Button>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-gray-800 hover:bg-white">Info</Button>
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
      <CardContent className="flex-1">
        <div className="space-y-4">
          {filteredIssues.map((issue) => (
            <div
              key={issue.id}
              className={`p-4 rounded-lg cursor-pointer ${
                selectedIssue?.id === issue.id ? 'bg-blue-800' : 'bg-gray-700'
              }`}
              onClick={() => onSelectIssue(issue)}
            >
              <div className="flex justify-between">
                <h4 className="font-semibold">{issue.type}</h4>
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    issue.severity === "High"
                      ? "bg-red-500"
                      : issue.severity === "Medium"
                      ? "bg-yellow-500"
                      : "bg-blue-500"
                  }`}
                >
                  {issue.severity}
                </span>
              </div>
              <p className="text-sm text-gray-400">{issue.location}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
