const express = require("express")
const cors = require("cors")
const http = require("http")
const https = require("https")
const socketIo = require("socket.io")
const { createProxyMiddleware } = require("http-proxy-middleware")
const crypto = require("crypto")
const sqlite3 = require("sqlite3").verbose()
const path = require("path")
const net = require("net")
const url = require("url")
const { generateRootCA, generateHostCertificate } = require("./cert")

const app = express()

// Generate root CA
const rootCA = generateRootCA()

const server = http.createServer(app)
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"],
    methods: ["GET", "POST"],
  },
})

// Middleware
app.use(cors())
app.use(express.json({ limit: "10mb" }))
app.use(express.urlencoded({ extended: true, limit: "10mb" }))

// Initialize SQLite database
const db = new sqlite3.Database(":memory:")

// Initialize database tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS scope_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    prefix TEXT NOT NULL,
    include_subdomains BOOLEAN NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS proxy_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    method TEXT,
    url TEXT,
    host TEXT,
    status_code INTEGER,
    mime_type TEXT,
    request_headers TEXT,
    request_body TEXT,
    response_headers TEXT,
    response_body TEXT,
    size INTEGER
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS scans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT,
    status TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    results TEXT
  )`)

  db.run(`CREATE TABLE IF NOT EXISTS live_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    status TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    config TEXT
  )`);

  // Add a default scope rule for testing
  db.run(`INSERT INTO scope_rules (type, prefix, include_subdomains) VALUES (?, ?, ?)`, ['include', 'http://localhost:3000', true]);
})

// Global state
let proxyCapturing = true
const activeTasks = new Map()

// Utility functions
function generateId() {
  return crypto.randomBytes(16).toString("hex")
}

function simulateVulnerabilityScanning(url) {
  const vulnerabilities = [
    {
      type: "Cross-site scripting (reflected)",
      severity: "High",
      description: "A reflected XSS vulnerability was found in the search functionality. The `q` parameter is vulnerable.",
      location: `${url}?q=<script>alert(1)</script>`,
      confidence: "Certain",
    },
    {
      type: "SQL injection",
      severity: "High",
      description: "A SQL injection vulnerability was found in the `id` parameter.",
      location: `${url}/product?id=1' OR '1'='1`,
      confidence: "Firm",
    },
    {
      type: "Directory traversal",
      severity: "Medium",
      description: "A directory traversal vulnerability was found, allowing access to local files.",
      location: `${url}/files?filename=../../../../etc/passwd`,
      confidence: "Firm",
    },
    {
      type: "Information disclosure",
      severity: "Low",
      description: "The server is leaking version information in the `Server` header.",
      location: url,
      confidence: "Certain",
    },
    {
      type: "Cross-site request forgery",
      severity: "Medium",
      description: "A CSRF vulnerability was found in the user profile update form.",
      location: `${url}/profile/update`,
      confidence: "Tentative",
    },
  ];

  const numVulnerabilities = Math.floor(Math.random() * 4) + 1;
  const shuffled = vulnerabilities.sort(() => 0.5 - Math.random());
  return shuffled.slice(0, numVulnerabilities);
}

function logRequest(req, res, proxyRes, callback) {
  if (!proxyCapturing) {
    if (callback) callback();
    return;
  }

  const logEntry = {
    method: req.method,
    url: req.url,
    host: req.headers.host || "unknown",
    request_headers: JSON.stringify(req.headers),
    request_body: JSON.stringify(req.body || {}),
    timestamp: new Date().toISOString(),
  };

  if (proxyRes) {
    let body = "";
    proxyRes.on("data", (chunk) => {
      body += chunk;
    });

    proxyRes.on("end", () => {
      const responseLogEntry = {
        status_code: proxyRes.statusCode,
        mime_type: proxyRes.headers["content-type"] || "unknown",
        response_headers: JSON.stringify(proxyRes.headers),
        response_body: body.substring(0, 10000), // Limit body size
        size: Buffer.byteLength(body),
      };

      const fullLogEntry = { ...logEntry, ...responseLogEntry };

      db.run(
        `INSERT INTO proxy_logs (method, url, host, request_headers, request_body, status_code, mime_type, response_headers, response_body, size) 
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          fullLogEntry.method,
          fullLogEntry.url,
          fullLogEntry.host,
          fullLogEntry.request_headers,
          fullLogEntry.request_body,
          fullLogEntry.status_code,
          fullLogEntry.mime_type,
          fullLogEntry.response_headers,
          fullLogEntry.response_body,
          fullLogEntry.size,
        ],
        function (err) {
          if (err) {
            return console.error(err.message);
          }
          io.emit("proxy_log", { ...fullLogEntry, id: this.lastID });
          if (callback) callback();
        }
      );
    });
  } else {
    db.run(
      `INSERT INTO proxy_logs (method, url, host, request_headers, request_body) 
            VALUES (?, ?, ?, ?, ?)`,
      [logEntry.method, logEntry.url, logEntry.host, logEntry.request_headers, logEntry.request_body],
      function (err) {
        if (err) {
          return console.error(err.message);
        }
        io.emit("proxy_log", { ...logEntry, id: this.lastID });
        if (callback) callback();
      }
    );
  }
}

