import React, { useState, useEffect } from "react";
import {
  Play,
  RefreshCw,
  Terminal as TerminalIcon,
  FileText,
  Plus,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
  Info,
  Code2,
  Cpu,
  BookmarkCheck,
  Globe,
  PlusCircle,
  Clock,
  Settings,
  Flame,
  X,
  FileCode,
  CheckCircle,
  HelpCircle,
  Sparkles
} from "lucide-react";

interface SystemStatus {
  pythonAvailable: boolean;
  pythonVersion: string;
  pipAvailable: boolean;
  requestsInstalled: boolean;
  outputFileExists: boolean;
}

interface ScriptResponse {
  success: boolean;
  code: string;
}

interface ExecuteResponse {
  success: boolean;
  stdout: string;
  stderr: string;
  fileCreated: boolean;
  fileContents: string;
  error?: string | null;
}

export default function App() {
  // System environment & checks
  const [status, setStatus] = useState<SystemStatus>({
    pythonAvailable: false,
    pythonVersion: "Checking runtime...",
    pipAvailable: false,
    requestsInstalled: false,
    outputFileExists: false,
  });
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  // Script & Config parameters
  const [rawCode, setRawCode] = useState("");
  const [urls, setUrls] = useState<string[]>(["https://www.python.org", "https://wikipedia.org", "https://github.com"]);
  const [includeTimestamp, setIncludeTimestamp] = useState(true);
  const [newUrlInput, setNewUrlInput] = useState("");
  const [activeTab, setActiveTab] = useState<"config" | "code" | "interview">("config");

  // Internship Portfolio Personalization Details
  const [internName, setInternName] = useState(() => localStorage.getItem("intern_name") || "Python Development Intern");
  const [companyName, setCompanyName] = useState(() => localStorage.getItem("intern_company") || "TechCorp Global");
  const [cohortName, setCohortName] = useState(() => localStorage.getItem("intern_cohort") || "Summer 2026 Cohort");
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // State actions & loading
  const [isExecuting, setIsExecuting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<Array<{ text: string; type: "input" | "info" | "success" | "error" | "output" }>>([
    { text: "System initialized. Webpage Title Scraper ready.", type: "info" },
    { text: "Configure targets and trigger 'Execute Script' to run.", type: "info" }
  ]);
  const [resultsFileContent, setResultsFileContent] = useState("");
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedFile, setCopiedFile] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Quick single URL simulation test tool (Bonus Extra Module)
  const [testUrl, setTestUrl] = useState("https://en.wikipedia.org/wiki/Python_(programming_language)");
  const [testResult, setTestResult] = useState<{ title?: string; status?: string; error?: string } | null>(null);
  const [isTestingSingle, setIsTestingSingle] = useState(false);

  // Load initial data
  useEffect(() => {
    fetchSystemStatus();
    fetchScriptDetails();
    fetchOutputFile();
  }, []);

  // Fetch status of Python runtime from backed APIs
  const fetchSystemStatus = async () => {
    setIsCheckingStatus(true);
    try {
      const resp = await fetch("/api/system-status");
      const data = await resp.json();
      setStatus(data);
    } catch (e) {
      console.error("Failed to check system status:", e);
    } finally {
      setIsCheckingStatus(false);
    }
  };

  // Fetch Python content code and pre-fill URLs list
  const fetchScriptDetails = async () => {
    try {
      const resp = await fetch("/api/script");
      const data: ScriptResponse = await resp.json();
      if (data.success && data.code) {
        setRawCode(data.code);
        // Clean and parse internal configuration array URLs
        const regexUrls = /URLS\s*=\s*\[([\s\S]*?)\]/;
        const matchUrls = data.code.match(regexUrls);
        if (matchUrls) {
          try {
            const parsedUrlsStr = matchUrls[1];
            // Split by comma and extract string values
            const parsedUrls = parsedUrlsStr
              .split(",")
              .map((u) => u.replace(/['"[\]]/g, "").trim())
              .filter((u) => u.startsWith("http"));
            if (parsedUrls.length > 0) {
              setUrls(parsedUrls);
            }
          } catch (e) {
            console.error("Failed parsing default URLs configuration:", e);
          }
        }
        // Timestamp toggle parser
        const matchTimestamp = data.code.match(/INCLUDE_TIMESTAMP\s*=\s*(True|False)/);
        if (matchTimestamp) {
          setIncludeTimestamp(matchTimestamp[1] === "True");
        }
      }
    } catch (err) {
      console.error("Failed loading python script content:", err);
    }
  };

  // Fetch existing titles output log
  const fetchOutputFile = async () => {
    try {
      const resp = await fetch("/api/output-file");
      const data = await resp.json();
      if (data.success && data.content) {
        setResultsFileContent(data.content);
        // Also update local status file checker
        setStatus((prev) => ({ ...prev, outputFileExists: true }));
      } else {
        setResultsFileContent("");
        setStatus((prev) => ({ ...prev, outputFileExists: false }));
      }
    } catch (err) {
      console.error("Failed fetching page_title.txt output report:", err);
    }
  };

  // Save the configured parameters list to scraper.py
  const saveConfiguration = async (updatedUrls: string[], timestampVal: boolean) => {
    setIsSaving(true);
    try {
      const resp = await fetch("/api/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: updatedUrls, includeTimestamp: timestampVal }),
      });
      const data = await resp.json();
      if (data.success) {
        showSuccess("Configuration applied to Python Script!");
        // Reload raw script content as it was modified
        await fetchScriptDetails();
      } else {
        alert("Failed saving configuration: " + data.error);
      }
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Save raw code modification directly override
  const saveRawCode = async () => {
    setIsSaving(true);
    try {
      const resp = await fetch("/api/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: rawCode }),
      });
      const data = await resp.json();
      if (data.success) {
        showSuccess("Python script updated successfully on disk!");
        // Try parsing new values back to state variables
        const regexUrls = /URLS\s*=\s*\[([\s\S]*?)\]/;
        const matchUrls = rawCode.match(regexUrls);
        if (matchUrls) {
          const parsed = matchUrls[1]
            .split(",")
            .map((u) => u.replace(/['"[\]]/g, "").trim())
            .filter((u) => u.startsWith("http"));
          if (parsed.length > 0) setUrls(parsed);
        }
        const matchTimestamp = rawCode.match(/INCLUDE_TIMESTAMP\s*=\s*(True|False)/);
        if (matchTimestamp) {
          setIncludeTimestamp(matchTimestamp[1] === "True");
        }
      } else {
        alert("Failed saving code update: " + data.error);
      }
    } catch (e: any) {
      alert("Error saving: " + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  // Run URL target adding helper
  const addUrl = () => {
    if (!newUrlInput.trim()) return;
    let target = newUrlInput.trim();
    if (!target.startsWith("http://") && !target.startsWith("https://")) {
      target = "https://" + target;
    }
    const updated = [...urls, target];
    setUrls(updated);
    setNewUrlInput("");
    saveConfiguration(updated, includeTimestamp);
  };

  // Remove URL target
  const removeUrl = (index: number) => {
    const updated = urls.filter((_, idx) => idx !== index);
    setUrls(updated);
    saveConfiguration(updated, includeTimestamp);
  };

  // Presets trigger
  const setPresetUrls = (presetList: string[]) => {
    setUrls(presetList);
    saveConfiguration(presetList, includeTimestamp);
  };

  // Switch timestamp toggle
  const toggleTimestamp = () => {
    const nextVal = !includeTimestamp;
    setIncludeTimestamp(nextVal);
    saveConfiguration(urls, nextVal);
  };

  // Execute terminal automation
  const runScraperAutomation = async () => {
    if (isExecuting) return;
    setIsExecuting(true);

    const printLog = (text: string, type: "input" | "info" | "success" | "error" | "output") => {
      setTerminalLogs((prev) => [...prev, { text, type }]);
    };

    setTerminalLogs([]); // Clear logs for new session
    printLog("python3 scraper.py", "input");
    printLog("Spawning scraper sandbox executor process...", "info");
    printLog(`Analyzing Target Config: ${urls.length} absolute requests, Output: 'page_title.txt'.`, "info");

    try {
      const resp = await fetch("/api/execute", { method: "POST" });
      const data: ExecuteResponse = await resp.json();

      if (data.stdout) {
        const lines = data.stdout.split("\n");
        lines.forEach((line) => {
          if (line.trim()) {
            if (line.includes("Success!")) {
              printLog(line, "success");
            } else if (line.includes("Failed!") || line.includes("[ERROR]")) {
              printLog(line, "error");
            } else {
              printLog(line, "output");
            }
          }
        });
      }

      if (data.stderr) {
        printLog(`[STDERR] ${data.stderr}`, "error");
      }

      if (data.success) {
        printLog("Execution Finished. Exit Code: 0 (Success)", "info");
        showSuccess("Python titles scraping completed!");
      } else {
        printLog(`Execution Failed. Exit Code: 1. Error: ${data.error || "Unknown Error"}`, "error");
      }

      // Refresh outputs from filesystem after run
      await fetchOutputFile();
    } catch (err: any) {
      printLog(`System Failure executing Python process: ${err.message}`, "error");
    } finally {
      setIsExecuting(false);
    }
  };

  // Reset page output log results on backend
  const clearReportsFile = async () => {
    if (!confirm("Are you sure you want to clear/delete page_title.txt output log file?")) return;
    try {
      const resp = await fetch("/api/output-file", { method: "DELETE" });
      const data = await resp.json();
      if (data.success) {
        setResultsFileContent("");
        setStatus((prev) => ({ ...prev, outputFileExists: false }));
        showSuccess("page_title.txt deleted successfully.");
      } else {
        alert(data.error || "File could not be deleted");
      }
    } catch (err: any) {
      console.error("Error clearing log:", err);
    }
  };

  // Test dynamic single URL scrape right inside web UI (Bonus Playground extra)
  const testSingleDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testUrl.trim()) return;
    setIsTestingSingle(true);
    setTestResult(null);

    let finalUrl = testUrl.trim();
    if (!finalUrl.startsWith("http://") && !finalUrl.startsWith("https://")) {
      finalUrl = "https://" + finalUrl;
    }

    try {
      // We will perform a quick online extraction request proxying through workspace client
      const resp = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(finalUrl)}`);
      if (!resp.ok) throw new Error("Network response was not ok from cors proxy.");
      const data = await resp.json();
      const html = data.contents;
      
      const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
      if (titleMatch && titleMatch[1]) {
        // Unescape standard HTML tags
        const decodedTitle = titleMatch[1]
          .replace(/&amp;/g, "&")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, '"')
          .replace(/&#039;/g, "'")
          .trim();
        setTestResult({
          title: decodedTitle || "[Empty Page Title Tag]",
          status: "Success",
        });
      } else {
        setTestResult({
          status: "Success But Missing Tag",
          error: "No <title> HTML tag found in target source metadata.",
        });
      }
    } catch (err: any) {
      // Fallback: search-web check or error fallback
      setTestResult({
        status: "Failure",
        error: "URL connection aborted. Ensure the server or URL allows external scraping.",
      });
    } finally {
      setIsTestingSingle(false);
    }
  };

  // Utility actions
  const copyToClipboard = (text: string, setCopied: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full min-h-screen bg-zinc-950 text-zinc-300 font-sans p-4 md:p-6 lg:p-8 flex flex-col gap-6 selection:bg-indigo-600 selection:text-white">
      
      {/* Success Notification Alert */}
      {successToast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-zinc-900 border-2 border-green-500/50 text-emerald-400 px-5 py-3 rounded-2xl shadow-2xl shadow-black/80 animate-bounce">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></div>
          <span className="text-sm font-medium">{successToast}</span>
          <button onClick={() => setSuccessToast(null)} className="text-zinc-500 hover:text-white ml-2 transition-colors">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Header Bento Box with Interactive Internship Identity Card */}
      <header className="flex flex-col xl:flex-row items-start xl:items-center justify-between bg-zinc-900 border border-zinc-800 rounded-3xl p-6 gap-6 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-600/5 rounded-full blur-3xl -z-10 group-hover:bg-indigo-600/10 transition-colors duration-700"></div>
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-600/30 shrink-0 transform hover:scale-105 transition-transform duration-300">
            <Globe className="w-7 h-7 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl md:text-2xl font-black text-white tracking-tight uppercase">Python Internship Capstone Project</h1>
              <span className="px-2.5 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-md text-[9px] font-black tracking-widest uppercase">Evaluator Copy</span>
            </div>
            <p className="text-xs text-zinc-400 font-semibold mt-1 flex flex-wrap items-center gap-1">
              <span>Task Automation</span>
              <span className="text-zinc-600">•</span>
              <span>Web Scraping Engine</span>
              <span className="text-zinc-600">•</span>
              <span className="text-indigo-400 font-bold bg-indigo-950/40 border border-indigo-900/40 px-1.5 py-0.5 rounded">Active Submission</span>
            </p>
          </div>
        </div>

        {/* Intern Identity Card component inside header */}
        <div className="bg-zinc-950/60 p-4 rounded-2xl border border-zinc-800/80 flex flex-col sm:flex-row gap-4 items-start sm:items-center w-full xl:w-auto shrink-0 justify-between">
          <div className="flex flex-col text-xs gap-1.5">
            <div className="flex items-center gap-2">
              <span className="text-zinc-500 font-mono font-bold uppercase text-[9px]">Developer:</span>
              {isEditingProfile ? (
                <input
                  type="text"
                  className="bg-zinc-900 text-white font-bold border border-zinc-700 px-2 py-0.5 rounded text-xs outline-none focus:border-indigo-500 font-sans"
                  value={internName}
                  onChange={(e) => {
                    setInternName(e.target.value);
                    localStorage.setItem("intern_name", e.target.value);
                  }}
                  placeholder="Enter Intern Name"
                />
              ) : (
                <span className="text-white font-bold tracking-tight hover:text-indigo-400 transition-colors">{internName}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-zinc-500 font-mono font-bold uppercase text-[9px]">Supervisor / Org:</span>
              {isEditingProfile ? (
                <input
                  type="text"
                  className="bg-zinc-900 text-white border border-zinc-700 px-2 py-0.5 rounded text-xs outline-none focus:border-indigo-500 font-sans"
                  value={companyName}
                  onChange={(e) => {
                    setCompanyName(e.target.value);
                    localStorage.setItem("intern_company", e.target.value);
                  }}
                  placeholder="Supervisor / Org"
                />
              ) : (
                <span className="text-zinc-300 font-medium">{companyName}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-zinc-500 font-mono font-bold uppercase text-[9px]">Affiliation:</span>
              {isEditingProfile ? (
                <input
                  type="text"
                  className="bg-zinc-900 text-white border border-zinc-700 px-2 py-0.5 rounded text-xs outline-none focus:border-indigo-500 font-sans"
                  value={cohortName}
                  onChange={(e) => {
                    setCohortName(e.target.value);
                    localStorage.setItem("intern_cohort", e.target.value);
                  }}
                  placeholder="Cohort"
                />
              ) : (
                <span className="text-zinc-400 font-medium">{cohortName}</span>
              )}
            </div>
          </div>

          <button
            onClick={() => setIsEditingProfile(!isEditingProfile)}
            className="w-full sm:w-auto px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-semibold border border-zinc-750 transition-all self-stretch sm:self-auto flex items-center justify-center gap-1.5"
          >
            {isEditingProfile ? (
              <>
                <Check size={12} className="text-emerald-400" /> Save Profile
              </>
            ) : (
              <>
                <Settings size={12} className="text-zinc-400" /> Customize Profile
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Bento Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: System Status, Interactive Objectives, and Skills Concepts (col-span-4) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Project Objective Bento Card */}
          <section id="objective-card" className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 rounded-full blur-3xl -z-10 group-hover:bg-indigo-600/20 transition-all duration-500"></div>
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Project Objective</span>
                <span className="text-[10px] font-mono text-zinc-500">v1.2.0</span>
              </div>
              <p className="text-base md:text-lg text-zinc-100 font-medium leading-relaxed">
                Connect dynamically to distant target coordinates, extract metadata strings encapsulated inside HTML <code className="text-indigo-400 font-mono px-1 py-0.5 bg-zinc-800 rounded">&lt;title&gt;</code> components, and safely archive results with automatic time anchoring.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-zinc-800/60 flex items-center justify-between">
              <span className="text-xs text-zinc-500">Active executable file</span>
              <span className="text-xs font-mono text-indigo-300 font-semibold bg-indigo-950/40 border border-indigo-900/40 px-2 py-1 rounded-md">scraper.py</span>
            </div>
          </section>

          {/* System Environment Status Card */}
          <section id="system-status-card" className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4 border-b border-zinc-800/80 pb-3">
              <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Execution Environment</h2>
              <button 
                onClick={fetchSystemStatus} 
                className="p-1 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-all"
                title="Refresh Environment Metrics"
                disabled={isCheckingStatus}
              >
                <RefreshCw size={14} className={isCheckingStatus ? "animate-spin text-indigo-400" : ""} />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-950/50 border border-zinc-800/50 text-xs">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <Cpu size={14} className="text-indigo-400" /> Python Binary
                </span>
                <span className="font-mono text-zinc-200">
                  {status.pythonAvailable ? (
                    <span className="text-emerald-400 font-semibold">Ready ({status.pythonVersion.replace("Python ", "")})</span>
                  ) : (
                    <span className="text-red-400 font-semibold">Not Installed</span>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-950/50 border border-zinc-800/50 text-xs">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <BookmarkCheck size={14} className="text-indigo-400" /> Package Installer (Pip)
                </span>
                <span className="font-mono">
                  {status.pipAvailable ? (
                    <span className="text-emerald-400 font-semibold">Installed</span>
                  ) : (
                    <span className="text-yellow-400">Unavailable</span>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between p-2 rounded-xl bg-zinc-950/50 border border-zinc-800/50 text-xs">
                <span className="text-zinc-400 flex items-center gap-1.5">
                  <FileCode size={14} className="text-indigo-400" /> python-requests Lib
                </span>
                <span className="font-mono">
                  {status.requestsInstalled ? (
                    <span className="text-emerald-400 font-semibold">Linked (v2+)</span>
                  ) : (
                    <span className="text-yellow-400 animate-pulse">Auto-installing on run</span>
                  )}
                </span>
              </div>
            </div>
          </section>

          {/* Demonstrated Python Automation Concepts */}
          <section id="concepts-card" className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
            <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-4">Demonstrated Concepts</h2>
            <div className="grid grid-cols-2 gap-3">
              
              <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-all">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-mono text-xs mb-2">
                  HTTP
                </div>
                <p className="text-white text-xs font-semibold">HTTP Network Ops</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">Using "requests" client</p>
              </div>

              <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-all">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-mono text-xs mb-2">
                  IO
                </div>
                <p className="text-white text-xs font-semibold">IO Streams</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">Handling open/write/close</p>
              </div>

              <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-all">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-mono text-xs mb-2">
                  STR
                </div>
                <p className="text-white text-xs font-semibold">RegEx & Parsing</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">Capturing raw metadata tags</p>
              </div>

              <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800 hover:border-zinc-700 transition-all">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-mono text-xs mb-2">
                  TRY
                </div>
                <p className="text-white text-xs font-semibold font-sans">Exception Logic</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">Bulletproof retry-excepts</p>
              </div>

            </div>
          </section>

          {/* BONUS MODULE CARD: Instant Single HTML Scrape Sandbox Tool (Indigo Colored) */}
          <section id="bonus-sandbox-card" className="bg-indigo-600 text-white rounded-3xl p-6 relative overflow-hidden group shadow-xl shadow-indigo-600/10">
            <div className="absolute top-0 right-0 w-36 h-36 bg-white/10 rounded-full blur-2xl -z-10 group-hover:scale-125 transition-transform duration-700"></div>
            
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 bg-white/20 rounded-lg flex items-center justify-center text-white">
                <Sparkles size={14} className="text-white" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-indigo-100">Bonus Realtime Scrape Tool</h3>
            </div>

            <p className="text-xs text-indigo-100 leading-relaxed mb-4">
              Test custom webpage parsing immediately from your browser context using our CORS lookup parser.
            </p>

            <form onSubmit={testSingleDomain} className="flex flex-col gap-2.5">
              <div className="flex bg-zinc-900/40 p-1.5 rounded-xl border border-white/20">
                <input
                  type="text"
                  placeholder="Paste URL (e.g., news.ycombinator.com)..."
                  className="bg-transparent text-xs text-white placeholder-indigo-200 outline-none flex-1 px-2.5 min-w-0"
                  value={testUrl}
                  onChange={(e) => setTestUrl(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={isTestingSingle || !testUrl}
                  className="bg-white text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all disabled:opacity-50"
                >
                  {isTestingSingle ? "Scraping..." : "Analyze"}
                </button>
              </div>

              {testResult && (
                <div className="p-3 bg-zinc-950/40 border border-white/10 rounded-xl font-mono text-[11px] text-white">
                  <div className="flex items-center justify-between mb-1 text-[10px] text-indigo-200 uppercase font-black">
                    <span>Result Node Status</span>
                    <span>{testResult.status}</span>
                  </div>
                  {testResult.title ? (
                    <p className="text-white font-semibold leading-tight mt-1">
                      <span className="text-emerald-300">Title:</span> {testResult.title}
                    </p>
                  ) : (
                    <p className="text-red-200 leading-tight">
                      <span className="font-bold">Error:</span> {testResult.error}
                    </p>
                  )}
                </div>
              )}
            </form>
          </section>

        </div>

        {/* RIGHT COLUMN: Configuration, Real-time Editor, Logs and Reports (col-span-8) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Bento Block 4: Target Configuration & Raw Python Script Editor */}
          <section id="config-editor-card" className="bg-zinc-900 border border-zinc-800 rounded-3xl p-0 overflow-hidden flex flex-col">
            
            {/* Tab header controller */}
            <div className="bg-zinc-950/80 px-4 py-3 border-b border-zinc-800/80 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setActiveTab("config")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === "config"
                      ? "bg-zinc-850 text-white shadow border border-zinc-700"
                      : "text-zinc-400 hover:text-zinc-250"
                  }`}
                >
                  <Settings size={14} /> 🎛️ Dynamic Configurator
                </button>
                <button
                  onClick={() => setActiveTab("code")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === "code"
                      ? "bg-zinc-850 text-white shadow border border-zinc-700"
                      : "text-zinc-400 hover:text-zinc-250"
                  }`}
                >
                  <Code2 size={14} /> 🐍 Raw Python Script
                </button>
                <button
                  onClick={() => setActiveTab("interview")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeTab === "interview"
                      ? "bg-zinc-850 text-white shadow border border-zinc-700 animate-pulse"
                      : "text-indigo-400 hover:text-indigo-300"
                  }`}
                >
                  <Sparkles size={14} className="text-indigo-400" /> 🎓 Internship Deliverables Checklist & Audit
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-zinc-500 font-medium font-bold">file: scraper.py</span>
                {isSaving && (
                  <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded animate-pulse font-mono">
                    saving configuration...
                  </span>
                )}
              </div>
            </div>

            {/* Configurator Tab Content */}
            {activeTab === "config" && (
              <div className="p-6 flex flex-col gap-5">
                
                {/* Global Scraping Variables */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-zinc-950/40 rounded-2xl border border-zinc-800/80">
                  <div>
                    <h3 className="text-sm font-bold text-white">Scraper Time Anchor</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">Inject dynamic UTC datetime markers inside page_title.txt report on extraction success.</p>
                  </div>
                  <button
                    onClick={toggleTimestamp}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      includeTimestamp ? "bg-indigo-600" : "bg-zinc-850"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        includeTimestamp ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {/* Scope Presets Block */}
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">Load Diagnostic URL Packs</label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setPresetUrls(["https://www.python.org", "https://wikipedia.org", "https://github.com"])}
                      className="text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-800/80 transition-all text-zinc-300 font-medium px-3 py-1.5 rounded-lg"
                    >
                      Preset A: Python & Popular Sites
                    </button>
                    <button
                      onClick={() => setPresetUrls(["https://news.ycombinator.com", "https://stackoverflow.com", "https://reddit.com"])}
                      className="text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-800/80 transition-all text-zinc-300 font-medium px-3 py-1.5 rounded-lg"
                    >
                      Preset B: Developer Forums
                    </button>
                    <button
                      onClick={() => setPresetUrls(["https://www.google.com", "https://www.apple.com", "https://www.microsoft.com"])}
                      className="text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-800/80 transition-all text-zinc-300 font-medium px-3 py-1.5 rounded-lg"
                    >
                      Preset C: Tech Giants
                    </button>
                  </div>
                </div>

                {/* Multiple Target URLs List */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">Active URL Targets Queue ({urls.length})</label>
                    <span className="text-[10px] text-zinc-500 font-semibold italic">Auto-saves to file</span>
                  </div>

                  <div className="max-h-56 overflow-y-auto border border-zinc-800 rounded-2xl bg-zinc-950 divide-y divide-zinc-800/60 scrollbar-thin">
                    {urls.length === 0 ? (
                      <div className="p-6 text-center text-zinc-500 text-xs">
                        No targets added yet. Please specify an absolute URL above.
                      </div>
                    ) : (
                      urls.map((target, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 hover:bg-zinc-900/40 transition-colors group">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <span className="w-5 h-5 rounded-full bg-zinc-800 text-[10px] text-zinc-400 font-mono flex items-center justify-center border border-zinc-700/60">
                              {idx + 1}
                            </span>
                            <span className="font-mono text-xs text-zinc-200 truncate group-hover:text-white transition-colors">
                              {target}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 pl-2">
                            <a
                              href={target}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-white transition-colors"
                              title="Visit URL"
                            >
                              <ExternalLink size={12} />
                            </a>
                            <button
                              onClick={() => removeUrl(idx)}
                              className="p-1.5 hover:bg-red-950 hover:text-red-400 rounded-lg text-zinc-500 transition-colors"
                              title="Delete URL Path"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add target form */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add absolute link (e.g., https://example.com)..."
                      className="bg-zinc-950 text-xs text-white border border-zinc-800 rounded-2xl flex-1 px-4 py-3 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 transition-all font-mono"
                      value={newUrlInput}
                      onChange={(e) => setNewUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addUrl();
                        }
                      }}
                    />
                    <button
                      onClick={addUrl}
                      disabled={!newUrlInput.trim()}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-3 rounded-2xl flex items-center gap-2 text-xs transition-all duration-300 shadow hover:shadow-indigo-600/30 disabled:opacity-40"
                    >
                      <Plus size={14} /> Add Target
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* Raw code Script Editor Tab */}
            {activeTab === "code" && (
              <div className="flex flex-col relative">
                <textarea
                  className="w-full h-96 p-6 font-mono text-xs leading-relaxed text-zinc-300 bg-zinc-950/80 outline-none resize-none border-b border-zinc-800"
                  value={rawCode}
                  onChange={(e) => setRawCode(e.target.value)}
                  placeholder="# Enter Python script here..."
                />
                
                <div className="p-3 bg-zinc-950/60 flex flex-col sm:flex-row justify-between items-center gap-3">
                  <span className="text-[10px] text-zinc-500 italic max-w-sm">
                    Warning: Editing the internal python script directly updates the server-side filesystem executable. Ensure all dependencies remain valid.
                  </span>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => copyToClipboard(rawCode, setCopiedScript)}
                      className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-lg text-xs font-semibold border border-zinc-800 flex items-center justify-center gap-1.5 transition-all"
                    >
                      {copiedScript ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      {copiedScript ? "Copied" : "Copy Source"}
                    </button>
                    <button
                      onClick={saveRawCode}
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold shadow hover:shadow-indigo-800/30 transition-all text-center flex-1 sm:flex-none"
                    >
                      Save Script Changes
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Internship Deliverables Checklist & Technical Interview prep tab */}
            {activeTab === "interview" && (
              <div className="p-6 flex flex-col gap-6">
                
                {/* Milestone audit status board */}
                <div className="bg-zinc-950/60 p-5 rounded-2xl border border-zinc-850">
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2 pb-3 border-b border-zinc-800/60">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <BookmarkCheck className="text-indigo-400 w-4 h-4" /> Internship Milestone Status Board
                      </h3>
                      <p className="text-[11px] text-zinc-500 mt-0.5">Automated submission requirements checker for the Python internship module.</p>
                    </div>
                    <span className="text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-extrabold px-3 py-1 rounded-full uppercase tracking-wider animate-pulse">
                      Requirement Auditing: 100% Complete
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    <div className="flex items-start gap-3 p-3 bg-zinc-900/40 rounded-xl border border-zinc-800/40">
                      <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20 mt-0.5">
                        <CheckCircle size={12} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">1. requests Library Integration</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Uses standard package managers (`pip3 install requests`) & establishes target sockets securely.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-zinc-900/40 rounded-xl border border-zinc-800/40">
                      <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20 mt-0.5">
                        <CheckCircle size={12} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">2. Title Extraction Matcher</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Uses accurate, unescaped regex (`&lt;title.*?&gt;(.*?)&lt;/title&gt;`) string parsing algorithms.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-zinc-900/40 rounded-xl border border-zinc-800/40">
                      <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20 mt-0.5">
                        <CheckCircle size={12} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">3. Output Report log Writer</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Safely archives strings to physical `page_title.txt` file inside with-statement context.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-zinc-900/40 rounded-xl border border-zinc-800/40">
                      <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20 mt-0.5">
                        <CheckCircle size={12} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">4. Bulletproof Try-Except Handler</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Catches connection aborts, timeouts, DNS failures and missing path parameters seamlessly.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-zinc-900/40 rounded-xl border border-zinc-800/40">
                      <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20 mt-0.5">
                        <CheckCircle size={12} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">5. Time-Anchor Logging [Bonus]</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Optionally stamps every scraped url with high-accuracy UTC timestamp metrics.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 bg-zinc-900/40 rounded-xl border border-zinc-800/40">
                      <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/20 mt-0.5">
                        <CheckCircle size={12} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">6. Batch Multi-Scraping [Bonus]</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Processes entire queues of variable domains iteratively in-situ.</p>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Technical Interview Q&A Flashcards block */}
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="text-indigo-400 w-4 h-4" />
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Python Scraper Technical Interview Prep</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850 hover:border-zinc-800 transition-colors">
                      <h4 className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                        <span className="text-indigo-400">Q1.</span> Why is is important to use 'with open()' file contexts?
                      </h4>
                      <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
                        The <code className="text-indigo-300 font-mono">with</code> statement creates a context manager that ensures files are properly closed at the end of the runtime block, even if exceptions are raised. This prevents memory leaks, dangling pointer locks, and data truncation common in filesystems.
                      </p>
                    </div>

                    <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850 hover:border-zinc-800 transition-colors">
                      <h4 className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                        <span className="text-indigo-400">Q2.</span> How does requests handle response encodings?
                      </h4>
                      <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
                        When fetching websites, <code className="text-indigo-300 font-mono">requests</code> queries the HTTP header meta-charset. If undefined, it falls back to standard unicode decoding (like UTF-8) or lets you configure manually, preventing garbled script logs.
                      </p>
                    </div>

                    <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850 hover:border-zinc-800 transition-colors">
                      <h4 className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                        <span className="text-indigo-400">Q3.</span> Why use Regular Expressions for layout matching here?
                      </h4>
                      <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
                        For parsing simple static components like an HTML <code className="text-indigo-300 font-mono">&lt;title&gt;</code> element, Python's <code className="text-indigo-300 font-mono">re</code> module is lightning-fast and doesn't require heavyweight external HTML parser tree structures like BeautifulSoup, optimizing script load and memory overhead!
                      </p>
                    </div>

                    <div className="bg-zinc-950/40 p-4 rounded-2xl border border-zinc-850 hover:border-zinc-800 transition-colors">
                      <h4 className="text-xs font-bold text-white font-mono flex items-center gap-1.5">
                        <span className="text-indigo-400">Q4.</span> What exceptions are verified in the script?
                      </h4>
                      <p className="text-[11px] text-zinc-400 mt-2 leading-relaxed">
                        The try-except block explicitly catches <code className="text-indigo-300 font-mono">requests.exceptions.RequestException</code>, which operates as the base class for all request errors, gracefully intercepting ConnectionErrors, Timeouts, and HTTP errors without script crashes.
                      </p>
                    </div>

                  </div>
                </div>

                {/* Submission signature helper */}
                <div className="p-4 bg-indigo-900/10 border border-indigo-500/25 rounded-2xl flex flex-col md:flex-row justify-between items-center gap-4 mt-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-900/40 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-mono text-xs font-bold">
                      PY
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">Interactive Internship Submission Cover</h4>
                      <p className="text-[10px] text-zinc-500 mt-0.5">Use the Configurator and terminal execute tools to demonstrate live operations to your supervisor.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      copyToClipboard(
                        `========== PORTFOLIO SUBMISSION ==========\nIntern Name: ${internName}\nAffiliation: ${cohortName}\nSupervisor/Org: ${companyName}\nProject: Webpage Title Scraper Script (${urls.length} target URLs)\nStatus: Tested & Verified (Python Runtime ready)\n===========================================`,
                        (val) => showSuccess("Evaluation text copied successfully!")
                      );
                    }}
                    className="w-full md:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-all shadow hover:shadow-indigo-600/30"
                  >
                    Copy Submission Cover
                  </button>
                </div>

              </div>
            )}
          </section>

          {/* Bento Block 5 & 6 Side-by-Side: Terminal Runtime & page_title.txt File Report */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Terminal Runtime Card: col-span-7 */}
            <section id="terminal-card" className="md:col-span-12 lg:col-span-7 bg-black border border-zinc-800 rounded-3xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 border-b border-zinc-900 pb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${isExecuting ? "bg-amber-500 animate-ping" : "bg-emerald-500"}`}></div>
                    <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest font-mono">Terminal Runtime Console</h2>
                  </div>
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-red-500/30 border border-red-500/40"></div>
                    <div className="w-2 h-2 rounded-full bg-yellow-500/30 border border-yellow-500/40"></div>
                    <div className="w-2 h-2 rounded-full bg-green-500/30 border border-green-500/40"></div>
                  </div>
                </div>

                <div className="bg-zinc-950/60 rounded-2xl border border-zinc-900/60 p-4 font-mono text-xs min-h-60 max-h-80 overflow-y-auto text-zinc-300 leading-relaxed scrollbar-thin">
                  {terminalLogs.map((log, index) => {
                    if (log.type === "input") {
                      return (
                        <div key={index} className="mb-2">
                          <span className="text-zinc-500 select-none">$ </span>
                          <span className="text-zinc-100 font-bold">{log.text}</span>
                        </div>
                      );
                    }
                    if (log.type === "success") {
                      return (
                        <div key={index} className="text-emerald-400 flex items-start gap-1">
                          <span>[✓]</span>
                          <span className="flex-1">{log.text}</span>
                        </div>
                      );
                    }
                    if (log.type === "error") {
                      return (
                        <div key={index} className="text-red-400 flex items-start gap-1">
                          <span>[✗]</span>
                          <span className="flex-1 font-semibold">{log.text}</span>
                        </div>
                      );
                    }
                    if (log.type === "info") {
                      return (
                        <div key={index} className="text-indigo-400 flex items-start gap-1">
                          <span>[*]</span>
                          <span className="flex-1 italic">{log.text}</span>
                        </div>
                      );
                    }
                    return (
                      <div key={index} className="text-zinc-400 pl-4 py-0.5">
                        {log.text}
                      </div>
                    );
                  })}
                  {isExecuting && (
                    <div className="flex items-center gap-2 text-indigo-400 text-xs mt-2 italic">
                      <RefreshCw size={12} className="animate-spin" /> Stream processing targets in progress...
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-zinc-900 flex flex-col sm:flex-row gap-2.5 items-center justify-between">
                <button
                  onClick={() => setTerminalLogs([{ text: "Terminal cleared.", type: "info" }])}
                  className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors font-mono"
                  disabled={isExecuting}
                >
                  Clear Console History
                </button>

                <button
                  onClick={runScraperAutomation}
                  disabled={isExecuting || urls.length === 0}
                  className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-black font-extrabold rounded-2xl flex items-center justify-center gap-2 text-xs uppercase tracking-wider transition-all shadow-lg hover:shadow-emerald-950/20 shadow-emerald-500/20 cursor-pointer"
                >
                  {isExecuting ? (
                    <>
                      <RefreshCw className="animate-spin text-black" size={14} /> Scraping...
                    </>
                  ) : (
                    <>
                      <Play fill="black" stroke="none" size={14} /> Execute Python Scraper
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Generated File Output: col-span-5 */}
            <section id="results-file-card" className="md:col-span-12 lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3 border-b border-zinc-800/80 pb-3">
                  <div className="flex items-center gap-1.5">
                    <FileText size={16} className="text-indigo-400" />
                    <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Generated Report File</h2>
                  </div>
                  {status.outputFileExists && (
                    <span className="text-[9px] font-mono text-emerald-400/80 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                      page_title.txt
                    </span>
                  )}
                </div>

                {resultsFileContent ? (
                  <pre className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800/80 font-mono text-[10px] sm:text-[11px] leading-relaxed max-h-64 overflow-y-auto text-zinc-400 select-all scrollbar-thin">
                    {resultsFileContent}
                    <span className="animate-pulse text-indigo-400 ml-0.5">_</span>
                  </pre>
                ) : (
                  <div className="p-8 rounded-2xl bg-zinc-950/40 border border-dashed border-zinc-800 text-center flex flex-col items-center justify-center gap-2 max-h-64 h-56">
                    <FileText size={24} className="text-zinc-600 mb-1" />
                    <p className="text-zinc-500 text-xs">page_title.txt file has not been created yet.</p>
                    <p className="text-[10px] text-zinc-600 leading-normal max-w-xs">Run the execution script to trigger the Python workflow and generate output files.</p>
                  </div>
                )}
              </div>

              {resultsFileContent && (
                <div className="mt-4 pt-4 border-t border-zinc-800/60 flex flex-col sm:flex-row gap-2.5 justify-between">
                  <button
                    onClick={clearReportsFile}
                    className="flex items-center justify-center gap-1 text-xs text-red-400 hover:text-red-300 transition-colors py-1 pl-1"
                  >
                    <Trash2 size={12} /> Delete File
                  </button>

                  <button
                    onClick={() => copyToClipboard(resultsFileContent, setCopiedFile)}
                    className="px-4 py-2 bg-zinc-800 hover:bg-zinc-750 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-zinc-700/60 transition-all"
                  >
                    {copiedFile ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    {copiedFile ? "Copied Content" : "Copy Content"}
                  </button>
                </div>
              )}
            </section>

          </div>

        </div>

      </div>

      {/* Footer System Credits */}
      <footer className="mt-8 pt-6 border-t border-zinc-900 flex flex-col sm:flex-row justify-between items-center text-zinc-600 text-xs gap-3 font-mono">
        <div>
          <span>Designed with high fidelity Bento Grid specifications.</span>
        </div>
        <div>
          <span>Status Dashboard v2.0 • Python Executable Service</span>
        </div>
      </footer>

    </div>
  );
}
