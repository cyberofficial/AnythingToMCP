# How to Use AnythingToMCP

This guide provides in-depth instructions on setting up and using AnythingToMCP with AI assistants like Cline, Claude Desktop, or other MCP-compatible clients.

## Table of Contents

1. [Installation](#installation)
2. [Configuration](#configuration)
3. [Available Tools](#available-tools)
4. [Usage Examples](#usage-examples)
5. [Advanced Features](#advanced-features)
6. [Troubleshooting](#troubleshooting)

---

## Installation

### Prerequisites

- Node.js 18 or higher
- npm (comes with Node.js)
- An MCP-compatible AI assistant (Cline, Claude Desktop, etc.)

### Step 1: Clone or Download Repository

```bash
git clone https://github.com/cyberofficial/AnythingToMCP.git
cd AnythingToMCP
```

Or download and extract the repository.

### Step 2: Install Dependencies

```bash
npm install
```

This will install the required package:
- `@modelcontextprotocol/sdk` - The MCP SDK for building MCP servers

### Step 3: Build Project

```bash
npm run build
```

This compiles TypeScript code to JavaScript in the `build/` directory and makes the main server file executable.

### Step 4: Add Your Documentation

Place your documentation files in the `DOCS/` folder. You can use any text-based format:

- Markdown files: `.md`
- HTML files: `.html`, `.htm`
- Code files: `.js`, `.ts`, `.py`, `.java`, etc.
- Config files: `.json`, `.yaml`, `.yml`, `.toml`, `.ini`
- Any other text format

The server automatically indexes all text files and skips binary files (images, executables, archives).

---

## Configuration

### Finding Your MCP Settings File

The location of your MCP settings file depends on your operating system and AI client:

#### Cline (VS Code Extension)

- **Windows:** `C:\Users\<YOUR_USERNAME>\AppData\Roaming\Code - Insiders\User\globalStorage\saoudrizwan.claude-dev\settings\cline_mcp_settings.json`
- **macOS/Linux:** `~/.config/Code - Insiders/User/globalStorage/saoudrizwan.claude-dev/settings/cline_mcp_settings.json`

#### Claude Desktop

- **Windows:** `C:\Users\<YOUR_USERNAME>\AppData\Roaming\Claude\claude_desktop_config.json`
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Linux:** `~/.config/Claude/claude_desktop_config.json`

### Adding Server Configuration

Open your MCP settings file and add the following entry to the `mcpServers` object:

```json
{
  "mcpServers": {
    "anything-to-mcp": {
      "command": "node",
      "args": ["<FULL_PATH_TO_REPO>/build/index.js"],
      "type": "stdio",
      "disabled": false
    }
  }
}
```

**Important:** Replace `<FULL_PATH_TO_REPO>` with the absolute path to your local AnythingToMCP repository:

**Windows Example:**
```json
{
  "args": ["D:/projects/AnythingToMCP/build/index.js"]
}
```

**macOS/Linux Example:**
```json
{
  "args": ["/Users/yourname/AnythingToMCP/build/index.js"]
}
```

### Complete Configuration Example

Here's a complete example with other MCP servers:

```json
{
  "mcpServers": {
    "anything-to-mcp": {
      "command": "node",
      "args": ["D:/projects/AnythingToMCP/build/index.js"],
      "type": "stdio",
      "disabled": false
    },
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/allowed/directory"],
      "type": "stdio",
      "disabled": false
    }
  }
}
```

### Applying Configuration

After saving your configuration:

1. **Restart your AI assistant** (Cline/Claude Desktop)
2. The MCP server will automatically start when needed
3. You should see tools available in your chat interface
4. Check the server output (in terminal/logs) to confirm files are being indexed

---

## Available Tools

AnythingToMCP provides four tools for accessing your documentation:

### 1. `get_documentation`

Retrieves the content of a specific documentation file with optional HTML parsing.

**Parameters:**

| Parameter   | Type    | Required | Description |
|-------------|----------|-----------|-------------|
| `path`      | string   | Yes       | Path to the documentation file (including extension) |
| `parse_html` | boolean  | No        | If true and file contains HTML, strips HTML tags. Default: true |

**Example Path Format:**
```
api/reference/classes/RootApiException.md
html-docs/tutorial.html
config/settings.json
```

**Returns:**
```json
{
  "content": "File content (HTML stripped if parse_html=true, raw if parse_html=false)",
  "metadata": {
    "fileType": "md",
    "category": "doc",
    "containsHtml": true,
    "size": 1234
  }
}
```

**Use Cases:**
- Getting detailed information about a specific topic
- Reading documentation for a specific API component
- Looking up examples and code snippets
- Getting clean text from HTML files (`parse_html: true`)
- Preserving HTML code blocks (`parse_html: false`)

**HTML Parsing Options:**
- `parse_html: true` - Strips all HTML tags, returns clean plain text (great for reading)
- `parse_html: false` - Returns raw content with HTML preserved (great for code examples)

---

### 2. `list_directory`

Lists files and directories in a specific documentation directory.

**Parameters:**

| Parameter | Type   | Required | Description |
|-----------|--------|----------|-------------|
| `path`    | string | No       | Path to the directory (relative to DOCS root). Defaults to root if not provided. |

**Example Paths:**
- `""` or omitted → List root directory
- `"api/reference/classes"` → List classes directory
- `"html-docs"` → List HTML documentation directory

**Returns:**
```json
[
  "RootApiException.md",
  "tutorial.html",
  "subdirectory"
]
```

**Use Cases:**
- Exploring documentation structure
- Finding what files are available in a category
- Navigating to find specific documentation
- Discovering new files added to your DOCS folder

---

### 3. `search_documentation`

Searches across all documentation files for matching file names and paths.

**Parameters:**

| Parameter | Type   | Required | Description |
|-----------|--------|----------|-------------|
| `query`   | string | Yes      | Search query (case-insensitive) |

**Behavior:**
- Searches both file names and full directory paths
- Case-insensitive matching
- Returns all matching files

**Returns:**
```json
[
  {
    "path": "api/reference/RootApiException.md",
    "fileType": "md",
    "category": "doc",
    "containsHtml": true
  },
  {
    "path": "config/settings.json",
    "fileType": "json",
    "category": "config",
    "containsHtml": false
  }
]
```

**Use Cases:**
- Finding all files related to a specific topic
- Discovering documentation for a concept
- Quickly locating relevant files
- Finding configuration or API files by name

---

### 4. `search_content`

Searches within the actual content of all documentation files. Returns line-based context snippets, HTML detection status, and supports exact phrase matching.

**Parameters:**

| Parameter        | Type    | Required | Description |
|-----------------|---------|----------|-------------|
| `query`         | string  | Yes      | Search query - keyword or space-separated terms |
| `limit`         | number  | No       | Maximum number of results to return (default: 20) |
| `includeSnippet` | boolean | No       | Include context snippets around matches (default: true) |
| `linesBefore`    | number  | No       | Number of lines to show before matching line (default: 5) |
| `linesAfter`     | number  | No       | Number of lines to show after matching line (default: 5) |
| `phraseMode`     | boolean | No       | If true, searches for exact phrase (default: false) |
| `matchMode`      | string  | No       | Match mode for word searches: "any" (default, matches any word) or "all" (matches all words with AND logic). Only applies when phraseMode is false. |
| `wordBoundaries` | boolean | No       | If true, matches whole words only (prevents "auth" from matching "authentication"). Default: true. |
| `scoringMode`    | string  | No       | Scoring algorithm: "count" (default, raw match count) or "tfidf" (TF-IDF weighting, prioritizes rare terms). Only applies when phraseMode is false. |

**Behavior:**
- Searches within actual file content (not just filenames)
- Case-insensitive matching
- Returns files containing the query with match count
- Optionally includes line-based context snippets
- **Phrase Mode**: When enabled, only matches exact phrases instead of individual words

**Phrase Mode vs Word Mode:**
- `phraseMode: false` (default) - Splits query into words, finds files containing ANY of the words
  - Query: "api server" → finds files with "api" OR "server"
  - Good for broad searches
  - May return many results with common words like "the", "a", "of"
- `phraseMode: true` - Searches for exact phrase only
  - Query: "api server" → only finds files with "api server" together
  - Perfect for precise searches, technical terms, code snippets
  - Eliminates noise from common words

**Match Mode:**
- `matchMode: "any"` (default) - Files match if they contain ANY of the search terms (OR logic)
  - Query: "api server error" → finds files with "api" OR "server" OR "error"
  - Good for broad searches when any term is relevant
- `matchMode: "all"` - Files match only if they contain ALL of the search terms (AND logic)
  - Query: "api server error" → only finds files that have "api" AND "server" AND "error"
  - Good for narrowing results when all terms must be present
- Only applies when `phraseMode: false`

**Word Boundaries:**
- `wordBoundaries: true` (default) - Matches whole words only using word boundary regex
  - Prevents partial matches like "auth" matching "authentication" or "authorization"
  - Recommended for most searches to avoid false positives
- `wordBoundaries: false` - Uses substring matching (legacy behavior)
  - "auth" will match "authentication", "authorization", etc.
  - Useful when searching for partial terms or code snippets where word boundaries aren't desired

**Scoring Mode (TF-IDF):**
- `scoringMode: "count"` (default) - Ranks results by raw match count (number of occurrences)
  - Simple, fast, good for broad searches
  - Large files with many mentions of common terms rank higher
- `scoringMode: "tfidf"` - Uses TF-IDF (Term Frequency-Inverse Document Frequency) weighting
  - Prioritizes documents where search terms are *relatively rare* across the corpus
  - Technical terms (e.g., "ctypes", "asyncio") get higher weights than common words
  - The actual documentation for a topic ranks higher than files that merely mention it
  - Example: Searching "ctypes library" with TF-IDF ranks the ctypes library docs first; count mode ranks the changelog (which mentions ctypes many times) first
  - Recommended for technical documentation repositories with 100+ files
- Only applies when `phraseMode: false`

**Returns:**
```json
{
  "matches": [
    {
      "path": "api/reference/RootApiException.md",
      "fileType": "md",
      "category": "doc",
      "containsHtml": true,
      "matchCount": 15,
      "snippet": "...5 lines before...\napi call request\n...5 lines after..."
    }
  ],
  "total": 1,
  "query": "api call request",
  "searchTerms": ["api", "call", "request"],
  "phraseMode": false,
  "matchMode": "any",
  "wordBoundaries": true,
  "scoringMode": "count"
}
```

**Note on HTML Tag Stripping:**
If your documentation contains HTML markup (like HTML documentation files), the content is searched as-is. Use `get_documentation` with `parse_html: true` to get clean text.

**Use Cases:**
- Finding documentation about specific concepts or topics
- Locating where a particular functionality is explained
- Discovering which files discuss certain features
- Searching for exact code snippets or technical terms (use phraseMode)

---

## Usage Examples

### Example 1: Getting Started

**User:** "Show me the getting started tutorial"

**AI Assistant Response:**
```
I'll retrieve the getting started tutorial for you.

[Uses get_documentation with path "html-docs/tutorial-getting-started.html", parse_html: true]

Getting Started Tutorial
... [full content]
```

---

### Example 2: Exploring Documentation

**User:** "What documentation files are available for API references?"

**AI Assistant Response:**
```
Let me list the API reference directory.

[Uses list_directory with path "api"]

Directory contents:
- v1-reference.md
- v2-reference.html
```

---

### Example 3: Finding Files by Name

**User:** "Find all files about configuration"

**AI Assistant Response:**
```
Let me search for configuration-related files.

[Uses search_documentation with query "config"]

Found 5 files:
- config/production.ini
- config/settings.json
- config/environment.yaml
- api/v1-reference.md
- guides/authentication-guide.md
```

---

### Example 4: Complex Query Workflow

**User:** "I need to understand the exception handling system. First search for files, then get the main exception documentation."

**AI Assistant Response:**
```
Let me search for exception-related files first.

[Uses search_documentation with query "exception"]

Found 3 files:
- api/v1-reference.md
- html-docs/advanced-topics.html
- guides/authentication-guide.md

Let me get the main exception documentation:

[Uses get_documentation with path "html-docs/advanced-topics.html", parse_html: true]

Advanced Topics
... [full content with HTML stripped]
```

---

### Example 5: Content Search (Word Mode)

**User:** "Find all documentation about error handling"

**AI Assistant Response:**
```
Let me search for "error handling" in documentation content.

[Uses search_content with query "error handling", phraseMode: false]

Found 3 files:
1. html-docs/advanced-topics.html (matchCount: 12)
   - Contains HTML
   Snippet:
     ...5 lines before...
     Comprehensive Error Handling
     Build resilient applications...
     ...5 lines after...

2. guides/authentication-guide.md (matchCount: 3)
   - Contains HTML
   Snippet:
     ...5 lines before...
     Handle authentication errors gracefully
     ...5 lines after...

3. api/v1-reference.md (matchCount: 2)
   - No HTML
   Snippet:
     ...5 lines before...
     Error: VALIDATION_ERROR
     ...5 lines after...
```

---

### Example 6: Content Search (Phrase Mode)

**User:** "Find documentation that mentions 'exponential backoff' exactly"

**AI Assistant Response:**
```
Let me search for the exact phrase "exponential backoff".

[Uses search_content with query "exponential backoff", phraseMode: true]

Found 2 files:
1. html-docs/advanced-topics.html (matchCount: 1)
   - Contains HTML
   Snippet:
     ...3 lines before...
     Implementing Exponential Backoff
     A strategy that progressively increases...
     ...3 lines after...

2. guides/quick-start.md (matchCount: 1)
   - No HTML
   Snippet:
     ...3 lines before...
     Implement exponential backoff
     ...3 lines after...
```

---

### Example 7: Searching with HTML Parsing

**User:** "Show me the HTML tutorial but with HTML stripped for easy reading"

**AI Assistant Response:**
```
[Uses get_documentation with path "html-docs/tutorial-getting-started.html", parse_html: true]

Getting Started Guide
... [content with HTML tags removed]
```

**User:** "Now show me the raw HTML version to see the code structure"

**AI Assistant Response:**
```
[Uses get_documentation with path "html-docs/tutorial-getting-started.html", parse_html: false]

<!DOCTYPE html>
<html>
<head>... [raw HTML content with code blocks preserved]
```

---

### Example 8: Avoiding Common Word Noise

**User:** "Search for 'the api server'" 

**AI Assistant Response:**
```
Let me search for "the api server" with phrase mode to avoid noise.

[Uses search_content with query "the api server", phraseMode: true]

Found 1 file:
- html-docs/advanced-topics.html (matchCount: 1)
   Snippet:
     ...3 lines before...
     Rate Limiting and Throttling
     Understanding and implementing...
     ...3 lines after...

Note: Phrase mode prevented matching "the" in hundreds of files.
```

---

## Advanced Features

### HTML Detection and Parsing

The server intelligently detects HTML content and lets you choose how to handle it:

**HTML Check Enabled For:**
- Documentation files (`.md`, `.rst`, `.txt`)
- Web files (`.html`, `.htm`, `.xml`)
- Template files (`.ejs`, `.pug`, `.hbs`, etc.)

**HTML Check Skipped For:**
- Data/Config files (`.json`, `.yaml`, `.toml`, `.ini`) - HTML is likely data
- Code files (`.js`, `.ts`, `.py`, `.java`, etc.) - HTML strings are code
- CSS/Styles - HTML is syntax

**Why This Matters:**
- JSON like `{"html": "<p>content</p>"` won't be flagged as HTML file
- Markdown with embedded HTML will be detected correctly
- HTML documentation files are properly identified

**Parsing Options:**
1. **Strip HTML (`parse_html: true`)**
   - Removes all HTML tags (`<div>`, `<span>`, etc.)
   - Preserves text content
   - Collapses whitespace
   - Returns clean, readable text
   - Perfect for LLMs to read documentation

2. **Preserve HTML (`parse_html: false`)**
   - Returns raw content with all tags intact
   - Preserves code blocks and HTML structure
   - Great for viewing original formatting
   - Useful for code examples with embedded HTML

### Phrase Mode

**What is Phrase Mode?**

Phrase mode allows you to search for exact phrases instead of individual words. This is crucial for avoiding noise from common words.

**When to Use Phrase Mode:**

✅ **Use Phrase Mode (`phraseMode: true`) when:**
- Searching for technical terms or code snippets
- You know the exact phrase you want
- Searching for specific configuration keys
- Looking for exact error messages
- Searching for method names or API endpoints
- Your query contains common words like "the", "a", "of", "in"

❌ **Don't Use Phrase Mode when:**
- You want broad discovery
- You're not sure of exact phrasing
- You want to find related concepts
- Your query has multiple unrelated terms

**Examples:**

```
❌ Word Mode: "api call request"
   → Finds 500+ files (matches "api", "call", "request" anywhere)
   → Results flooded with common words

✅ Phrase Mode: "api call request"
   → Finds 5 files (exact phrase match only)
   → Precise, relevant results

❌ Word Mode: "the configuration"
   → Finds 800+ files (almost every file has "the" or "configuration")

✅ Phrase Mode: "the configuration"
   → Finds 3 files (exact phrase only)
   → Focused results
```

### File Categorization

Files are automatically categorized by extension:

| Category    | Extensions                          |
|-------------|-------------------------------------|
| `doc`       | `.md`, `.rst`, `.adoc`, `.txt` |
| `web`       | `.html`, `.htm`, `.xml`, `.css` |
| `javascript` | `.js`, `.jsx`, `.ts`, `.tsx` |
| `script`    | `.py`, `.rb`, `.php`, `.pl` |
| `shell`     | `.sh`, `.bash`, `.zsh`, `.ps1` |
| `c-family`   | `.c`, `.cpp`, `.h`, `.cs` |
| `compiled`   | `.rs`, `.go` |
| `jvm`        | `.java`, `.scala`, `.kt` |
| `config`     | `.json`, `.yaml`, `.yml`, `.ini` |
| `database`   | `.sql` |
| `devops`     | `Dockerfile`, `Makefile` |
| `template`   | `.ejs`, `.pug`, `.hbs` |
| `log`        | `.log` |
| `data`       | `.csv`, `.tsv` |

### Boundary Safety in Snippets

The server automatically handles edge cases for line-based snippets:

**Examples:**
- Match at file start: Shows 0 lines before, 5 lines after
- Match at file end: Shows 5 lines before, 0 lines after
- Small file (3 lines total): Shows all 3 lines
- Match in middle: Shows 5 lines before and after
- Truncated content: Shows `...` to indicate missing context

---

## Troubleshooting

### Server Won't Start

**Problem:** AI assistant reports connection errors.

**Solutions:**

1. **Check the path in configuration:**
   - Ensure the path is absolute (not relative)
   - Verify the path points to `build/index.js`, not `src/index.ts`
   - On Windows, use forward slashes `/` or escaped backslashes `\\`

2. **Verify the build exists:**
   ```bash
   ls build/index.js  # macOS/Linux
   dir build\index.js # Windows
   ```
   
   If it doesn't exist, rebuild:
   ```bash
   npm run build
   ```

3. **Check file permissions:**
   The build script should set executable permissions. If needed:
   ```bash
   chmod +x build/index.js  # macOS/Linux
   ```

4. **Check terminal/logs for indexing messages:**
   You should see: `Indexed X documentation files`
   If you see `0 files`, check your DOCS folder path

### Tools Not Appearing

**Problem:** Configuration is correct but tools don't appear.

**Solutions:**

1. **Restart your AI assistant** - MCP servers load on startup
2. **Check for JSON syntax errors** in the configuration file
3. **Verify `"disabled": false`** in the server config
4. **Check AI assistant logs** for connection errors
5. **Verify the server name** matches what you configured

### "Documentation file not found" Error

**Problem:** `get_documentation` returns a file not found error.

**Solutions:**

1. **Verify the path format:**
   - Include the file extension (`.md`, `.html`, etc.)
   - Use forward slashes `/` even on Windows
   - Ensure path is relative to the DOCS directory (don't include `DOCS/` prefix)
   - Check for typos in the path

2. **List the directory first** to find the correct file name:
   ```
   [Use list_directory to see what files are available]
   ```

### Search Returns No Results

**Problem:** `search_content` or `search_documentation` returns empty results.

**Solutions:**

1. **Try a simpler query** - Use partial matches instead of exact phrases
2. **Check for typos** in the search term
3. **Try different keywords** related to the concept
4. **Check if files are indexed** - Look for "Indexed X documentation files" message
5. **Try phrase mode** for exact matches (`phraseMode: true`)

### HTML Not Being Detected

**Problem:** File has HTML but `containsHtml` is false.

**Solutions:**

1. **Check file extension** - HTML detection is skipped for some file types
2. **Verify content** - Use `get_documentation` with `parse_html: false` to see raw content
3. **File type expectations** - Code files (`.js`, `.ts`, etc.) won't have HTML detection

### Phrase Mode Not Working

**Problem:** `phraseMode: true` still returns too many results.

**Solutions:**

1. **Check query spelling** - Ensure exact phrase matches what you want
2. **Use more specific terms** - Add context to make phrase unique
3. **Verify phraseMode parameter** - Ensure it's set to `true`, not `"true"` (string)
4. **Test with simpler phrase** - Start with a unique technical term

---

## Tips for Effective Use

### 1. Use Search Before Navigation

Start with `search_documentation` or `search_content` to find relevant files, then use `get_documentation` to read specific files.

### 2. Explore Structure

Use `list_directory` to understand how your documentation is organized, especially when looking for categories.

### 3. Combine Tools

The tools work best together:
- **Search** → Find files by name or content
- **List** → See what's in a directory
- **Get** → Read the actual content

### 4. Use Partial Queries

When searching filenames, use partial terms:
- `"channel"` instead of `"ChannelMessage"`
- `"enum"` instead of `"enumeration"`
- `"client"` instead of `"ChannelClient"`

### 5. Leverage Phrase Mode

Use `phraseMode: true` for:
- Technical terms: `"exponential backoff"`, `"rate limiting"`
- Code snippets: `"data-cache-key"`, `"fetchProducts()"`
- Configuration keys: `"api.baseUrl"`, `"maxRetries"`
- Error messages: `"Invalid input parameters"`, `"Authentication failed"`

### 6. Choose HTML Parsing Wisely

- Use `parse_html: true` when reading documentation (cleaner text for LLM)
- Use `parse_html: false` when viewing code examples (preserves HTML structure)

### 7. Start Broad, Then Narrow

1. Search with word mode to find related files
2. Use phrase mode to find specific mentions
3. Get individual files to read details

---

## Development

### Rebuilding Server

If you make changes to the source code:

```bash
npm run build
```

### Adding New Documentation

Simply add files to the `DOCS/` folder:
- Any text-based format is supported
- The server automatically reindexes on startup
- No configuration changes needed

### Customizing HTML Detection

To modify HTML detection behavior, edit `src/index.ts`:
- Modify `HTML_CHECK_EXTENSIONS` set to add/remove file types
- Modify `SKIP_HTML_CHECK_EXTENSIONS` set to adjust skipping logic

---

## Support

For issues, questions, or contributions:

- **GitHub Repository:** https://github.com/cyberofficial/AnythingToMCP
- **Issues:** Report bugs or feature requests in GitHub Issues
- **Documentation:** See [README.md](README.md) for overview and features