// Proxy middleware to capture HTTP traffic
const proxyMiddleware = createProxyMiddleware({
  target: "http://httpbin.org",
  changeOrigin: true,
  selfHandleResponse: true,
  onProxyReq: (proxyReq, req, res) => {
    if (interceptEnabled) {
      const requestData = {
        method: req.method,
        url: req.url,
        headers: req.headers,
        body: req.body,
      };
      interceptQueue.push({ req, res, proxyReq });
      io.emit("request_intercepted", requestData);
    } else {
      logRequest(req, res);
    }
    proxyReq.end();
  },
  onProxyRes: (proxyRes, req, res) => {
    logRequest(req, res, proxyRes, () => {
      proxyRes.pipe(res);
    });
  },
});

// Routes

// Proxy routes
app.get("/api/proxy/logs", (req, res) => {
  db.all(`SELECT * FROM proxy_logs ORDER BY timestamp DESC LIMIT 100`, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message })
    }
    res.json(rows)
  })
})

app.post("/api/proxy/capture", (req, res) => {
  proxyCapturing = req.body.enabled
  io.emit("capture_status", { enabled: proxyCapturing })
  res.json({ success: true, capturing: proxyCapturing })
})

app.get("/api/proxy/status", (req, res) => {
  res.json({ capturing: proxyCapturing })
})

// Scan routes
app.post("/api/scan", async (req, res) => {
  const { url } = req.body

  if (!url) {
    return res.status(400).json({ error: "URL is required" })
  }

  const scanId = generateId()

  // Insert scan into database
  db.run(`INSERT INTO scans (id, url, status) VALUES (?, ?, ?)`, [scanId, url, "running"], (err) => {
    if (err) {
      return res.status(500).json({ error: err.message })
    }

    // Simulate scanning process
    const scanDuration = Math.random() * 5000 + 2000; // 2-7 seconds
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsedTime = Date.now() - startTime;
      const progress = Math.min(100, Math.floor((elapsedTime / scanDuration) * 100));
      io.emit("scan_progress", { scanId, progress });
    }, 500);

    setTimeout(() => {
      clearInterval(interval);
      const results = simulateVulnerabilityScanning(url);
      db.run(
        `UPDATE scans SET status = ?, completed_at = CURRENT_TIMESTAMP, results = ? WHERE id = ?`,
        ["completed", JSON.stringify(results), scanId]
      );
      io.emit("scan_completed", { scanId, url, results });
    }, scanDuration);

    res.json({ scanId, status: "started", url })
  })
})

app.get("/api/scan-results/:scanId?", (req, res) => {
  const { scanId } = req.params

  if (scanId) {
    db.get(`SELECT * FROM scans WHERE id = ?`, [scanId], (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message })
      }
      if (!row) {
        return res.status(404).json({ error: "Scan not found" })
      }

      const scan = {
        ...row,
        results: row.results ? JSON.stringify(row.results) : [],
      }
      res.json(scan)
    })
  } else {
    db.all(`SELECT * FROM scans ORDER BY created_at DESC`, (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message })
      }

      const scans = rows.map((row) => ({
        ...row,
        results: row.results ? JSON.stringify(row.results) : [],
      }))
      res.json(scans)
    })
  }
})

