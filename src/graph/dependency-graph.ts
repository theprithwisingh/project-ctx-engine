import { ParsedFile, LayerType, ParsedPrismaSchema } from '../parser/types.js';

export interface GraphNode {
  id: string; // relative file path
  name: string; // basename or symbol name
  layer: LayerType;
  parsedFile?: ParsedFile;
  dependencies: Set<string>; // nodes this file depends on (forward edges)
  dependents: Set<string>; // nodes that depend on this file (reverse edges)
}

export interface Edge {
  from: string;
  to: string;
  type: 'import' | 'instantiation' | 'call' | 'schema';
}

export class DependencyGraph {
  public nodes: Map<string, GraphNode> = new Map();
  public edges: Edge[] = [];
  public prismaSchema?: ParsedPrismaSchema;

  /**
   * Adds or retrieves a node in the graph
   */
  public addNode(id: string, layer: LayerType = 'unknown', parsedFile?: ParsedFile): GraphNode {
    const normId = id.replace(/\\/g, '/');
    if (!this.nodes.has(normId)) {
      const name = normId.split('/').pop() || normId;
      this.nodes.set(normId, {
        id: normId,
        name,
        layer,
        parsedFile,
        dependencies: new Set(),
        dependents: new Set(),
      });
    } else {
      const existing = this.nodes.get(normId)!;
      if (layer !== 'unknown') existing.layer = layer;
      if (parsedFile) existing.parsedFile = parsedFile;
    }
    return this.nodes.get(normId)!;
  }

  /**
   * Adds a directed dependency edge: from -> to (from depends on to)
   */
  public addEdge(from: string, to: string, type: Edge['type'] = 'import') {
    const normFrom = from.replace(/\\/g, '/');
    const normTo = to.replace(/\\/g, '/');

    if (normFrom === normTo) return; // avoid self-loop

    const fromNode = this.addNode(normFrom);
    const toNode = this.addNode(normTo);

    fromNode.dependencies.add(normTo);
    toNode.dependents.add(normFrom);

    const exists = this.edges.some(e => e.from === normFrom && e.to === normTo);
    if (!exists) {
      this.edges.push({ from: normFrom, to: normTo, type });
    }
  }

  /**
   * Builds the graph from a collection of parsed files
   */
  public build(parsedFiles: ParsedFile[], prismaSchema?: ParsedPrismaSchema) {
    this.nodes.clear();
    this.edges = [];
    this.prismaSchema = prismaSchema;

    // Register all nodes first
    for (const file of parsedFiles) {
      this.addNode(file.filePath, file.layer, file);
    }

    // Register Prisma schema if available
    if (prismaSchema) {
      this.addNode(prismaSchema.filePath, 'model');
    }

    // Connect import edges
    for (const file of parsedFiles) {
      for (const imp of file.imports) {
        if (imp.resolvedPath) {
          // If the resolved path matches one of our nodes
          if (this.nodes.has(imp.resolvedPath)) {
            this.addEdge(file.filePath, imp.resolvedPath, 'import');
          } else if (imp.source.includes('@prisma/client') && prismaSchema) {
            this.addEdge(file.filePath, prismaSchema.filePath, 'schema');
          }
        }
      }
    }
  }

  /**
   * Returns topological order of files (leaves first, roots last)
   */
  public getTopologicalOrder(): string[] {
    const inDegree: Map<string, number> = new Map();
    for (const [id, node] of this.nodes) {
      inDegree.set(id, node.dependencies.size);
    }

    const queue: string[] = [];
    for (const [id, deg] of inDegree) {
      if (deg === 0) queue.push(id);
    }

    const order: string[] = [];
    while (queue.length > 0) {
      const current = queue.shift()!;
      order.push(current);

      const node = this.nodes.get(current);
      if (node) {
        for (const dependent of node.dependents) {
          const newDeg = (inDegree.get(dependent) || 1) - 1;
          inDegree.set(dependent, newDeg);
          if (newDeg === 0) {
            queue.push(dependent);
          }
        }
      }
    }

    return order;
  }

  /**
   * Formats ASCII visual graph representation
   */
  public toAsciiTree(): string {
    const lines: string[] = [];
    lines.push('=== Dependency Flow (Call / Import Hierarchy) ===');

    const controllers = Array.from(this.nodes.values()).filter(n => n.layer === 'controller');
    const jobs = Array.from(this.nodes.values()).filter(n => n.layer === 'job');
    const rootNodes = [...controllers, ...jobs];

    const visited = new Set<string>();

    const printTree = (nodeId: string, indent: string, isLast: boolean) => {
      const node = this.nodes.get(nodeId);
      if (!node) return;

      const marker = isLast ? '└── ' : '├── ';
      const layerBadge = `[${node.layer.toUpperCase()}]`;
      lines.push(`${indent}${marker}${node.id} ${layerBadge}`);

      const nextIndent = indent + (isLast ? '    ' : '│   ');
      const deps = Array.from(node.dependencies);

      deps.forEach((depId, idx) => {
        printTree(depId, nextIndent, idx === deps.length - 1);
      });
    };

    if (rootNodes.length > 0) {
      rootNodes.forEach((root, idx) => {
        printTree(root.id, '', idx === rootNodes.length - 1);
      });
    } else {
      // Fallback for all nodes
      for (const [id] of this.nodes) {
        if (!visited.has(id)) {
          printTree(id, '', true);
          visited.add(id);
        }
      }
    }

    return lines.join('\n');
  }

  /**
   * Compares this graph against an expected list of edges
   */
  public compareWithExpected(expectedEdges: { from: string; to: string }[]): {
    matched: number;
    expectedTotal: number;
    actualTotal: number;
    missingEdges: { from: string; to: string }[];
    extraEdges: { from: string; to: string }[];
    isExactMatch: boolean;
  } {
    const actualSet = new Set(this.edges.map(e => `${e.from} -> ${e.to}`));
    const expectedSet = new Set(expectedEdges.map(e => `${e.from.replace(/\\/g, '/')} -> ${e.to.replace(/\\/g, '/')}`));

    const missingEdges: { from: string; to: string }[] = [];
    const extraEdges: { from: string; to: string }[] = [];

    for (const exp of expectedSet) {
      if (!actualSet.has(exp)) {
        const [from, to] = exp.split(' -> ');
        missingEdges.push({ from, to });
      }
    }

    for (const act of actualSet) {
      if (!expectedSet.has(act)) {
        const [from, to] = act.split(' -> ');
        extraEdges.push({ from, to });
      }
    }

    const matched = expectedEdges.length - missingEdges.length;

    return {
      matched,
      expectedTotal: expectedEdges.length,
      actualTotal: this.edges.length,
      missingEdges,
      extraEdges,
      isExactMatch: missingEdges.length === 0 && extraEdges.length === 0,
    };
  }
}
