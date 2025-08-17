"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useApi } from "../hooks/useApi"
import { Search, Target, Globe, Shield, AlertTriangle } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface TargetItem {
  id: number
  host: string
  url: string
  method: string
  status_code: number
  mime_type: string
  vulnerabilities: number
  scope: string
  timestamp: string
}

interface ScopeRule {
  id: number;
  enabled: boolean
  prefix: string
  includeSubdomains: boolean
  type: 'include' | 'exclude';
}

export function TargetTab() {
  const [siteMap, setSiteMap] = useState<TargetItem[]>([])
  const [filteredItems, setFilteredItems] = useState<TargetItem[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedItem, setSelectedItem] = useState<TargetItem | null>(null)
  const { apiCall, loading } = useApi()
  const [useAdvancedScope, setUseAdvancedScope] = useState(false)
  const [includeInScope, setIncludeInScope] = useState<ScopeRule[]>([])
  const [excludeFromScope, setExcludeFromScope] = useState<ScopeRule[]>([])

  useEffect(() => {
    loadSiteMap()
    loadScopeRules()
  }, [])

  useEffect(() => {
    const filtered = siteMap.filter(
      (item) =>
        item.host.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.url.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    setFilteredItems(filtered)
  }, [siteMap, searchTerm])

  const loadSiteMap = async () => {
    try {
      const data = await apiCall("/target")
      setSiteMap(data)
    } catch (err) {
      console.error("Failed to load site map:", err)
    }
  }

  const addToScope = async (url: string) => {
    try {
      await apiCall("/target", {
        method: "POST",
        body: JSON.stringify({ url, method: "GET" }),
      })
      loadSiteMap()
    } catch (err) {
      console.error("Failed to add to scope:", err)
    }
  }

  const loadScopeRules = async () => {
    try {
      const rules = await apiCall("/scope/rules");
      setIncludeInScope(rules.filter((r: any) => r.type === 'include'));
      setExcludeFromScope(rules.filter((r: any) => r.type === 'exclude'));
    } catch (err) {
      console.error("Failed to load scope rules:", err);
    }
  };

  const handleUpdateRule = async (rule: ScopeRule) => {
    try {
      await apiCall(`/scope/rules/${rule.id}`, {
        method: 'PUT',
        body: JSON.stringify(rule),
      });
      loadScopeRules();
    } catch (err) {
      console.error("Failed to update rule:", err);
    }
  };

  const handleDeleteRule = async (id: number) => {
    try {
      await apiCall(`/scope/rules/${id}`, {
        method: 'DELETE',
      });
      loadScopeRules();
    } catch (err) {
      console.error("Failed to delete rule:", err);
    }
  };

  const getVulnerabilityBadge = (count: number) => {
    if (count === 0)
      return (
        <Badge variant="secondary" className="bg-green-700 text-white">
          Clean
        </Badge>
      )
    if (count <= 2)
      return (
        <Badge variant="destructive" className="bg-yellow-700 text-white">
          Low
        </Badge>
      )
    return (
      <Badge variant="destructive" className="bg-red-700 text-white">
        High
      </Badge>
    )
  }

  const handleAddRule = async (type: "include" | "exclude") => {
    const newRule = {
      type,
      prefix: "http://example.com",
      include_subdomains: true,
    };
    try {
      await apiCall("/scope/rules", {
        method: "POST",
        body: JSON.stringify(newRule),
      });
      loadScopeRules();
    } catch (err) {
      console.error("Failed to add rule:", err);
    }
  };

  return (
    <Tabs defaultValue="sitemap" className="w-full p-4">
      <TabsList>
        <TabsTrigger value="sitemap">Site Map</TabsTrigger>
        <TabsTrigger value="scope">Scope</TabsTrigger>
      </TabsList>
      <TabsContent value="sitemap">
        <div className="flex h-full">
          {/* Site Map Tree */}
          <div className="w-1/2 border-r border-gray-700 p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center">
                <Target className="w-5 h-5 mr-2" />
                Site Map
              </h3>
              <Button
                onClick={loadSiteMap}
                size="sm"
                variant="outline"
                className="border-gray-600 text-gray-300 bg-transparent"
              >
                Refresh
              </Button>
            </div>

            <div className="mb-4 space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Filter by host or URL..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-800 border-gray-600 text-gray-200"
                />
              </div>
            </div>

            <div className="bg-gray-800 rounded border border-gray-700 max-h-96 overflow-y-auto">
              <div className="grid grid-cols-5 gap-2 p-3 border-b border-gray-700 text-xs font-medium text-gray-400 uppercase">
                <div>Host</div>
                <div>Method</div>
                <div>Status</div>
                <div>Vulnerabilities</div>
                <div>Scope</div>
              </div>

              {filteredItems.map((item) => (
                <div
                  key={`${item.host}-${item.url}-${item.timestamp}`}
                  onClick={() => setSelectedItem(item)}
                  className={`grid grid-cols-5 gap-2 p-3 border-b border-gray-700 text-sm cursor-pointer hover:bg-gray-700 ${
                    selectedItem?.url === item.url ? "bg-gray-700" : ""
                  }`}
                >
                  <div className="text-gray-300 truncate flex items-center">
                    <Globe className="w-3 h-3 mr-1" />
                    {item.host}
                  </div>
                  <div className="text-blue-400">{item.method}</div>
                  <div className={`${item.status_code < 400 ? "text-green-400" : "text-red-400"}`}>{item.status_code}</div>
                  <div>{getVulnerabilityBadge(item.vulnerabilities)}</div>
                  <div>
                    <Badge variant={item.scope === "In scope" ? "default" : "secondary"} className="text-xs">
                      {item.scope}
                    </Badge>
                  </div>
                </div>
              ))}

              {filteredItems.length === 0 && (
                <div className="p-8 text-center">
                  <Target className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-300 mb-2">No targets found</h3>
                  <p className="text-sm text-gray-500">Start browsing or add URLs to populate the site map</p>
                </div>
              )}
            </div>
          </div>

          {/* Target Details */}
          <div className="w-1/2 p-4">
            {selectedItem ? (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-4">Target Details</h3>
                  <div className="bg-gray-800 rounded border border-gray-700 p-4 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">URL:</span>
                      <span className="text-gray-200 font-mono text-sm">{selectedItem.url}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Host:</span>
                      <span className="text-gray-200">{selectedItem.host}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Method:</span>
                      <Badge variant="outline" className="border-blue-500 text-blue-400">
                        {selectedItem.method}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Status:</span>
                      <Badge variant={selectedItem.status_code < 400 ? "default" : "destructive"}>
                        {selectedItem.status_code}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">MIME Type:</span>
                      <span className="text-gray-200">{selectedItem.mime_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Scope:</span>
                      <Badge variant={selectedItem.scope === "In scope" ? "default" : "secondary"}>
                        {selectedItem.scope}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-md font-semibold mb-3 flex items-center">
                    <Shield className="w-4 h-4 mr-2" />
                    Security Assessment
                  </h4>
                  <div className="bg-gray-800 rounded border border-gray-700 p-4">
                    {selectedItem.vulnerabilities > 0 ? (
                      <div className="space-y-2">
                        <div className="flex items-center text-red-400">
                          <AlertTriangle className="w-4 h-4 mr-2" />
                          {selectedItem.vulnerabilities} potential vulnerabilities found
                        </div>
                        <div className="text-sm text-gray-400">
                          Run a detailed scan to get more information about security issues.
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center text-green-400">
                        <Shield className="w-4 h-4 mr-2" />
                        No obvious vulnerabilities detected
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex space-x-2">
                  <Button
                    onClick={() => addToScope(selectedItem.url)}
                    disabled={loading}
                    className="bg-orange-600 hover:bg-orange-700"
                  >
                    Add to Scope
                  </Button>
                  <Button variant="outline" className="border-gray-600 text-gray-300 bg-transparent">
                    Send to Repeater
                  </Button>
                  <Button variant="outline" className="border-gray-600 text-gray-300 bg-transparent">
                    Start Scan
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <Target className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-300 mb-2">Select a target</h3>
                  <p className="text-sm text-gray-500">Choose an item from the site map to view details</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </TabsContent>
      <TabsContent value="scope">
        <div className="p-4 space-y-4">
          <Card className="relative z-10">
            <CardHeader>
              <CardTitle>Target Scope</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="advanced-scope"
                  checked={useAdvancedScope}
                  onCheckedChange={() => setUseAdvancedScope(!useAdvancedScope)}
                />
                <Label htmlFor="advanced-scope">
                  Use advanced scope control
                </Label>
              </div>

                            <ScopeSection
                title="Include in scope"
                rules={includeInScope}
                onAddRule={() => handleAddRule("include")}
                onUpdateRule={handleUpdateRule}
                onDeleteRule={handleDeleteRule}
              />
              <ScopeSection
                title="Exclude from scope"
                rules={excludeFromScope}
                onAddRule={() => handleAddRule("exclude")}
                onUpdateRule={handleUpdateRule}
                onDeleteRule={handleDeleteRule}
              />
            </CardContent>
          </Card>
        </div>
      </TabsContent>
    </Tabs>
  )
}

interface ScopeSectionProps {
  title: string;
  rules: ScopeRule[];
  onAddRule: () => void;
  onUpdateRule: (rule: ScopeRule) => void;
  onDeleteRule: (id: number) => void;
}

function ScopeSection({ title, rules, onAddRule, onUpdateRule, onDeleteRule }: ScopeSectionProps) {
  return (
    <div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <div className="flex space-x-2 mb-2">
        <Button onClick={onAddRule} size="sm">
          Add
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Enabled</TableHead>
            <TableHead>Prefix</TableHead>
            <TableHead>Include subdomains</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rules.map((rule, index) => (
            <TableRow key={index}>
              <TableCell>
                <Checkbox checked={rule.enabled} onCheckedChange={(checked) => onUpdateRule({ ...rule, enabled: !!checked })} />
              </TableCell>
              <TableCell>{rule.prefix}</TableCell>
              <TableCell>
                <Checkbox checked={rule.includeSubdomains} onCheckedChange={(checked) => onUpdateRule({ ...rule, includeSubdomains: !!checked })} />
              </TableCell>
              <TableCell>
                <Button variant="outline" size="sm" onClick={() => onDeleteRule(rule.id)}>
                  Remove
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
