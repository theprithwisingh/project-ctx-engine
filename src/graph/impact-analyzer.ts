import { DependencyGraph } from './dependency-graph.js';

export interface ImpactResult {
  targetFile: string;
  affectedFiles: string[];
  depthMap: Record<string, number>;
  impactChains: string[][];
}

export interface ImpactEvaluation {
  targetFile: string;
  expectedAffected: string[];
  actualAffected: string[];
  truePositives: string[];
  falsePositives: string[];
  falseNegatives: string[];
  precision: number;
  recall: number;
  f1Score: number;
}

export class ImpactAnalyzer {
  constructor(private graph: DependencyGraph) {}

  /**
   * Computes all downstream / transitively affected files when targetFile changes
   */
  public analyzeImpact(targetFile: string, maxDepth: number = 10): ImpactResult {
    const normTarget = targetFile.replace(/\\/g, '/');
    const affected = new Set<string>();
    const depthMap: Record<string, number> = {};
    const impactChains: string[][] = [];

    const queue: { id: string; depth: number; path: string[] }[] = [
      { id: normTarget, depth: 0, path: [normTarget] },
    ];

    while (queue.length > 0) {
      const { id, depth, path: currentPath } = queue.shift()!;

      if (depth > maxDepth) continue;

      const node = this.graph.nodes.get(id);
      if (!node) continue;

      for (const dependentId of node.dependents) {
        if (!affected.has(dependentId)) {
          affected.add(dependentId);
          depthMap[dependentId] = depth + 1;
          const newPath = [...currentPath, dependentId];
          impactChains.push(newPath);
          queue.push({ id: dependentId, depth: depth + 1, path: newPath });
        }
      }
    }

    return {
      targetFile: normTarget,
      affectedFiles: Array.from(affected),
      depthMap,
      impactChains,
    };
  }

  /**
   * Evaluates impact precision and recall against known ground-truth affected nodes
   */
  public evaluateImpact(targetFile: string, expectedAffected: string[]): ImpactEvaluation {
    const impact = this.analyzeImpact(targetFile);
    const normExpected = new Set(expectedAffected.map(f => f.replace(/\\/g, '/')));
    const normActual = new Set(impact.affectedFiles);

    const truePositives: string[] = [];
    const falsePositives: string[] = [];
    const falseNegatives: string[] = [];

    for (const actual of normActual) {
      if (normExpected.has(actual)) {
        truePositives.push(actual);
      } else {
        falsePositives.push(actual);
      }
    }

    for (const expected of normExpected) {
      if (!normActual.has(expected)) {
        falseNegatives.push(expected);
      }
    }

    const precision =
      truePositives.length + falsePositives.length > 0
        ? truePositives.length / (truePositives.length + falsePositives.length)
        : 1.0;

    const recall =
      truePositives.length + falseNegatives.length > 0
        ? truePositives.length / (truePositives.length + falseNegatives.length)
        : 1.0;

    const f1Score =
      precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 1.0;

    return {
      targetFile: targetFile.replace(/\\/g, '/'),
      expectedAffected: Array.from(normExpected),
      actualAffected: Array.from(normActual),
      truePositives,
      falsePositives,
      falseNegatives,
      precision,
      recall,
      f1Score,
    };
  }
}
