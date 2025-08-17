"use client"
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Scan, FileCode, ListTree, Settings, Database, ShieldCheck, LogIn } from "lucide-react";

const apiOnlySteps = [
  { id: "scan-type", name: "Scan type", icon: Scan },
  { id: "api-definition", name: "API definition", icon: FileCode },
  { id: "api-details", name: "API details", icon: ListTree },
  { id: "scan-configuration", name: "Scan configuration", icon: Settings },
  { id: "resource-pool", name: "Resource pool", icon: Database },
];

const crawlSteps = [
  { id: "scan-type", name: "Scan type", icon: Scan },
  { id: "scan-details", name: "Scan details", icon: ListTree },
  { id: "scan-configuration", name: "Scan configuration", icon: Settings },
  { id: "application-login", name: "Application login", icon: LogIn },
  { id: "resource-pool", name: "Resource pool", icon: Database },
];

interface ScanWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStartScan: (config: any) => void;
}

export function ScanWizard({ open, onOpenChange, onStartScan }: ScanWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [scanType, setScanType] = useState("crawl-audit");
  const [scanDetails, setScanDetails] = useState({
    urls: "",
    protocol: "http-https",
    isolated: false,
  });
  const [scanConfig, setScanConfig] = useState({
    type: "preset",
    preset: "lightweight",
    remember: false,
  });
  const [appLogin, setAppLogin] = useState({
    type: "credentials",
    credentials: [] as { label: string; username: string; password?: string }[],
  });
  const [resourcePool, setResourcePool] = useState({
    type: "existing",
    pool: "default",
    newPoolName: "",
  });
  const [newCredential, setNewCredential] = useState({ label: "", username: "", password: "" });
  const [showNewCredentialDialog, setShowNewCredentialDialog] = useState(false);
  const [showNewPoolDialog, setShowNewPoolDialog] = useState(false);

  const handleAddCredential = () => {
    if (newCredential.label && newCredential.username) {
      setAppLogin((prev) => ({
        ...prev,
        credentials: [...prev.credentials, newCredential],
      }));
      setNewCredential({ label: "", username: "", password: "" });
      setShowNewCredentialDialog(false);
    }
  };

  const steps = scanType === "api-only" ? apiOnlySteps : crawlSteps;

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const renderStepContent = () => {
    switch (steps[currentStep].id) {
      case "scan-type":
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">Scan type</h3>
            <p className="text-sm text-gray-400 mb-6">Select the type of scan you'd like to run.</p>
            <div className="grid grid-cols-3 gap-4">
              <div
                className={`p-4 border rounded-lg cursor-pointer ${scanType === 'crawl-audit' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700'}`}
                onClick={() => setScanType('crawl-audit')}
              >
                <h4 className="font-semibold">Crawl and audit</h4>
                <p className="text-sm text-gray-400 mt-2">Maps the attack surface and identifies vulnerabilities. Scans the web application and any detected APIs.</p>
              </div>
              <div
                className={`p-4 border rounded-lg cursor-pointer ${scanType === 'crawl' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700'}`}
                onClick={() => setScanType('crawl')}
              >
                <h4 className="font-semibold">Crawl</h4>
                <p className="text-sm text-gray-400 mt-2">Maps the attack surface of the web application and any detected APIs.</p>
              </div>
              <div
                className={`p-4 border rounded-lg cursor-pointer ${scanType === 'api-only' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700'}`}
                onClick={() => setScanType('api-only')}
              >
                <h4 className="font-semibold">API-only scan</h4>
                <p className="text-sm text-gray-400 mt-2">Offers additional configuration options.</p>
              </div>
            </div>
          </div>
        );
      case "api-definition":
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">Upload API definition</h3>
            <p className="text-sm text-gray-400 mb-6">Upload an API definition (OpenAPI or SOAP WSDL) from a URL or file. Telos uses the definition to populate the API details for your scan.</p>
            <div className="space-y-6">
              <div>
                <label className="text-sm font-medium mb-2 block">Upload from URL</label>
                <div className="flex gap-2">
                  <input type="text" placeholder="https://example.com/api/v1/openapi.json" className="w-full bg-gray-700 border-gray-600 rounded-md p-2" />
                  <Button variant="outline" onClick={() => alert("URL upload not implemented yet.")}>Upload</Button>
                </div>
              </div>
              <div className="text-center text-gray-400">Or</div>
              <div>
                <label className="text-sm font-medium mb-2 block">Upload from file</label>
                <div 
                  className="border-2 border-dashed border-gray-600 rounded-lg p-12 text-center"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    alert("File drop not implemented yet.");
                  }}
                >
                  <p>Drag and drop file</p>
                  <Button variant="outline" className="mt-4" onClick={() => alert("File upload not implemented yet.")}>Upload file</Button>
                </div>
              </div>
            </div>
          </div>
        );
      case "api-details":
        return (
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-4">API details</h3>
            <p className="text-sm text-gray-400 mb-6">View and configure the endpoints, authentication methods, and parameters for your scan.</p>
            <div className="flex flex-col items-center justify-center h-full">
              <Database className="w-16 h-16 text-gray-500 mb-4" />
              <h4 className="text-lg font-semibold">API details not populated</h4>
              <p className="text-sm text-gray-400 mt-2">To populate the API details, upload an API definition.</p>
              <Button variant="outline" className="mt-6" onClick={() => setCurrentStep(1)}>Upload API definition</Button>
            </div>
          </div>
        );
      case "scan-details":
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">URLs to scan</h3>
            <p className="text-sm text-gray-400 mb-6">Define the URLs to scan. Telos will begin crawling from these URLs, and by default will include everything beneath the specified URLs' folders.</p>
            <textarea 
              className="w-full bg-gray-700 border-gray-600 rounded-md p-2" 
              rows={5}
              value={scanDetails.urls}
              onChange={(e) => setScanDetails({ ...scanDetails, urls: e.target.value })}
            ></textarea>
            <h4 className="text-lg font-semibold mt-6 mb-4">Protocol settings</h4>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input 
                  type="radio" 
                  name="protocol" 
                  value="http-https" 
                  checked={scanDetails.protocol === "http-https"}
                  onChange={(e) => setScanDetails({ ...scanDetails, protocol: e.target.value })}
                />
                Scan using HTTP & HTTPS
              </label>
              <label className="flex items-center gap-2">
                <input 
                  type="radio" 
                  name="protocol" 
                  value="specified" 
                  checked={scanDetails.protocol === "specified"}
                  onChange={(e) => setScanDetails({ ...scanDetails, protocol: e.target.value })}
                />
                Scan using my specified protocols
              </label>
            </div>
            <h4 className="text-lg font-semibold mt-6 mb-4">Advanced scan parameters</h4>
            <label className="flex items-center gap-2">
              <input 
                type="checkbox" 
                checked={scanDetails.isolated}
                onChange={(e) => setScanDetails({ ...scanDetails, isolated: e.target.checked })}
              />
              Run isolated scan
            </label>
          </div>
        );
      case "scan-configuration":
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">Scan configuration</h3>
            <p className="text-sm text-gray-400 mb-6">Click Scan to start the scan using the default configuration. Alternatively, select one or more custom scan configurations. Telos applies any selected custom scan configurations in order, enabling you to fine-tune your scan.</p>
            <div className="flex gap-4 mb-6">
              <label className="flex items-center gap-2">
                <input 
                  type="radio" 
                  name="config-type" 
                  value="preset" 
                  checked={scanConfig.type === "preset"}
                  onChange={(e) => setScanConfig({ ...scanConfig, type: e.target.value })}
                />
                Use a preset scan mode
              </label>
              <label className="flex items-center gap-2">
                <input 
                  type="radio" 
                  name="config-type" 
                  value="custom" 
                  checked={scanConfig.type === "custom"}
                  onChange={(e) => setScanConfig({ ...scanConfig, type: e.target.value })}
                />
                Use a custom configuration
              </label>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div 
                className={`p-4 border rounded-lg cursor-pointer ${scanConfig.preset === 'lightweight' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700'}`}
                onClick={() => setScanConfig({ ...scanConfig, preset: 'lightweight' })}
              >
                <h4 className="font-semibold">Lightweight</h4>
                <p className="text-sm text-gray-400 mt-2">Gain fast feedback on a site's security - for when speed is a priority. Lightweight mode will complete within 15 minutes.</p>
              </div>
              <div 
                className={`p-4 border rounded-lg cursor-pointer ${scanConfig.preset === 'fast' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700'}`}
                onClick={() => setScanConfig({ ...scanConfig, preset: 'fast' })}
              >
                <h4 className="font-semibold">Fast</h4>
                <p className="text-sm text-gray-400 mt-2">More thorough than a Lightweight scan, but still biased towards speed. Fast scans will generally complete within one hour.</p>
              </div>
              <div 
                className={`p-4 border rounded-lg cursor-pointer ${scanConfig.preset === 'balanced' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700'}`}
                onClick={() => setScanConfig({ ...scanConfig, preset: 'balanced' })}
              >
                <h4 className="font-semibold">Balanced</h4>
                <p className="text-sm text-gray-400 mt-2">Provides a balance between coverage and speed. You will typically see the results of a Balanced scan within a few hours.</p>
              </div>
              <div 
                className={`p-4 border rounded-lg cursor-pointer ${scanConfig.preset === 'deep' ? 'border-orange-500 bg-orange-500/10' : 'border-gray-700'}`}
                onClick={() => setScanConfig({ ...scanConfig, preset: 'deep' })}
              >
                <h4 className="font-semibold">Deep</h4>
                <p className="text-sm text-gray-400 mt-2">Achieve greater coverage and gain a better understanding of a site's security posture. Scanning time depends heavily on the target site's size and complexity.</p>
              </div>
            </div>
            <label className="flex items-center gap-2 mt-6">
              <input 
                type="checkbox" 
                checked={scanConfig.remember}
                onChange={(e) => setScanConfig({ ...scanConfig, remember: e.target.checked })}
              />
              Remember my choice for future scans
            </label>
          </div>
        );
      case "application-login":
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">Please choose a login type</h3>
            <p className="text-sm text-gray-400 mb-6">You can configure login credentials or use recorded login sequences.</p>
            <div className="flex gap-4 mb-6">
              <label className="flex items-center gap-2">
                <input 
                  type="radio" 
                  name="login-type" 
                  value="credentials" 
                  checked={appLogin.type === "credentials"}
                  onChange={(e) => setAppLogin({ ...appLogin, type: e.target.value })}
                />
                Use login credentials (username and password)
              </label>
              <label className="flex items-center gap-2">
                <input 
                  type="radio" 
                  name="login-type" 
                  value="sequences" 
                  checked={appLogin.type === "sequences"}
                  onChange={(e) => setAppLogin({ ...appLogin, type: e.target.value })}
                />
                Use recorded login sequences (record your login sequence using AI, or Telos's Chrome extension)
              </label>
            </div>
            <div className="border border-gray-700 rounded-lg">
              <div className="flex justify-between p-2 border-b border-gray-700">
                <div className="w-1/3">Label</div>
                <div className="w-1/3">Username</div>
                <div className="w-1/3">Password</div>
              </div>
              {appLogin.credentials.length > 0 ? (
                appLogin.credentials.map((cred, index) => (
                  <div key={index} className="grid grid-cols-3 p-2">
                    <div>{cred.label}</div>
                    <div>{cred.username}</div>
                    <div>{"*".repeat(cred.password?.length || 0)}</div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-gray-500">No items</div>
              )}
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Dialog open={showNewCredentialDialog} onOpenChange={setShowNewCredentialDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline">New...</Button>
                </DialogTrigger>
                <DialogContent className="bg-gray-800 border-gray-700">
                  <DialogHeader>
                    <DialogTitle>Add New Credential</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Label</label>
                      <input
                        type="text"
                        placeholder="e.g., Admin"
                        value={newCredential.label}
                        onChange={(e) => setNewCredential({ ...newCredential, label: e.target.value })}
                        className="w-full bg-gray-700 border-gray-600 rounded-md p-2"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Username</label>
                      <input
                        type="text"
                        placeholder="e.g., admin"
                        value={newCredential.username}
                        onChange={(e) => setNewCredential({ ...newCredential, username: e.target.value })}
                        className="w-full bg-gray-700 border-gray-600 rounded-md p-2"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Password</label>
                      <input
                        type="password"
                        placeholder="Password"
                        value={newCredential.password}
                        onChange={(e) => setNewCredential({ ...newCredential, password: e.target.value })}
                        className="w-full bg-gray-700 border-gray-600 rounded-md p-2"
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" onClick={() => setShowNewCredentialDialog(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleAddCredential}>Add</Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
              <Button variant="outline">Edit</Button>
              <Button variant="outline">Delete</Button>
            </div>
          </div>
        );
      case "resource-pool":
        return (
          <div>
            <h3 className="text-lg font-semibold mb-4">Resource pool</h3>
            <p className="text-sm text-gray-400 mb-6">Specify the resource pool in which the scan will be run. Resource pools are used to manage the usage of system resources across multiple tasks.</p>
            <div className="space-y-6">
              <div>
                <label className="flex items-center gap-2">
                  <input 
                    type="radio" 
                    name="pool-type" 
                    value="existing" 
                    checked={resourcePool.type === "existing"}
                    onChange={(e) => setResourcePool({ ...resourcePool, type: e.target.value })}
                  />
                  Use existing resource pool
                </label>
                <div className="border border-gray-700 rounded-lg mt-4">
                  <div className="grid grid-cols-6 p-2 border-b border-gray-700">
                    <div>Selected</div>
                    <div>Resource pool</div>
                    <div>Concurrent requests</div>
                    <div>Request delay</div>
                    <div>Random delay</div>
                    <div>Auto throttle</div>
                  </div>
                  <div className="grid grid-cols-6 p-2">
                    <input 
                      type="radio" 
                      name="pool" 
                      value="default"
                      checked={resourcePool.pool === "default"}
                      onChange={(e) => setResourcePool({ ...resourcePool, pool: e.target.value })}
                    />
                    <div>Default resource pool</div>
                    <div>10</div>
                    <div></div>
                    <div></div>
                    <div>Yes</div>
                  </div>
                </div>
              </div>
              <div>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="pool-type"
                    value="new"
                    checked={resourcePool.type === "new"}
                    onChange={(e) => setResourcePool({ ...resourcePool, type: e.target.value })}
                  />
                  Create new resource pool
                </label>
                {resourcePool.type === "new" && (
                  <div className="p-4 mt-2 space-y-4 border border-gray-700 rounded-lg">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Name</label>
                      <input
                        type="text"
                        placeholder="Custom resource pool 1"
                        className="w-full bg-gray-700 border-gray-600 rounded-md p-2"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Maximum concurrent requests</label>
                      <input type="text" className="w-24 bg-gray-700 border-gray-600 rounded-md p-2" />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Delay between requests</label>
                      <div className="flex items-center gap-2">
                        <input type="text" className="w-24 bg-gray-700 border-gray-600 rounded-md p-2" />
                        <span>milliseconds</span>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Automatic throttling</label>
                      <div className="space-y-2">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" />
                          <span>429</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" />
                          <span>503</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <input type="checkbox" />
                          <span>Other</span>
                        </label>
                        <input
                          type="text"
                          placeholder="CSV format (e.g. 504,505)"
                          className="w-full bg-gray-700 border-gray-600 rounded-md p-2"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      default:
        return <div>{steps[currentStep].name}</div>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[600px] bg-gray-800 text-white border-gray-700 flex p-0">
        <div className="w-1/4 bg-gray-900 p-6 flex flex-col">
          <h2 className="text-lg font-semibold mb-6">New scan</h2>
          <nav className="flex flex-col gap-2">
            {steps.map((step, index) => (
              <button
                key={step.id}
                onClick={() => setCurrentStep(index)}
                className={`flex items-center gap-3 p-2 rounded-md text-sm text-left ${
                  currentStep === index ? "bg-orange-500/10 text-orange-500" : "hover:bg-gray-700"
                }`}
              >
                <step.icon className="w-5 h-5" />
                {step.name}
              </button>
            ))}
          </nav>
        </div>
        <div className="w-3/4 flex flex-col">
          <DialogHeader className="p-6 border-b border-gray-700">
            <DialogTitle>{steps[currentStep].name}</DialogTitle>
          </DialogHeader>
          <div className="p-6 flex-1 overflow-y-auto">
            {renderStepContent()}
          </div>
          <div className="p-6 border-t border-gray-700 flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button variant="outline" onClick={handlePrevious} disabled={currentStep === 0}>Previous</Button>
            {currentStep < steps.length - 1 ? (
              <Button onClick={handleNext}>Next</Button>
            ) : (
              <Button onClick={() => onStartScan({
                type: scanType,
                details: scanDetails,
                config: scanConfig,
                login: appLogin,
                pool: resourcePool,
              })}>Start Scan</Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
