#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { fileURLToPath } from 'url';

// File type constants
const TEXT_EXTENSIONS = new Set([
  // Documentation
  'md', 'markdown', 'rst', 'adoc', 'txt', 'text',
  // Web
  'html', 'htm', 'css', 'scss', 'sass', 'less', 'xml', 'xhtml',
  // JavaScript/TypeScript
  'js', 'jsx', 'ts', 'tsx', 'vue', 'svelte',
  // Python/Scripting
  'py', 'rb', 'php', 'pl', 'sh', 'bash', 'zsh', 'fish', 'ps1',
  // C-family
  'c', 'cpp', 'h', 'hpp', 'cc', 'cxx', 'cs',
  // Rust/Go
  'rs', 'go',
  // Java/Scala
  'java', 'scala', 'kt', 'groovy',
  // Config/Data
  'json', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env',
  // SQL
  'sql',
  // DevOps
  'dockerfile', 'makefile', 'cmakelists.txt',
  // Templates
  'ejs', 'pug', 'hbs', 'mustache', 'twig', 'erb',
  // Other
  'log', 'csv', 'tsv', 'gitignore', 'gitattributes',
]);

const BINARY_EXTENSIONS = new Set([
  // Images
  'png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'webp', 'svg', 'tiff', 'tif',
  // Archives
  'zip', '7z', 'rar', 'tar', 'gz', 'bz2', 'xz', 'lzma',
  // Executables
  'exe', 'dll', 'so', 'dylib', 'app', 'msi', 'deb', 'rpm', 'dmg',
  // Documents
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp',
  // Media
  'mp3', 'mp4', 'avi', 'mov', 'wav', 'flac', 'ogg', 'wmv', 'mkv', 'flv',
  // Fonts
  'ttf', 'otf', 'woff', 'woff2', 'eot',
  // Other binary
  'bin', 'dat', 'db', 'sqlite', 'sqlite3',
  // Compiled
  'class', 'pyc', 'pyo', 'o', 'a', 'lib',
]);

// Files that should have HTML checked
const HTML_CHECK_EXTENSIONS = new Set([
  'md', 'markdown', 'rst', 'adoc', 'txt', 'text',
  'html', 'htm', 'xml', 'xhtml',
  'ejs', 'pug', 'hbs', 'mustache', 'twig', 'erb',
]);

// Files to skip HTML check (data/config files where HTML might be data)
const SKIP_HTML_CHECK_EXTENSIONS = new Set([
  'json', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env',
  'js', 'jsx', 'ts', 'tsx', 'py', 'rb', 'php', 'java', 'cpp', 'c', 'h', 'go', 'rs', 'cs',
  'css', 'scss', 'sass', 'less', 'sql',
]);

interface DocFile {
  fileName: string;
  fullPath: string;
  extension: string;
  category: string;
  containsHtml?: boolean;
  size: number;
}

interface SearchMatch {
  path: string;
  fileType: string;
  category: string;
  containsHtml: boolean;
  matchCount: number;
  snippet?: string;
}

interface GetDocResult {
  content: string;
  metadata: {
    fileType: string;
    category: string;
    containsHtml: boolean;
    size: number;
  };
}

class UniversalDocsServer {
  private server: Server;
  private docsPath: string;
  private indexedFiles: Map<string, DocFile> = new Map();

