import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { parseTypeScriptFile } from '../parser/ts-parser.js';
import { parsePrismaSchema } from '../parser/prisma-parser.js';
import { ParsedFile, ParsedPrismaSchema } from '../parser/types.js';
import { FileCache } from './file-cache.js';
import { DependencyGraph } from '../graph/dependency-graph.js';
import { serializeContext, SerializedContext } from '../ctx/serializer.js';

export interface ScanResult {
  graph: DependencyGraph;
  context: SerializedContext;
  scannedFilesCount: number;
  addedCount: number;
  modifiedCount: number;
  deletedCount: number;
  unchangedCount: number;
  durationMs: number;
  isIncremental: boolean;
}

const SENSITIVE_PATTERNS = [
  /^\.env(\..+)?$/i,
  /\.(pem|key|cert|pfx|pkcs12)$/i,
  /^id_rsa.*$/i,
  /^credentials\.json$/i,
  /^secrets?\.json$/i,
  /^secrets?\.txt$/i,
];

export function isSensitiveFile(filename: string): boolean {
  const base = path.basename(filename);
  return SENSITIVE_PATTERNS.some(pat => pat.test(base));
}

function loadIgnorePatterns(projectRoot: string): string[] {
  const patterns: string[] = [];
  const files = ['.ctxignore', '.gitignore'];
  for (const f of files) {
    const p = path.join(projectRoot, f);
    if (fs.existsSync(p)) {
      try {
        const content = fs.readFileSync(p, 'utf8');
        const lines = content
          .split(/\r?\n/)
          .map(l => l.trim())
          .filter(l => l && !l.startsWith('#'));
        patterns.push(...lines);
      } catch {}
    }
  }
  return patterns;
}

export function getAllSourceFiles(dir: string, baseDir: string = dir): string[] {
  let results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  const ignorePatterns = loadIgnorePatterns(baseDir);
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');

    // Check sensitive file security rule
    if (isSensitiveFile(entry.name)) {
      continue;
    }

    if (entry.isDirectory()) {
      if (
        entry.name === 'node_modules' ||
        entry.name === '.git' ||
        entry.name === '.ctx' ||
        entry.name === 'dist' ||
        entry.name === 'build' ||
        entry.name === '.next' ||
        entry.name === 'coverage'
      ) {
        continue;
      }
      results = results.concat(getAllSourceFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      // Check ignore rules if any
      const isIgnored = ignorePatterns.some(pattern => {
        const cleanPat = pattern.replace(/^\//, '').replace(/\/$/, '');
        return relPath === cleanPat || relPath.startsWith(cleanPat + '/');
      });

      if (isIgnored) continue;

      if (
        relPath.endsWith('.ts') ||
        relPath.endsWith('.tsx') ||
        relPath.endsWith('.js') ||
        relPath.endsWith('.jsx') ||
        relPath.endsWith('.prisma')
      ) {
        results.push(relPath);
      }
    }
  }

  return results;
}

export class IncrementalScanner {
  private cache: FileCache;
  private projectRoot: string;

  constructor(projectRoot: string) {
    this.projectRoot = path.resolve(projectRoot);
    this.cache = new FileCache(this.projectRoot);
  }

  /**
   * Scans the project files, utilizing cache for incremental speedups
   */
  public scan(forceFull: boolean = false): ScanResult {
    const startTime = performance.now();
    const currentFiles = getAllSourceFiles(this.projectRoot);
    const currentFileSet = new Set(currentFiles);

    let addedCount = 0;
    let modifiedCount = 0;
    let deletedCount = 0;
    let unchangedCount = 0;

    const parsedFiles: ParsedFile[] = [];
    let prismaSchema: ParsedPrismaSchema | undefined = this.cache.getPrismaSchema();

    // 1. Detect deleted files from manifest
    for (const cachedFile of Object.keys(this.cache.manifest.files)) {
      if (!currentFileSet.has(cachedFile)) {
        this.cache.remove(cachedFile);
        deletedCount++;
      }
    }

    // 2. Process current files
    for (const relPath of currentFiles) {
      const fullPath = path.join(this.projectRoot, relPath);
      const stat = fs.statSync(fullPath);
      const content = fs.readFileSync(fullPath, 'utf8');
      const hash = crypto.createHash('sha256').update(content).digest('hex');

      if (relPath.endsWith('.prisma')) {
        const cachedSchema = this.cache.getPrismaSchema();
        if (forceFull || !cachedSchema || cachedSchema.contentHash !== hash) {
          prismaSchema = parsePrismaSchema(content, relPath);
          this.cache.setPrismaSchema(prismaSchema);
          modifiedCount++;
        } else {
          prismaSchema = cachedSchema;
          unchangedCount++;
        }
        continue;
      }

      const cached = this.cache.get(relPath);

      if (!forceFull && cached && cached.hash === hash && cached.parsedFile) {
        // Unchanged
        parsedFiles.push(cached.parsedFile);
        unchangedCount++;
      } else {
        // Needs parsing (added or modified)
        if (!cached) {
          addedCount++;
        } else {
          modifiedCount++;
        }

        const parsed = parseTypeScriptFile(content, relPath, this.projectRoot);
        parsedFiles.push(parsed);
        this.cache.set(relPath, hash, stat.mtimeMs, parsed);
      }
    }

    // 3. Save cache
    this.cache.save();

    // 4. Build Dependency Graph
    const graph = new DependencyGraph();
    graph.build(parsedFiles, prismaSchema);

    // 5. Serialize .ctx
    const projectName = path.basename(this.projectRoot);
    const context = serializeContext(graph, { projectName });

    // Write project.ctx and .ctx/project.ctx
    const ctxFilePath = path.join(this.projectRoot, 'project.ctx');
    fs.writeFileSync(ctxFilePath, context.content, 'utf8');

    const durationMs = performance.now() - startTime;

    return {
      graph,
      context,
      scannedFilesCount: currentFiles.length,
      addedCount,
      modifiedCount,
      deletedCount,
      unchangedCount,
      durationMs,
      isIncremental: !forceFull,
    };
  }
}
