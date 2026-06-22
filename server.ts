import express from "express";
import { exec, execSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

// Support ESM __dirname equivalents
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  const SCRAPER_PATH = path.join(process.cwd(), "scraper.py");
  const OUTPUT_PATH = path.join(process.cwd(), "page_title.txt");

  // Helper utility to make sure Python binary is detected and requests/beautifulsoup4 libraries are successfully imported
  const ensureRequestsLibrary = (): { pythonExe: string; requestsReady: boolean } => {
    let pythonExe = "python3";
    try {
      execSync("python3 --version", { stdio: "ignore" });
      pythonExe = "python3";
    } catch (e) {
      try {
        execSync("python --version", { stdio: "ignore" });
        pythonExe = "python";
      } catch (e2) {
        return { pythonExe: "", requestsReady: false };
      }
    }

    let isRequestsReady = false;
    try {
      execSync(`${pythonExe} -c "import requests"`, { stdio: "ignore" });
      isRequestsReady = true;
    } catch (importErr) {
      console.log("Installing 'requests' module inside sandbox...");
      const installCmds = [
        `${pythonExe} -m pip install requests --break-system-packages --quiet`,
        `${pythonExe} -m pip install requests --user --break-system-packages --quiet`,
        `${pythonExe} -m pip install requests --user --quiet`,
        `pip3 install requests --break-system-packages --quiet`,
        `pip install requests --break-system-packages --quiet`,
        `pip3 install requests --quiet`,
        `pip install requests --quiet`,
        `${pythonExe} -m pip install requests --quiet`,
      ];

      for (const cmd of installCmds) {
        try {
          execSync(cmd, { stdio: "ignore" });
          execSync(`${pythonExe} -c "import requests"`, { stdio: "ignore" });
          isRequestsReady = true;
          console.log(`Successfully installed 'requests' using: ${cmd}`);
          break;
        } catch (err: any) {
          // Attempt next install cmd configuration
        }
      }
    }

    // Also attempt installing beautifulsoup4 for the standard parser demonstration
    try {
      execSync(`${pythonExe} -c "import bs4"`, { stdio: "ignore" });
    } catch (importBs4Err) {
      console.log("Installing 'beautifulsoup4' module inside sandbox...");
      const installCmds = [
        `${pythonExe} -m pip install beautifulsoup4 --break-system-packages --quiet`,
        `${pythonExe} -m pip install beautifulsoup4 --user --break-system-packages --quiet`,
        `${pythonExe} -m pip install beautifulsoup4 --user --quiet`,
        `pip3 install beautifulsoup4 --break-system-packages --quiet`,
        `pip install beautifulsoup4 --break-system-packages --quiet`,
        `pip3 install beautifulsoup4 --quiet`,
        `pip install beautifulsoup4 --quiet`,
        `${pythonExe} -m pip install beautifulsoup4 --quiet`,
      ];

      for (const cmd of installCmds) {
        try {
          execSync(cmd, { stdio: "ignore" });
          execSync(`${pythonExe} -c "import bs4"`, { stdio: "ignore" });
          console.log(`Successfully installed 'beautifulsoup4' using: ${cmd}`);
          break;
        } catch (err: any) {
          // Attempt next configuration
        }
      }
    }

    return { pythonExe, requestsReady: isRequestsReady };
  };

  // 1. Get current python environment status
  app.get("/api/system-status", (req, res) => {
    const { pythonExe, requestsReady } = ensureRequestsLibrary();
    let pythonAvailable = !!pythonExe;
    let requestsInstalled = requestsReady;
    let pipAvailable = false;
    let pythonVersion = "";

    if (pythonAvailable) {
      try {
        pythonVersion = execSync(`${pythonExe} --version`, { encoding: "utf8" }).trim();
      } catch (e) {
        pythonVersion = "Python found";
      }

      try {
        execSync("python3 -m pip --version", { stdio: "ignore" });
        pipAvailable = true;
      } catch (e) {
        try {
          execSync("pip --version", { stdio: "ignore" });
          pipAvailable = true;
        } catch (e2) {}
      }
    } else {
      pythonVersion = "No python binary found in PATH";
    }

    res.json({
      pythonAvailable,
      pythonVersion,
      pipAvailable,
      requestsInstalled,
      outputFileExists: fs.existsSync(OUTPUT_PATH),
    });
  });

  // 2. Fetch the scrapers current python script details
  app.get("/api/script", (req, res) => {
    try {
      if (fs.existsSync(SCRAPER_PATH)) {
        const code = fs.readFileSync(SCRAPER_PATH, "utf8");
        res.json({ success: true, code });
      } else {
        res.status(404).json({ success: false, error: "scraper.py not found on filesystem." });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. Save modifications to scraper.py config variables or code
  app.post("/api/script", (req, res) => {
    const { code, urls, includeTimestamp } = req.body;
    try {
      if (code) {
        // Direct code save from editor
        fs.writeFileSync(SCRAPER_PATH, code, "utf8");
        return res.json({ success: true, message: "Python script updated directly!" });
      }

      if (urls && Array.isArray(urls)) {
        // Specific config update by parser
        let content = fs.readFileSync(SCRAPER_PATH, "utf8");
        
        // Match the CONFIG area pattern and rewrite the URLs array
        const urlsFormatted = urls.map(u => `    "${u.trim()}"`).join(",\n");
        const urlsReplacement = `URLS = [\n${urlsFormatted}\n]`;
        content = content.replace(/URLS\s*=\s*\[[\s\S]*?\]/, urlsReplacement);

        // Rewrite timestamp
        if (includeTimestamp !== undefined) {
          content = content.replace(/INCLUDE_TIMESTAMP\s*=\s*(True|False)/, `INCLUDE_TIMESTAMP = ${includeTimestamp ? "True" : "False"}`);
        }

        fs.writeFileSync(SCRAPER_PATH, content, "utf8");
        return res.json({ success: true, message: "Configuration variables saved and written to scraper.py!" });
      }

      res.status(400).json({ success: false, error: "No code or URLs provided to save." });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. Execute the Python scraper script
  app.post("/api/execute", async (req, res) => {
    const { pythonExe, requestsReady } = ensureRequestsLibrary();

    if (!pythonExe) {
      return res.status(500).json({
        success: false,
        error: "Python is not installed in the operating system PATH. Cannot run scraper.py natively.",
        stdout: "",
        stderr: "Error: No Python binary found. Ensure python3 is installed."
      });
    }

    if (!requestsReady) {
      return res.status(500).json({
        success: false,
        error: "The Python 'requests' library could not be resolved or installed automatically. Please install it in your workspace.",
        stdout: "",
        stderr: "ModuleNotFoundError: No module named 'requests'"
      });
    }

    // Third: Execute scraper.py
    exec(`${pythonExe} "${SCRAPER_PATH}"`, (error, stdout, stderr) => {
      let isSuccess = !error;
      let fileContents = "";
      
      try {
        if (fs.existsSync(OUTPUT_PATH)) {
          fileContents = fs.readFileSync(OUTPUT_PATH, "utf8");
        }
      } catch (readErr: any) {
        console.error("Error reading output file:", readErr.message);
      }

      res.json({
        success: isSuccess,
        stdout,
        stderr,
        fileCreated: fs.existsSync(OUTPUT_PATH),
        fileContents,
        error: error ? error.message : null
      });
    });
  });

  // 5. Get the content of page_title.txt
  app.get("/api/output-file", (req, res) => {
    try {
      if (fs.existsSync(OUTPUT_PATH)) {
        const content = fs.readFileSync(OUTPUT_PATH, "utf8");
        res.json({ success: true, content, path: OUTPUT_PATH });
      } else {
        res.json({ success: false, content: "", message: "page_title.txt file has not been created yet. Run the scraper to generate it." });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 6. Delete output-file to reset
  app.delete("/api/output-file", (req, res) => {
    try {
      if (fs.existsSync(OUTPUT_PATH)) {
        fs.unlinkSync(OUTPUT_PATH);
        res.json({ success: true, message: "Successfully deleted page_title.txt!" });
      } else {
        res.json({ success: false, error: "File does not exist." });
      }
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Setup static folder / Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Webpage Title Scraper Backend listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server startup failed:", err);
});
