# AnythingToMCP - Universal Documentation MCP Server

A universal MCP (Model Context Protocol) server that transforms any documentation folder into a searchable, LLM-friendly repository with support for all text-based file types.

## Overview

AnythingToMCP turns any `DOCS` folder into a searchable knowledge base for AI assistants. It automatically indexes all text-based files (Markdown, HTML, code, configs, etc.) while excluding binary files.

**Perfect for:**
- Technical documentation
- API references
- Code repositories
- Knowledge bases
- Any text-based documentation

## Key Features

- **Universal File Support** - Indexes 40+ text-based file types (.md, .html, .js, .ts, .py, .json, .yaml, .xml, .sql, and more)
- **Binary File Exclusion** - Automatically skips images, executables, archives, and other binary files
- **Smart HTML Detection** - Intelligently detects HTML content while avoiding false positives in data/config files
- **HTML Parsing Option** - Choose between clean plain text or raw HTML preservation
- **Phrase Mode Search** - Search for exact phrases to avoid common word noise
- **Line-Based Context** - Returns contextual snippets around search matches
- **Advanced Search Modes** - Word boundary matching, AND/OR logic (matchMode), and TF-IDF ranking (scoringMode) for precision search

## Quick Start

```bash
# Install dependencies
npm install

# Build project
npm run build
```

## Documentation

- **[HOWTOUSE.md](HOWTOUSE.md)** - Complete setup guide, configuration, and usage instructions

## License

GNU Affero General Public License v3.0 - See [LICENSE](LICENSE) for details.