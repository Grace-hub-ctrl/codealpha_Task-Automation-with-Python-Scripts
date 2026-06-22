import sys
import datetime
import re
import os
from pathlib import Path

# ==============================================================================
#                 WEBPAGE TITLE SCRAPER - INTERNSHIP PORTFOLIO
# ==============================================================================
# This script has been engineered to demonstrate clean coding practices,
# modular function architecture, robust exception handling, and hybrid data
# extraction utilizing both beautifulsoup4 and native standard regular expressions (re).
# ==============================================================================

# Target list of absolute URLs to process
URLS = [
    "https://www.python.org",
    "https://wikipedia.org",
    "https://github.com"
]

# Output file where scraped titles will be persisted (using standard file operations)
OUTPUT_FILE = "page_title.txt"

# Include High-Resolution DateTime stamp markers in the extracted archive
INCLUDE_TIMESTAMP = True

# ==============================================================================
#                         DATA EXTRACTION UTILITIES
# ==============================================================================

def clean_title(title_text: str) -> str:
    """
    Cleans target layout titles (removes extra enclosing white space, line feeds,
    and returns sanitized strings). Demonstrates Python standard library string ops.
    """
    if not title_text:
        return ""
    # Strip leading/trailing whitespaces and tabs
    title_text = title_text.strip()
    # Replace multiple spaces or newlines with a single spacing
    title_text = re.sub(r'\s+', ' ', title_text)
    return title_text


def extract_title_with_bs4(html_content: str) -> str:
    """
    Attempts to parse webpage HTML structures using the "beautifulsoup4" library.
    Illustrates professional external library parsing mechanisms.
    """
    try:
        from bs4 import BeautifulSoup
        soup = BeautifulSoup(html_content, "html.parser")
        if soup.title and soup.title.string:
            return clean_title(soup.title.string)
    except Exception:
        # Ignore and fail silently to let regex fallback handle the extraction
        pass
    return ""


def extract_title_with_regex(html_content: str) -> str:
    """
    Standard Library Fallback Parser. Extracts title tags using regex matches.
    Prevents scraper failures when external dependencies (like bs4) aren't ready.
    """
    # Matches case-insensitive <title[^>]*>...</title> with dotall matching multiline
    title_match = re.search(r'<title[^>]*>(.*?)</title>', html_content, re.IGNORECASE | re.DOTALL)
    if title_match:
        return clean_title(title_match.group(1))
    return ""


# ==============================================================================
#                         CORE AUTOMATION WORKFLOW
# ==============================================================================

def scrape_webpage_titles():
    """
    Orchestrates the entire batch web scraping workflow. Reads configurations,
    sends HTTP requests, isolates metadata strings, and writes final logs.
    """
    # Verify primary network request library is accessible
    try:
        import requests
    except ImportError:
        print("[ERROR] The vital 'requests' library is not installed.", file=sys.stderr)
        print("Required remediation: run 'pip install requests'", file=sys.stderr)
        sys.exit(1)

    print(f"[*] Starting Webpage Title Scraper at {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"[*] Target Queue: {len(URLS)} active destination(s)")
    print("-" * 60)

    results = []
    success_count = 0
    fail_count = 0

    # Professional User-Agent string to prevent 403 authorization rejects from CDN guards
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
    }

    for idx, url in enumerate(URLS, 1):
        url = url.strip()
        if not url:
            continue
            
        print(f"[{idx}/{len(URLS)}] Querying endpoint: {url} ...")
        
        try:
            # Enforce 10s socket connection limits to prevent scraping lockups
            response = requests.get(url, headers=headers, timeout=10)
            
            # Formally trigger checks for non-200 connection status errors
            response.raise_for_status()
            
            html_content = response.text
            title = ""

            # Try parsing with BeautifulSoup first
            title = extract_title_with_bs4(html_content)
            
            # Fall back to standard regex if BeautifulSoup parsing was empty/failed
            if not title:
                title = extract_title_with_regex(html_content)

            if title:
                print(f"    ├─ Extraction Success! Title matched: {title}")
                results.append((url, "SUCCESS", title))
                success_count += 1
            else:
                print("    ├─ Failed! No valid <title> tag detected in html payload.")
                results.append((url, "FAILED (No Title Found)", None))
                fail_count += 1
                
        except requests.exceptions.HTTPError as http_err:
            error_msg = f"HTTP Error {response.status_code}"
            print(f"    ├─ Failed! {error_msg}")
            results.append((url, f"FAILED ({error_msg})", None))
            fail_count += 1
        except requests.exceptions.ConnectionError:
            error_msg = "Connection Failure (DNS lookup or Network offline)"
            print(f"    ├─ Failed! {error_msg}")
            results.append((url, f"FAILED ({error_msg})", None))
            fail_count += 1
        except requests.exceptions.Timeout:
            error_msg = "Request Timed Out"
            print(f"    ├─ Failed! {error_msg}")
            results.append((url, f"FAILED ({error_msg})", None))
            fail_count += 1
        except Exception as e:
            error_msg = f"Unexpected Exception: {str(e)}"
            print(f"    ├─ Failed! {error_msg}")
            results.append((url, f"FAILED ({error_msg})", None))
            fail_count += 1

    print("-" * 60)
    print(f"[*] Batch job finished. Total: {len(URLS)} | Success: {success_count} | Failed: {fail_count}")

    # ==============================================================================
    #                         PERSISTENCE ENGINE
    # ==============================================================================
    # Demonstrating standard 'with open()' scope management for automatic stream closing
    try:
        with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
            file.write("=" * 60 + "\n")
            file.write("             INTERNSHIP CAPSTONE AUTOMATION REPORT\n")
            if INCLUDE_TIMESTAMP:
                file.write(f"Extraction Chronology: {datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')} (UTC)\n")
            file.write("=" * 60 + "\n\n")

            for item_idx, (target_url, run_status, page_header) in enumerate(results, 1):
                file.write(f"Item #{item_idx}\n")
                file.write(f"URL   : {target_url}\n")
                file.write(f"Status: {run_status}\n")
                if run_status == "SUCCESS":
                    file.write(f"Title : {page_header}\n")
                file.write("-" * 40 + "\n")
                
        print(f"[*] Results persistent log write success. Saved to '{OUTPUT_FILE}'!")
    except Exception as io_err:
        print(f"[ERROR] IO Stream malfunction. Could not persist: {io_err}", file=sys.stderr)


if __name__ == "__main__":
    scrape_webpage_titles()