// Live task routes
app.post("/api/live-task", (req, res) => {
  const { name, config } = req.body
  const taskId = generateId()

  db.run(
    `INSERT INTO live_tasks (id, name, status, config) VALUES (?, ?, ?, ?)`,
    [taskId, name || "Live passive crawl", "running", JSON.stringify(config || {})],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message })
      }

      activeTasks.set(taskId, {
        id: taskId,
        name: name || "Live passive crawl",
        status: "running",
        itemsAdded: 0,
        responsesProcessed: 0,
        responsesQueued: 0,
      })

      io.emit("task_started", activeTasks.get(taskId))
      res.json({ taskId, status: "started" })
    },
  )
})

app.get("/api/live-tasks", (req, res) => {
  res.json(Array.from(activeTasks.values()))
})

// Logger routes
app.get("/api/logger/entries", (req, res) => {
  db.all(`SELECT * FROM proxy_logs ORDER BY timestamp DESC LIMIT 1000`, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message })
    }
    res.json(rows)
  })
})

app.post("/api/logger/entries", (req, res) => {
  const { method, url, headers, body } = req.body

  db.run(
    `INSERT INTO proxy_logs (method, url, host, request_headers, request_body) VALUES (?, ?, ?, ?, ?)`,
    [method, url, "manual", JSON.stringify(headers || {}), JSON.stringify(body || {})],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message })
      }
      res.json({ id: this.lastID, success: true })
    },
  )
})

app.delete("/api/logger/clear", (req, res) => {
  db.run(`DELETE FROM proxy_logs`, function (err) {
    if (err) {
      return res.status(500).json({ error: err.message })
    }
    io.emit("logs_cleared")
    res.json({ success: true, deletedRows: this.changes })
  })
})

// Repeater routes
app.post("/api/repeater", async (req, res) => {
  const { method, url, headers, body } = req.body

  try {
    const fetch = (await import("node-fetch")).default

    const response = await fetch(url, {
      method: method || "GET",
      headers: headers || {},
      body: method !== "GET" ? JSON.stringify(body) : undefined,
    })

    const responseBody = await response.text()

    const result = {
      status: response.status,
      statusText: response.statusText,
      headers: Object.fromEntries(response.headers.entries()),
      body: responseBody,
      timestamp: new Date().toISOString(),
    }

    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Comparer routes
app.post("/api/compare", (req, res) => {
  const { payload1, payload2 } = req.body

  if (!payload1 || !payload2) {
    return res.status(400).json({ error: "Both payloads are required" })
  }

  // Simple diff implementation
  const lines1 = payload1.split("\n")
  const lines2 = payload2.split("\n")
  const maxLines = Math.max(lines1.length, lines2.length)

  const diff = []
  for (let i = 0; i < maxLines; i++) {
    const line1 = lines1[i] || ""
    const line2 = lines2[i] || ""

    if (line1 !== line2) {
      diff.push({
        lineNumber: i + 1,
        type: line1 && line2 ? "modified" : line1 ? "removed" : "added",
        original: line1,
        modified: line2,
      })
    }
  }

  res.json({ diff, summary: { changes: diff.length } })
})

// Decoder routes
app.post("/api/decode", (req, res) => {
  const { input, type } = req.body

  try {
    let result
    switch (type) {
      case "base64":
        result = Buffer.from(input, "base64").toString("utf8")
        break
      case "url":
        result = decodeURIComponent(input)
        break
      case "hex":
        result = Buffer.from(input, "hex").toString("utf8")
        break
      default:
        return res.status(400).json({ error: "Unsupported decode type" })
    }
    res.json({ result })
  } catch (error) {
    res.status(400).json({ error: "Invalid input for decoding" })
  }
})

app.post("/api/encode", (req, res) => {
  const { input, type } = req.body

  try {
    let result
    switch (type) {
      case "base64":
        result = Buffer.from(input, "utf8").toString("base64")
        break
      case "url":
        result = encodeURIComponent(input)
        break
      case "hex":
        result = Buffer.from(input, "utf8").toString("hex")
        break
      default:
        return res.status(400).json({ error: "Unsupported encode type" })
    }
    res.json({ result })
  } catch (error) {
    res.status(400).json({ error: "Invalid input for encoding" })
  }
})

// Scope checking function
async function isInScope(url) {
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM scope_rules", (err, rules) => {
      if (err) {
        return reject(err);
      }

      const includeRules = rules.filter(r => r.type === 'include');
      const excludeRules = rules.filter(r => r.type === 'exclude');

      let inScope = includeRules.length === 0; // Default to in-scope if no include rules

      for (const rule of includeRules) {
        if (url.startsWith(rule.prefix)) {
          inScope = true;
          break;
        }
      }

      if (inScope) {
        for (const rule of excludeRules) {
          if (url.startsWith(rule.prefix)) {
            inScope = false;
            break;
          }
        }
      }

      resolve(inScope);
    });
  });
}

