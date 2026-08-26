import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ParsedFile, ParsedPrismaSchema } from '../parser/types.js';

export interface CacheManifest {
  version: string;
  projectRoot: string;
  lastUpdated: string;
  files: Record<string, {
    hash: string;
    mtimeMs: number;
    parsedFile?: ParsedFile;
  }>;
  prismaSchema?: ParsedPrismaSchema;
}

export class FileCache {
  private manifestPath: string;
  public manifest: CacheManifest;

  constructor(projectRoot: string) {
    const ctxDir = path.join(projectRoot, '.ctx');
    if (!fs.existsSync(ctxDir)) {
      fs.mkdirSync(ctxDir, { recursive: true });
    }
    this.manifestPath = path.join(ctxDir, 'manifest.json');
    this.manifest = this.loadManifest(projectRoot);
  }

  private loadManifest(projectRoot: string): CacheManifest {
    if (fs.existsSync(this.manifestPath)) {
      try {
        const raw = fs.readFileSync(this.manifestPath, 'utf8');
        return JSON.parse(raw);
      } catch {
        // Fallback if corrupted
      }
    }
    return {
      version: '1.0.0',
      projectRoot,
      lastUpdated: new Date().toISOString(),
      files: {},
    };
  }

  public save() {
    this.manifest.lastUpdated = new Date().toISOString();
    fs.writeFileSync(this.manifestPath, JSON.stringify(this.manifest, null, 2), 'utf8');
  }

  public get(filePath: string) {
    const norm = filePath.replace(/\\/g, '/');
    return this.manifest.files[norm];
  }

  public set(filePath: string, hash: string, mtimeMs: number, parsedFile: ParsedFile) {
    const norm = filePath.replace(/\\/g, '/');
    this.manifest.files[norm] = {
      hash,
      mtimeMs,
      parsedFile,
    };
  }

  public remove(filePath: string) {
    const norm = filePath.replace(/\\/g, '/');
    delete this.manifest.files[norm];
  }

  public setPrismaSchema(schema?: ParsedPrismaSchema) {
    this.manifest.prismaSchema = schema;
  }

  public getPrismaSchema(): ParsedPrismaSchema | undefined {
    return this.manifest.prismaSchema;
  }
}
