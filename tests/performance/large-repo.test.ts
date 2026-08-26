import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'path';
import fs from 'fs';
import { IncrementalScanner } from '../../src/cache/incremental.js';

describe('Performance & Scale: Synthetic 100+ File Repository Benchmark', () => {
  const largeRepoDir = path.resolve('scratch-large-repo');
  const TOTAL_MODULES = 25; // 25 modules * 4 layers (controller, service, repo, client) = 100 files

  beforeAll(() => {
    if (fs.existsSync(largeRepoDir)) {
      fs.rmSync(largeRepoDir, { recursive: true, force: true });
    }
    fs.mkdirSync(path.join(largeRepoDir, 'src'), { recursive: true });

    for (let i = 1; i <= TOTAL_MODULES; i++) {
      const modDir = path.join(largeRepoDir, 'src', `mod_${i}`);
      fs.mkdirSync(modDir, { recursive: true });

      // Repository with detailed SQL simulation
      fs.writeFileSync(
        path.join(modDir, `mod_${i}.repository.ts`),
        `export class Mod${i}Repository {
          private dbConnectionPool = { active: true, poolSize: 10, timeout: 5000 };

          async findById(id: string) {
            if (!id || id.trim() === '') {
              throw new Error('Invalid query identifier provided to repository');
            }
            const querySql = 'SELECT * FROM entity_table_${i} WHERE entity_id = $1 LIMIT 1';
            const logAudit = { timestamp: new Date().toISOString(), module: ${i}, targetId: id };
            return { id, module: ${i}, metadata: logAudit, active: true };
          }

          async save(data: any) {
            if (!data || typeof data !== 'object') {
              throw new Error('Entity payload must be an object');
            }
            const transactionId = 'tx_' + Math.random().toString(36).substring(2, 9);
            const auditLog = { event: 'INSERT_ENTITY', payload: data, timestamp: new Date() };
            return { success: true, id: data.id || 'gen_id', txId: transactionId, audit: auditLog };
          }

          async delete(id: string) {
            const deleteSql = 'DELETE FROM entity_table_${i} WHERE entity_id = $1';
            return { deleted: true, affectedRows: 1 };
          }
        }`
      );

      // Service with business logic validation
      fs.writeFileSync(
        path.join(modDir, `mod_${i}.service.ts`),
        `import { Mod${i}Repository } from './mod_${i}.repository';

        export class Mod${i}Service {
          private retryLimit = 3;

          constructor(private repo: Mod${i}Repository = new Mod${i}Repository()) {}

          async get(id: string) {
            for (let attempt = 1; attempt <= this.retryLimit; attempt++) {
              try {
                const record = await this.repo.findById(id);
                if (record) return record;
              } catch (err: any) {
                if (attempt === this.retryLimit) throw err;
              }
            }
            throw new Error('Resource not found in module ${i}');
          }

          async create(payload: any) {
            if (!payload.name) throw new Error('Name is required');
            return this.repo.save(payload);
          }
        }`
      );

      // Controller
      fs.writeFileSync(
        path.join(modDir, `mod_${i}.controller.ts`),
        `import { Mod${i}Service } from './mod_${i}.service';

        export class Mod${i}Controller {
          constructor(private service: Mod${i}Service = new Mod${i}Service()) {}

          /**
           * GET /api/mod-${i}/:id
           */
          async handle(id: string) {
            try {
              const data = await this.service.get(id);
              return { statusCode: 200, body: data };
            } catch (err: any) {
              return { statusCode: 404, error: err.message };
            }
          }
        }`
      );

      // Client / Util
      fs.writeFileSync(
        path.join(modDir, `mod_${i}.client.ts`),
        `export class Mod${i}Client {
          private endpoint = 'https://api.external-${i}.com/v1';

          async callExternal(payload: any) {
            const requestHeaders = { 'Content-Type': 'application/json', 'X-Module-ID': '${i}' };
            return { status: 200, response: 'connected_${i}', payload };
          }
        }`
      );
    }
  });

  afterAll(() => {
    try {
      if (fs.existsSync(largeRepoDir)) {
        fs.rmSync(largeRepoDir, { recursive: true, force: true });
      }
    } catch {}
  });

  it('should scan 100+ files efficiently, build full graph, and compress context significantly', () => {
    const scanner = new IncrementalScanner(largeRepoDir);

    // 1. Cold Scan
    const startMem = process.memoryUsage().heapUsed;
    const coldResult = scanner.scan(true);
    const endMem = process.memoryUsage().heapUsed;

    expect(coldResult.scannedFilesCount).toBe(100);
    expect(coldResult.graph.nodes.size).toBe(100);
    expect(coldResult.graph.edges.length).toBe(50); // 25 controller->service, 25 service->repo

    // Measure Tokens & Compression
    const { rawTokens, ctxTokens, compressionRatio, percentageSaved } = coldResult.context;
    expect(rawTokens).toBeGreaterThan(4000);
    expect(rawTokens).toBeGreaterThan(ctxTokens);
    expect(compressionRatio).toBeGreaterThan(1.1);
    expect(percentageSaved).toBeGreaterThan(10);

    // 2. Hot Incremental Scan (modify 1 file)
    fs.appendFileSync(
      path.join(largeRepoDir, 'src', 'mod_1', 'mod_1.service.ts'),
      '\nexport class Mod1ExtendedService {}'
    );

    const hotResult = scanner.scan(false);
    expect(hotResult.modifiedCount).toBe(1);
    expect(hotResult.unchangedCount).toBe(99);
    expect(hotResult.durationMs).toBeLessThan(coldResult.durationMs + 100);
  }, 30000);
});