// Scope routes
app.get("/api/scope/rules", (req, res) => {
  db.all("SELECT * FROM scope_rules", (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.post("/api/scope/rules", (req, res) => {
  const { type, prefix, include_subdomains } = req.body;
  db.run(
    "INSERT INTO scope_rules (type, prefix, include_subdomains) VALUES (?, ?, ?)",
    [type, prefix, include_subdomains],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ id: this.lastID, ...req.body });
    }
  );
});

app.put("/api/scope/rules/:id", (req, res) => {
  const { id } = req.params;
  const { type, prefix, include_subdomains } = req.body;
  db.run(
    "UPDATE scope_rules SET type = ?, prefix = ?, include_subdomains = ? WHERE id = ?",
    [type, prefix, include_subdomains, id],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ id, ...req.body });
    }
  );
});

app.delete("/api/scope/rules/:id", (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM scope_rules WHERE id = ?", [id], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ id, success: true });
  });
});


// Target routes
app.get("/api/target", async (req, res) => {
  db.all(
    `SELECT DISTINCT host, url, method, status_code, mime_type, timestamp FROM proxy_logs WHERE status_code IS NOT NULL ORDER BY timestamp DESC`,
    async (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }

      const siteMap = await Promise.all(rows.map(async (row) => {
        const inScope = await isInScope(row.url);
        return {
          ...row,
          vulnerabilities: Math.random() > 0.7 ? Math.floor(Math.random() * 3) + 1 : 0,
          scope: inScope ? "In scope" : "Out of scope",
        };
      }));

      res.json(siteMap);
    }
  );
});

app.get("/api/target/graph", (req, res) => {
  db.all(
    `SELECT DISTINCT host, url, method, status_code, mime_type FROM proxy_logs WHERE status_code IS NOT NULL ORDER BY timestamp DESC`,
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message })
      }

      const nodes = new Map()
      const links = new Set()

      rows.forEach((row) => {
        if (!nodes.has(row.host)) {
          nodes.set(row.host, { id: row.host, name: row.host, type: "Domain" })
        }

        const urlNodeId = `${row.method}:${row.url}`
        if (!nodes.has(urlNodeId)) {
          nodes.set(urlNodeId, { id: urlNodeId, name: row.url, type: "Endpoint" })
        }

        const link = `${row.host}->${urlNodeId}`
        if (!links.has(link)) {
          links.add(link)
        }
      })

      const graphData = {
        nodes: Array.from(nodes.values()),
        links: Array.from(links).map((link) => {
          const [source, target] = link.split("->")
          return { source, target }
        }),
      }

      res.json(graphData)
    },
  )
})

app.post("/api/target", (req, res) => {
  const { url, method = "GET" } = req.body

  db.run(
    `INSERT INTO proxy_logs (method, url, host, request_headers, request_body) VALUES (?, ?, ?, ?, ?)`,
    [method, url, new URL(url).host, JSON.stringify({}), JSON.stringify({})],
    function (err) {
      if (err) {
        return res.status(500).json({ error: err.message })
      }
      res.json({ id: this.lastID, success: true })
    },
  )
})