  constructor() {
    const scriptPath = fileURLToPath(import.meta.url);
    const scriptDir = path.dirname(scriptPath);
    const projectRoot = path.resolve(scriptDir, '..');
    this.docsPath = path.join(projectRoot, 'DOCS');
    
    this.server = new Server(
      {
        name: 'anything-to-mcp',
        version: '1.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.indexFiles();
    this.setupToolHandlers();
    this.setupErrorHandling();
  }

  private getCategory(extension: string): string {
    const ext = extension.toLowerCase();
    
    if (['md', 'markdown', 'rst', 'adoc', 'txt', 'text'].includes(ext)) return 'doc';
    if (['html', 'htm', 'xml', 'xhtml', 'css', 'scss', 'sass', 'less'].includes(ext)) return 'web';
    if (['js', 'jsx', 'ts', 'tsx', 'vue', 'svelte'].includes(ext)) return 'javascript';
    if (['py', 'rb', 'php', 'pl'].includes(ext)) return 'script';
    if (['sh', 'bash', 'zsh', 'fish', 'ps1'].includes(ext)) return 'shell';
    if (['c', 'cpp', 'h', 'hpp', 'cc', 'cxx', 'cs'].includes(ext)) return 'c-family';
    if (['rs', 'go'].includes(ext)) return 'compiled';
    if (['java', 'scala', 'kt', 'groovy'].includes(ext)) return 'jvm';
    if (['json', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env'].includes(ext)) return 'config';
    if (['sql'].includes(ext)) return 'database';
    if (['dockerfile', 'makefile', 'cmakelists.txt'].includes(ext)) return 'devops';
    if (['ejs', 'pug', 'hbs', 'mustache', 'twig', 'erb'].includes(ext)) return 'template';
    if (['log'].includes(ext)) return 'log';
    if (['csv', 'tsv'].includes(ext)) return 'data';
    
    return 'other';
  }

  private isBinaryFile(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase().replace(/^\./, '');
    
    // Check black list first
    if (BINARY_EXTENSIONS.has(ext)) {
      return true;
    }
    
    // Check white list
    if (TEXT_EXTENSIONS.has(ext)) {
      return false;
    }
    
    // Unknown extension - try to read and check
    try {
      const buffer = fs.readFileSync(filePath);
      // Check for binary content (look for null bytes)
      if (buffer.includes(0)) {
        return true;
      }
      // Try to decode as UTF-8
      buffer.toString('utf-8');
      return false;
    } catch {
      // If we can't read it, assume binary
      return true;
    }
  }

  private detectHtmlContent(content: string, extension: string): boolean {
    // Skip HTML check for data/config files
    if (SKIP_HTML_CHECK_EXTENSIONS.has(extension.toLowerCase())) {
      return false;
    }
    
    // Check for HTML elements
    const htmlRegex = /<[a-z][\s\S]*?>/i;
    return htmlRegex.test(content);
  }

  private stripHtmlTags(content: string): string {
    return content
      .replace(/<[^>]+>/g, ' ') // Replace tags with space
      .replace(/\s+/g, ' ')       // Collapse multiple spaces
      .replace(/^ +| +$/gm, '')  // Trim lines
      .replace(/\n\s*\n/g, '\n') // Remove empty lines
      .trim();
  }

  private indexFiles(): void {
    console.error(`Indexing documentation from: ${this.docsPath}`);
    if (!fs.existsSync(this.docsPath)) {
      console.error(`Error: DOCS directory not found at ${this.docsPath}`);
      return;
    }

    this.indexDirectoryRecursive(this.docsPath, '');
    console.error(`Indexed ${this.indexedFiles.size} documentation files`);
  }

  private indexDirectoryRecursive(dirPath: string, relativePath: string): void {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      const entryRelativePath = relativePath ? path.join(relativePath, entry.name) : entry.name;

      // Handle directories and symbolic links to directories
      if (entry.isDirectory() || entry.isSymbolicLink()) {
        try {
          // For symbolic links, check if it points to a directory
          const isLink = entry.isSymbolicLink();
          const stats = fs.statSync(fullPath);
          if (stats.isDirectory()) {
            this.indexDirectoryRecursive(fullPath, entryRelativePath);
          }
        } catch (err) {
          // Skip broken links or inaccessible paths
          continue;
        }
      } else if (entry.isFile()) {
        // Skip binary files
        if (this.isBinaryFile(fullPath)) {
          continue;
        }

        const extension = path.extname(entry.name).toLowerCase().replace(/^\./, '');
        const stats = fs.statSync(fullPath);
        
        const docFile: DocFile = {
          fileName: entry.name,
          fullPath: entryRelativePath.replace(/\\/g, '/'),
          extension,
          category: this.getCategory(extension),
          size: stats.size,
        };

        // Detect HTML content for relevant file types
        if (HTML_CHECK_EXTENSIONS.has(extension)) {
          try {
            const content = fs.readFileSync(fullPath, 'utf-8');
            docFile.containsHtml = this.detectHtmlContent(content, extension);
          } catch {
            docFile.containsHtml = false;
          }
        } else {
          docFile.containsHtml = false;
        }

        this.indexedFiles.set(docFile.fullPath, docFile);
      }
    }
  }

  private setupToolHandlers(): void {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'get_documentation',
          description: 'Retrieve a specific documentation file by path. Supports all text-based file types including Markdown, HTML, code files, configs, and more.',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the documentation file including extension, e.g., "bot/api/reference/classes/RootApiException.md" or "config/settings.json"',
              },
              parse_html: {
                type: 'boolean',
                description: 'If true and the file contains HTML elements, strips HTML tags and returns plain text. If false, returns raw content unmodified. Default: true',
                default: true,
              },
            },
            required: ['path'],
          },
        },
        {
          name: 'list_directory',
          description: 'List files and directories in a documentation directory',
          inputSchema: {
            type: 'object',
            properties: {
              path: {
                type: 'string',
                description: 'Path to the directory (relative to DOCS root), defaults to root',
              },
            },
            required: [],
          },
        },
        {
          name: 'search_content',
          description: 'Search within the content of all documentation files. Returns line-based context snippets around matches and HTML detection status.',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Search query - keyword or space-separated terms to search within file contents',
              },
              limit: {
                type: 'number',
                description: 'Maximum number of results to return (default: 20)',
              },
              includeSnippet: {
                type: 'boolean',
                description: 'Include context snippets around matches (default: true)',
                default: true,
              },
              linesBefore: {
                type: 'number',
                description: 'Number of lines to show before matching line (default: 5)',
                default: 5,
              },
              linesAfter: {
                type: 'number',
                description: 'Number of lines to show after matching line (default: 5)',
                default: 5,
              },
              phraseMode: {
                type: 'boolean',
                description: 'If true, searches for exact phrase instead of individual words (default: false). Use this to avoid matches on common words like "the", "a", "of".',
                default: false,
              },
            },
            required: ['query'],
          },
        },
        {
          name: 'search_documentation',
          description: 'Search across all documentation files by filename and path (case-insensitive)',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Search query - matches against file names and full paths (case-insensitive)',
              },
            },
            required: ['query'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'get_documentation':
            return this.handleGetDocumentation(args);
          case 'list_directory':
            return this.handleListDirectory(args);
          case 'search_documentation':
            return this.handleSearchDocumentation(args);
          case 'search_content':
            return this.handleSearchContent(args);
          default:
            throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
      } catch (error) {
        if (error instanceof McpError) {
          throw error;
        }
        throw new McpError(
          ErrorCode.InternalError,
          `Error executing tool ${name}: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    });
  }

  private handleGetDocumentation(args: any) {
    const filePath = args.path as string;
    const parseHtml = (args.parse_html as boolean) ?? true;

    if (!filePath) {
      throw new McpError(ErrorCode.InvalidParams, 'Path is required');
    }

    const docFile = this.indexedFiles.get(filePath);
    const fullPath = path.join(this.docsPath, filePath);

    if (!docFile || !fs.existsSync(fullPath)) {
      // Find similar paths to help user/LLM
      const suggestions = this.findSimilarPaths(filePath);
      const suggestionMessage = suggestions.length > 0
        ? ` Did you mean one of these?\n  - ${suggestions.join('\n  - ')}`
        : '';

      throw new McpError(
        ErrorCode.InvalidRequest,
        `Documentation file not found: ${filePath}${suggestionMessage}`
      );
    }

    let content = fs.readFileSync(fullPath, 'utf-8');
    let containsHtml = docFile.containsHtml || false;

    // Parse HTML if requested and file contains HTML
    if (parseHtml && containsHtml) {
      content = this.stripHtmlTags(content);
    }

    const result: GetDocResult = {
      content,
      metadata: {
        fileType: docFile.extension,
        category: docFile.category,
        containsHtml,
        size: docFile.size,
      },
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }

  private findSimilarPaths(queryPath: string): string[] {
    const lowerQuery = queryPath.toLowerCase();
    const scores: { path: string; score: number }[] = [];

    for (const file of this.indexedFiles.values()) {
      const filePath = file.fullPath;
      const lowerFilePath = filePath.toLowerCase();

      // Calculate similarity score
      let score = 0;

      // Exact match gets highest priority
      if (lowerFilePath === lowerQuery) {
        score = 100;
      }
      // Contains query
      else if (lowerFilePath.includes(lowerQuery)) {
        score = 80;
      }
      // Query contains the path
      else if (lowerQuery.includes(lowerFilePath)) {
        score = 70;
      }
      // Shared words
      else {
        const queryWords = lowerQuery.split(/[^a-z0-9]/).filter((w) => w.length > 2);
        const pathWords = lowerFilePath.split(/[^a-z0-9]/).filter((w) => w.length > 2);

        const sharedWords = queryWords.filter((w) => pathWords.includes(w));
        score = sharedWords.length * 10;

        // Bonus for partial word matches
        for (const qw of queryWords) {
          for (const pw of pathWords) {
            if (qw.includes(pw) || pw.includes(qw)) {
              score += 5;
            }
          }
        }
      }

      // Penalty for length difference
      const lengthDiff = Math.abs(lowerFilePath.length - lowerQuery.length);
      score -= Math.min(lengthDiff, 50);

      if (score > 0) {
        scores.push({ path: filePath, score });
      }
    }

    // Sort by score and return top 5
    scores.sort((a, b) => b.score - a.score);
    return scores.slice(0, 5).map((s) => s.path);
  }

  private handleListDirectory(args: any) {
    const requestedPath = (args.path as string) || '';
    const fullPath = path.join(this.docsPath, requestedPath);
    
    if (!fs.existsSync(fullPath)) {
      throw new McpError(
        ErrorCode.InvalidRequest,
        `Directory not found: ${requestedPath}`
      );
    }

    if (!fs.statSync(fullPath).isDirectory()) {
      throw new McpError(
        ErrorCode.InvalidRequest,
        `Path is not a directory: ${requestedPath}`
      );
    }

    const entries = fs.readdirSync(fullPath, { withFileTypes: true });
    const names = entries.map((entry) => entry.name);
    
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(names, null, 2),
        },
      ],
    };
  }

  private handleSearchDocumentation(args: any) {
    const query = args.query as string;
    if (!query) {
      throw new McpError(ErrorCode.InvalidParams, 'Query is required');
    }

    const lowerQuery = query.toLowerCase();
    const matches = Array.from(this.indexedFiles.values()).filter(
      (file) =>
        file.fileName.toLowerCase().includes(lowerQuery) ||
        file.fullPath.toLowerCase().includes(lowerQuery)
    );

    const results = matches.map((m) => ({
      path: m.fullPath,
      fileType: m.extension,
      category: m.category,
      containsHtml: m.containsHtml || false,
    }));

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(results, null, 2),
        },
      ],
    };
  }

  private handleSearchContent(args: any) {
    const query = args.query as string;
    if (!query) {
      throw new McpError(ErrorCode.InvalidParams, 'Query is required');
    }

    const limit = (args.limit as number) || 20;
    const includeSnippet = (args.includeSnippet as boolean) ?? true;
    const linesBefore = (args.linesBefore as number) || 5;
    const linesAfter = (args.linesAfter as number) || 5;
    const phraseMode = (args.phraseMode as boolean) || false;

    // Determine search terms based on phraseMode (for response)
    const responseSearchTerms = phraseMode 
      ? [query.toLowerCase()]
      : query.toLowerCase().split(/\s+/).filter((term) => term.length > 0);

    const matches: SearchMatch[] = [];

    for (const file of this.indexedFiles.values()) {
      const fullPath = path.join(this.docsPath, file.fullPath);

      if (!fs.existsSync(fullPath)) continue;

      const content = fs.readFileSync(fullPath, 'utf-8');
      const lowerContent = content.toLowerCase();

      let matchCount: number;
      let searchTerms: string[];

      if (phraseMode) {
        // In phrase mode, search for exact phrase
        const lowerQuery = query.toLowerCase();
        matchCount = this.countOccurrences(lowerContent, lowerQuery);
        searchTerms = [lowerQuery];
      } else {
        // Split query into multiple search terms by spaces
        searchTerms = query.toLowerCase().split(/\s+/).filter((term) => term.length > 0);
        matchCount = this.countOccurrencesMultiple(lowerContent, searchTerms);
      }

      if (matchCount > 0) {
        const match: SearchMatch = {
          path: file.fullPath,
          fileType: file.extension,
          category: file.category,
          containsHtml: file.containsHtml || false,
          matchCount,
        };

        if (includeSnippet) {
          match.snippet = this.extractLineSnippet(content, searchTerms, linesBefore, linesAfter);
        }

        matches.push(match);
      }
    }

    // Sort matches by relevance (match count, descending) before applying limit
    matches.sort((a, b) => b.matchCount - a.matchCount);
    
    // Apply limit to sorted results
    const limitedMatches = matches.slice(0, limit);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            matches: limitedMatches,
            total: limitedMatches.length,
            query,
            searchTerms: responseSearchTerms,
            phraseMode,
          }, null, 2),
        },
      ],
    };
  }

  private extractLineSnippet(
    content: string,
    searchTerms: string[],
    linesBefore: number,
    linesAfter: number
  ): string {
    const lines = content.split('\n');
    const lowerLines = lines.map((l) => l.toLowerCase());

    // Find the first matching line
    let matchLineIndex = -1;
    let matchedTerm = '';

    for (const term of searchTerms) {
      for (let i = 0; i < lowerLines.length; i++) {
        if (lowerLines[i].includes(term)) {
          matchLineIndex = i;
          matchedTerm = term;
          break;
        }
      }
      if (matchLineIndex !== -1) break;
    }

    if (matchLineIndex === -1) return '';

    // Calculate the line range
    const startLine = Math.max(0, matchLineIndex - linesBefore);
    const endLine = Math.min(lines.length - 1, matchLineIndex + linesAfter);

    // Extract the relevant lines
    const snippetLines: string[] = [];
    for (let i = startLine; i <= endLine; i++) {
      snippetLines.push(lines[i]);
    }

    // If there are lines before the match, add ellipsis
    if (startLine > 0) {
      snippetLines.unshift('...');
    }
    // If there are lines after the match, add ellipsis
    if (endLine < lines.length - 1) {
      snippetLines.push('...');
    }

    return snippetLines.join('\n');
  }

  private countOccurrences(content: string, query: string): number {
    let count = 0;
    let position = 0;
    
    while ((position = content.indexOf(query, position)) !== -1) {
      count++;
      position += query.length;
    }
    
    return count;
  }

  private countOccurrencesMultiple(content: string, searchTerms: string[]): number {
    // Count total occurrences of all search terms
    let totalCount = 0;
    for (const term of searchTerms) {
      let position = 0;
      while ((position = content.indexOf(term, position)) !== -1) {
        totalCount++;
        position += term.length;
      }
    }
    return totalCount;
  }

  private extractSnippet(content: string, query: string, contextLength: number): string {
    const lowerContent = content.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const index = lowerContent.indexOf(lowerQuery);
    
    if (index === -1) return '';

    const start = Math.max(0, index - contextLength);
    const end = Math.min(content.length, index + query.length + contextLength);
    
    let snippet = content.substring(start, end);
    
    if (start > 0) snippet = '...' + snippet;
    if (end < content.length) snippet = snippet + '...';
    
    return snippet;
  }

  private extractSnippetMultiple(content: string, searchTerms: string[], contextLength: number): string {
    const lowerContent = content.toLowerCase();
    
    // First, try to find matches in code blocks (prioritized)
    const codeBlockMatch = this.extractFromCodeBlocks(lowerContent, content, searchTerms, contextLength);
    if (codeBlockMatch) {
      return codeBlockMatch;
    }
    
    // If no code block match, fall back to regular content search
    let firstIndex = -1;
    let firstTerm = '';
    
    for (const term of searchTerms) {
      const index = lowerContent.indexOf(term);
      if (index !== -1 && (firstIndex === -1 || index < firstIndex)) {
        firstIndex = index;
        firstTerm = term;
      }
    }
    
    if (firstIndex === -1) return '';

    const start = Math.max(0, firstIndex - contextLength);
    const end = Math.min(content.length, firstIndex + firstTerm.length + contextLength);
    
    let snippet = content.substring(start, end);
    
    if (start > 0) snippet = '...' + snippet;
    if (end < content.length) snippet = snippet + '...';
    
    return snippet;
  }

  private extractFromCodeBlocks(
    lowerContent: string,
    originalContent: string,
    searchTerms: string[],
    contextLength: number
  ): string | null {
    // Match code blocks: ```language ... ``` or <pre> ... </pre>
    const codeBlockRegex = /(?:```[\s\S]*?```|<pre>[\s\S]*?<\/pre>)/g;
    let match;
    let bestMatch: { index: number; term: string; start: number; end: number } | null = null;

    while ((match = codeBlockRegex.exec(lowerContent)) !== null) {
      const blockStart = match.index;
      const blockEnd = codeBlockRegex.lastIndex;
      const block = match[0];

      // Search within this code block
      for (const term of searchTerms) {
        const index = block.indexOf(term);
        if (index !== -1) {
          const absoluteIndex = blockStart + index;
          // Use the earliest found match
          if (!bestMatch || absoluteIndex < bestMatch.index) {
            bestMatch = {
              index: absoluteIndex,
              term,
              start: Math.max(blockStart, absoluteIndex - contextLength),
              end: Math.min(blockEnd, absoluteIndex + term.length + contextLength),
            };
          }
        }
      }
    }

    if (bestMatch) {
      const snippet = originalContent.substring(bestMatch.start, bestMatch.end);
      return 'Code:\n' + snippet;
    }

    return null;
  }

  private setupErrorHandling(): void {
    this.server.onerror = (error) => console.error('[MCP Error]', error);
    process.on('SIGINT', async () => {
      await this.server.close();
      process.exit(0);
    });
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Universal Docs MCP server running on stdio');
  }
}

const server = new UniversalDocsServer();
server.run().catch(console.error);
