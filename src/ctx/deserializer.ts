import { DependencyGraph, Edge } from '../graph/dependency-graph.js';
import { LayerType, ParsedPrismaSchema, PrismaModel, PrismaField } from '../parser/types.js';

export interface DeserializedContext {
  graph: DependencyGraph;
  projectName: string;
  endpointsCount: number;
  modelsCount: number;
}

/**
 * Parses a serialized .ctx markdown document back into a semantic DependencyGraph
 */
export function deserializeContext(ctxContent: string): DeserializedContext {
  const graph = new DependencyGraph();
  const lines = ctxContent.split(/\r?\n/);

  let projectName = 'Unknown';
  let currentSection = '';
  let endpointsCount = 0;
  const models: PrismaModel[] = [];
  let currentModel: PrismaModel | null = null;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (line.startsWith('# .ctx:')) {
      const match = line.match(/# \.ctx:\s*(.+?)\s+Architectural/);
      if (match) projectName = match[1];
      continue;
    }

    if (line.startsWith('## ')) {
      currentSection = line;
      if (currentModel) {
        models.push(currentModel);
        currentModel = null;
      }
      continue;
    }

    // 1. Module Inventory
    if (currentSection.includes('Architectural Layers')) {
      if (line.startsWith('- **') && line.includes('**:')) {
        const layerMatch = line.match(/- \*\*(\w+)\*\*:\s*(.+)/);
        if (layerMatch) {
          const rawLayer = layerMatch[1].toLowerCase();
          let layer: LayerType = 'unknown';
          if (rawLayer.includes('controller')) layer = 'controller';
          else if (rawLayer.includes('service')) layer = 'service';
          else if (rawLayer.includes('repositor')) layer = 'repository';
          else if (rawLayer.includes('job')) layer = 'job';
          else if (rawLayer.includes('client')) layer = 'client';
          else if (rawLayer.includes('model')) layer = 'model';
          else if (rawLayer.includes('util')) layer = 'utility';
          else if (rawLayer.includes('config')) layer = 'config';

          const files = layerMatch[2].split(',').map(f => f.replace(/`/g, '').trim()).filter(Boolean);
          for (const file of files) {
            graph.addNode(file, layer);
          }
        }
      }
    }

    // 2. API Endpoints
    if (currentSection.includes('API Endpoints')) {
      if (line.startsWith('| **') && line.endsWith('|')) {
        const parts = line.split('|').map(p => p.trim()).filter(Boolean);
        if (parts.length >= 4) {
          endpointsCount++;
        }
      }
    }

    // 3. Database Schema Models
    if (currentSection.includes('Database Schema Models')) {
      if (line.startsWith('### Model: `')) {
        if (currentModel) models.push(currentModel);
        const modelName = line.replace('### Model: `', '').replace('`', '').trim();
        currentModel = { name: modelName, fields: [] };
        continue;
      }

      if (currentModel && line.startsWith('| `') && line.endsWith('|')) {
        const parts = line.split('|').map(p => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          const fieldName = parts[0].replace(/`/g, '');
          const fieldType = parts[1].replace(/`/g, '');
          const attrStr = parts[2] || '';

          const isId = attrStr.includes('@id');
          const isUnique = attrStr.includes('@unique');
          const relMatch = attrStr.match(/->\s*(\w+)/);
          const relationModel = relMatch ? relMatch[1] : undefined;

          const field: PrismaField = {
            name: fieldName,
            type: fieldType,
            isId,
            isUnique,
            relationModel,
          };
          currentModel.fields.push(field);
        }
      }
    }

    // 4. Component Dependency Graph Edges
    if (currentSection.includes('Component Dependency Graph')) {
      // fileA ──[import]──> fileB
      const edgeMatch = line.match(/^([^\s─]+)\s*──\[(\w+)\]──>\s*([^\s─]+)$/);
      if (edgeMatch) {
        const from = edgeMatch[1];
        const type = edgeMatch[2] as Edge['type'];
        const to = edgeMatch[3];
        graph.addEdge(from, to, type);
      }
    }
  }

  if (currentModel) {
    models.push(currentModel);
  }

  if (models.length > 0) {
    const prismaSchema: ParsedPrismaSchema = {
      filePath: 'prisma/schema.prisma',
      models,
      contentHash: 'deserialized',
    };
    graph.prismaSchema = prismaSchema;
  }

  return {
    graph,
    projectName,
    endpointsCount,
    modelsCount: models.length,
  };
}