// Intruder routes
app.post("/api/intruder/attack", async (req, res) => {
  const { request, positions, payloads, attackType } = req.body
  const attackId = generateId()
  const payloadList = payloads.split("\n").filter((p) => p.trim())

  // Simulate attack process
  setTimeout(() => {
    const results = []

    payloadList.forEach((payload, index) => {
      results.push({
        id: index + 1,
        payload: payload.trim(),
        status: 200 + Math.floor(Math.random() * 300),
        length: Math.floor(Math.random() * 5000) + 1000,
        time: Math.floor(Math.random() * 2000) + 100,
        error: Math.random() > 0.9 ? "Timeout" : null,
      })
    })

    io.emit("intruder_results", { attackId, results })
  }, 2000)

  res.json({ attackId, status: "started", estimatedTime: payloadList.length * 100 })
})

// Collaborator routes
const collaboratorPayloads = []

app.post("/api/collaborator/generate", (req, res) => {
  const { type = "http" } = req.body
  const payload = `${type}://${generateId().substring(0, 8)}.collaborator.burp`

  collaboratorPayloads.push({
    id: generateId(),
    payload,
    type: type.toUpperCase(),
    timestamp: new Date().toISOString(),
    interactions: 0,
  })

  res.json({ payload, id: collaboratorPayloads[collaboratorPayloads.length - 1].id })
})

app.get("/api/collaborator/events", (req, res) => {
  // Simulate some interactions
  collaboratorPayloads.forEach((payload) => {
    if (Math.random() > 0.8) {
      payload.interactions += Math.floor(Math.random() * 3) + 1
    }
  })

  res.json(collaboratorPayloads)
})

// Sequencer routes
const sequencerSessions = []

app.post("/api/sequencer/analyze", (req, res) => {
  const { request, tokenLocation } = req.body
  const sessionId = generateId()

  const session = {
    id: sessionId,
    request,
    tokenLocation,
    samples: [],
    analysis: null,
    status: "collecting",
  }

  sequencerSessions.push(session)

  // Simulate token collection
  setTimeout(() => {
    for (let i = 0; i < 100; i++) {
      session.samples.push({
        id: i + 1,
        token: Math.random().toString(36).substring(2, 15),
        timestamp: new Date(Date.now() - (100 - i) * 1000).toISOString(),
      })
    }

    session.analysis = {
      entropy: Math.random() * 100,
      compression: Math.random() * 50,
      correlation: Math.random() * 30,
      recommendation: Math.random() > 0.5 ? "SECURE" : "WEAK",
    }
    session.status = "completed"

    io.emit("sequencer_analysis", session)
  }, 3000)

  res.json({ sessionId, status: "started" })
})

app.get("/api/sequencer/sessions", (req, res) => {
  res.json(sequencerSessions)
})

// Extensions routes
const extensions = [
  { id: 1, name: "Burp Collaborator", type: "Built-in", enabled: true, description: "Detect blind vulnerabilities" },
  { id: 2, name: "Active Scan++", type: "BApp Store", enabled: true, description: "Enhanced active scanning" },
  { id: 3, name: "Param Miner", type: "BApp Store", enabled: false, description: "Find hidden parameters" },
  { id: 4, name: "Turbo Intruder", type: "BApp Store", enabled: true, description: "Fast HTTP attacks" },
  { id: 5, name: "Logger++", type: "BApp Store", enabled: false, description: "Advanced logging" },
]

app.get("/api/extensions", (req, res) => {
  res.json(extensions)
})

app.post("/api/extensions/:id/toggle", (req, res) => {
  const { id } = req.params
  const extension = extensions.find((ext) => ext.id === Number.parseInt(id))

  if (extension) {
    extension.enabled = !extension.enabled
    res.json({ success: true, extension })
  } else {
    res.status(404).json({ error: "Extension not found" })
  }
})

// Proxy intercept routes
let interceptEnabled = false
const interceptQueue = []

