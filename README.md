# 🎓 Python Internship Capstone Project: Automated Web Scraper & Developer Sandbox

An enterprise-ready, full-stack **Webpage Title Scraper** engineered to satisfy rigor, reliability, and automated task execution. This project pairs a robust Python backend scraping script (`scraper.py`) with a beautiful, fully interactive **Bento Grid Development Dashboard** (React / Express) designed specifically for a **Python Scrum Internship**.

---

## 🚀 Key Features of the Sandbox

* **Two-Way Integrated Configuration panel:** Set up, add, and re-order URL queues from an elegant user interface. Saves automatically to your configuration workspace files synchronously.
* **Dual Parsing Engine (BS4 + REGEX Fallbacks):** Uses `beautifulsoup4` to isolate DOM headers professionally. If BeautifulSoup4 isn't installed in the native environment, it dynamically falls back to an optimized regular expression match (`re`) so scripts *never* crash.
* **Subprocess Realtime Logger:** Triggers python executions directly from the UI and hooks directly into the host shell streams to show standard outputs (`stdout`) and logs in an interactive bash-like component.
* **Interactive Profile customizer:** Quickly customize your Student Intern Name, Host Cohort, and Supervisor Organization in real time, persisting your settings in secure local storage caches.
* **Interview Prep & Quality Audit Dashboard:** Built-in milestone checkboxes and technical question-and-answer flashcards to prepare you for technical defense meetings.

---

## 🛠️ Python Engineering Showcase

This project incorporates the professional coding practices expected by engineering supervisors:

| Objective Category | Architectural Standard | Implementation Details |
|---|---|---|
| **Resource Safety** | Context Managers | Leverages standard `with open(..., encoding="utf-8")` blocks to handle safe IO file operations and prevent handle leaks. |
| **System Abstraction** | Operating System Pipes | Employs Node's child subprocess routines (`exec` & `spawn`) to interact with Python interpreter sockets globally. |
| **Fail-Soft Fault Tolerance**| High-Fidelity Exception Handling | Distinctly isolates DNS issues, connection request timeouts, and `HTTP 403/500` status errors gracefully inside try-except scopes. |
| **Robust Parsing Hierarchy** | Dual-Layer Fallbacks | Executes hierarchical BeautifulSoup HTML parses with dynamic fallback matches using raw standard-library regex strings. |

---

## 📁 Repository Structure

* 🐍 `/scraper.py`: Core python module. Handles networking tasks, regex extraction, error suppression, and text reports.
* 📦 `/server.ts`: Lightweight full-stack Express API bridge managing configuration writes and child executions.
* 🖥️ `/src/App.tsx`: Custom React layout implementing the interactive grid aesthetic, terminal console mimics, and live state managers.
* 📄 `/page_title.txt`: Automatically authored markdown/text file report representing successful, timestamped extractions.

---

## ⚡ Setup & Local Execution

### Method A: Native Terminal Shell

To trigger the Python scraping process instantly from any regular terminal command line, complete the following steps:

1. **Verify Python 3 installation:**
   ```bash
   python3 --version
   ```

2. **Install requests & optionally beautifulsoup4:**
   ```bash
   pip install requests beautifulsoup4
   ```

3. **Run script:**
   ```bash
   python3 scraper.py
   ```

4. **Review persisted reports:**
   ```bash
   cat page_title.txt
   ```

---

### Method B: Unified Bento Grid Web Dashboard

This method runs both the Python scraper and the beautiful React supervisor testing interface:

1. **Install workspace NPM libraries:**
   ```bash
   npm install
   ```

2. **Boot development server (launches on Port 3000):**
   ```bash
   npm run dev
   ```

3. **Access application:**
   Navigate your web browser to `http://localhost:3000` to review the dashboard.

---

