"use client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface AdvisoryCardProps {
  selectedIssue: any;
}

export function AdvisoryCard({ selectedIssue }: AdvisoryCardProps) {
  const getSeverityClass = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'high':
        return 'text-red-500';
      case 'medium':
        return 'text-yellow-500';
      case 'low':
        return 'text-blue-500';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <Card className="h-full flex flex-col bg-gray-800 text-white border-0">
      <CardHeader>
        <CardTitle>Advisory</CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        {selectedIssue ? (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold">{selectedIssue.type}</h3>
              <div className="flex items-center space-x-4">
                <span className={`font-semibold ${getSeverityClass(selectedIssue.severity)}`}>
                  {selectedIssue.severity}
                </span>
                <span className="text-gray-400">{selectedIssue.confidence}</span>
              </div>
            </div>
            <Tabs defaultValue="description">
              <TabsList className="bg-transparent border-b border-gray-700 rounded-none">
                <TabsTrigger value="description" className="data-[state=active]:bg-transparent data-[state=active]:text-orange-500 data-[state=active]:shadow-none data-[state=inactive]:text-gray-400">Description</TabsTrigger>
                <TabsTrigger value="background" className="data-[state=active]:bg-transparent data-[state=active]:text-orange-500 data-[state=active]:shadow-none data-[state=inactive]:text-gray-400">Background</TabsTrigger>
                <TabsTrigger value="remediation" className="data-[state=active]:bg-transparent data-[state=active]:text-orange-500 data-[state=active]:shadow-none data-[state=inactive]:text-gray-400">Remediation</TabsTrigger>
              </TabsList>
              <TabsContent value="description" className="mt-4">
                <p className="text-gray-400">{selectedIssue.description}</p>
              </TabsContent>
              <TabsContent value="background" className="mt-4">
                <p className="text-gray-400">
                  {selectedIssue.background || `No background information available for ${selectedIssue.type}.`}
                </p>
              </TabsContent>
              <TabsContent value="remediation" className="mt-4">
                <p className="text-gray-400">
                  {selectedIssue.remediation || `No remediation steps available for ${selectedIssue.type}.`}
                </p>
              </TabsContent>
            </Tabs>
          </div>
        ) : (
          <div className="text-center text-gray-500 py-8">Select an issue to see details</div>
        )}
      </CardContent>
    </Card>
  )
}