app.post("/api/proxy/intercept", (req, res) => {
  interceptEnabled = req.body.enabled
  io.emit("intercept_status", { enabled: interceptEnabled })
  res.json({ success: true, intercepting: interceptEnabled })
})

app.get("/api/proxy/intercept/status", (req, res) => {
  res.json({ intercepting: interceptEnabled, queueLength: interceptQueue.length })
})

app.post("/api/proxy/intercept/forward", (req, res) => {
  if (interceptQueue.length > 0) {
    const { req: clientReq, res: clientRes } = interceptQueue.shift();
    const proxyReq = https.request(
      {
        hostname: clientReq.headers.host,
        port: 443,
        path: clientReq.url,
        method: clientReq.method,
        headers: clientReq.headers,
      },
      (proxyRes) => {
        logRequest(clientReq, clientRes, proxyRes);
        clientRes.writeHead(proxyRes.statusCode, proxyRes.headers);
        proxyRes.pipe(clientRes);
      }
    );

    if (clientReq.body) {
      proxyReq.write(clientReq.body);
    }
    proxyReq.end();
  }
  res.json({ success: true, remaining: interceptQueue.length });
});

app.post("/api/proxy/intercept/drop", (req, res) => {
  if (interceptQueue.length > 0) {
    const { res: clientRes } = interceptQueue.shift();
    clientRes.end();
  }
  res.json({ success: true, remaining: interceptQueue.length });
});

// Proxy middleware for intercepting traffic
app.use("/proxy", proxyMiddleware)

// Endpoint to download the root CA certificate
app.get("/api/proxy/ca.crt", (req, res) => {
  res.setHeader("Content-type", "application/x-x509-ca-cert")
  res.send(rootCA.cert)
})

server.on("connect", (req, clientSocket, head) => {
  const { port, hostname } = url.parse(`//${req.url}`, false, true)

  if (hostname && port) {
    const serverSocket = net.connect(port, hostname)

    const hostCert = generateHostCertificate(hostname, rootCA)
    const httpsServer = new https.Server({
      key: hostCert.key,
      cert: hostCert.cert,
    })

    httpsServer.on("request", (req, res) => {
      let body = [];
      req.on('data', (chunk) => {
        body.push(chunk);
      });
      req.on('end', () => {
        body = Buffer.concat(body).toString();
        req.body = body;

        const forwardRequest = () => {
          const proxyReq = https.request(
            {
              hostname: hostname,
              port: port,
              path: req.url,
              method: req.method,
              headers: req.headers,
            },
            (proxyRes) => {
              logRequest(req, res, proxyRes);
              res.writeHead(proxyRes.statusCode, proxyRes.headers);
              proxyRes.pipe(res);
            }
          );

          if (req.body) {
            proxyReq.write(req.body);
          }
          proxyReq.end();

          proxyReq.on("error", (err) => {
            console.error(err);
          });
        };

        if (interceptEnabled) {
          const requestData = {
            method: req.method,
            url: req.url,
            headers: req.headers,
            body: req.body,
          };
          interceptQueue.push({ req, res, callback: forwardRequest });
          io.emit("request_intercepted", requestData);
        } else {
          forwardRequest();
        }
      });
    });

    serverSocket.on("connect", () => {
      clientSocket.write(
        "HTTP/1.1 200 Connection Established\r\n" + "Proxy-agent: BurpSuite-Replica\r\n" + "\r\n",
      )
      httpsServer.emit("connection", clientSocket)
    })

    serverSocket.on("error", (err) => {
      console.error(err)
      clientSocket.end(`HTTP/1.1 500 ${err.message}\r\n`)
    })
  } else {
    clientSocket.end("HTTP/1.1 400 Bad Request\r\n")
    clientSocket.destroy()
  }
})

// WebSocket connection handling
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id)

  socket.emit("capture_status", { enabled: proxyCapturing })
  socket.emit("active_tasks", Array.from(activeTasks.values()))

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id)
  })
})

const PORT = process.env.PORT || 8080
server.listen(PORT, () => {
  console.log(`Burp Suite Backend running on port ${PORT}`)
  console.log(`WebSocket server ready for real-time updates`)
})
