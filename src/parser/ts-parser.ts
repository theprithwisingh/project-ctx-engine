import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';
import * as t from '@babel/types';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import {
  ParsedFile,
  LayerType,
  ImportInfo,
  ExportInfo,
  ClassInfo,
  FunctionInfo,
  InterfaceInfo,
  ApiRouteInfo,
  MethodInfo,
  ParamInfo,
} from './types.js';
import { countTokens } from '../ctx/token-counter.js';

// Workaround for Babel traverse default export in ESM
const traverse = (traverseModule as any).default || traverseModule;

/**
 * Classifies layer type based on filename and contents
 */
export function detectLayer(filePath: string, content: string): LayerType {
  const lower = filePath.toLowerCase().replace(/\\/g, '/');
  if (lower.includes('controller') || lower.includes('/routes/') || lower.includes('/api/')) {
    return 'controller';
  }
  if (lower.includes('service') || lower.includes('/use-cases/') || lower.includes('/domain/')) {
    return 'service';
  }
  if (lower.includes('repository') || lower.includes('dao') || lower.includes('/db/')) {
    return 'repository';
  }
  if (lower.includes('job') || lower.includes('worker') || lower.includes('queue') || lower.includes('cron')) {
    return 'job';
  }
  if (lower.includes('stripe') || lower.includes('client') || lower.includes('adapter') || lower.includes('sdk')) {
    return 'client';
  }
  if (lower.includes('model') || lower.includes('entity') || lower.includes('schema')) {
    return 'model';
  }
  if (lower.includes('util') || lower.includes('helper') || lower.includes('common')) {
    return 'utility';
  }
  if (lower.includes('config') || lower.includes('constant')) {
    return 'config';
  }
  return 'unknown';
}

// Cache for tsconfig paths per projectRoot
const tsConfigCache = new Map<string, { baseUrl: string; paths: Record<string, string[]> } | null>();

function getTsConfigPaths(projectRoot?: string): { baseUrl: string; paths: Record<string, string[]> } | null {
  if (!projectRoot) return null;
  const normRoot = path.resolve(projectRoot);
  if (tsConfigCache.has(normRoot)) {
    return tsConfigCache.get(normRoot)!;
  }

  const candidates = [
    path.join(normRoot, 'tsconfig.json'),
    path.join(normRoot, 'jsconfig.json'),
  ];

  for (const configPath of candidates) {
    if (fs.existsSync(configPath)) {
      try {
        const raw = fs.readFileSync(configPath, 'utf8');
        // Simple comment stripping for JSON with comments
        const cleanJson = raw.replace(/\/\*[\s\S]*?\*\/|([^:]|^)\/\/.*$/gm, '$1');
        const parsed = JSON.parse(cleanJson);
        const compilerOptions = parsed.compilerOptions || {};
        const baseUrl = compilerOptions.baseUrl || '.';
        const paths = compilerOptions.paths || {};

        const result = { baseUrl, paths };
        tsConfigCache.set(normRoot, result);
        return result;
      } catch {
        // Fallback
      }
    }
  }

  tsConfigCache.set(normRoot, null);
  return null;
}

/**
 * Resolves an import source path relative to the importing file, tsconfig aliases, and project root
 */
export function resolveImportPath(importSource: string, importingFilePath: string, projectRoot?: string): string {
  // Check tsconfig path aliases if projectRoot is present
  if (projectRoot && !importSource.startsWith('.')) {
    const tsconfig = getTsConfigPaths(projectRoot);
    if (tsconfig && tsconfig.paths) {
      for (const [aliasPattern, targetPatterns] of Object.entries(tsconfig.paths)) {
        // e.g. "@/services/*" -> "src/services/*"
        const prefix = aliasPattern.replace(/\*$/, '');
        if (importSource.startsWith(prefix)) {
          const suffix = importSource.slice(prefix.length);
          for (const targetPattern of targetPatterns) {
            const mappedTarget = targetPattern.replace(/\*$/, '') + suffix;
            const fullTarget = path.normalize(path.join(projectRoot, tsconfig.baseUrl, mappedTarget)).replace(/\\/g, '/');
            const relTarget = path.relative(projectRoot, fullTarget).replace(/\\/g, '/');

            const candidates = [
              relTarget,
              `${relTarget}.ts`,
              `${relTarget}.tsx`,
              `${relTarget}.js`,
              `${relTarget}.jsx`,
              path.join(relTarget, 'index.ts').replace(/\\/g, '/'),
              path.join(relTarget, 'index.js').replace(/\\/g, '/'),
            ];

            for (const cand of candidates) {
              const candFull = path.join(projectRoot, cand);
              if (fs.existsSync(candFull) && fs.statSync(candFull).isFile()) {
                return cand;
              }
            }
            return relTarget.endsWith('.ts') || relTarget.endsWith('.tsx') || relTarget.endsWith('.js') || relTarget.endsWith('.jsx')
              ? relTarget
              : `${relTarget}.ts`;
          }
        }
      }
    }
  }

  // If external package (e.g. '@prisma/client', 'bcrypt', 'stripe')
  if (!importSource.startsWith('.') && !importSource.startsWith('/')) {
    return importSource;
  }

  const importingDir = path.dirname(importingFilePath);
  let resolved = path.normalize(path.join(importingDir, importSource)).replace(/\\/g, '/');

  // If projectRoot is provided, try to find existing file extensions
  if (projectRoot) {
    const candidates = [
      resolved,
      `${resolved}.ts`,
      `${resolved}.tsx`,
      `${resolved}.js`,
      `${resolved}.jsx`,
      path.join(resolved, 'index.ts').replace(/\\/g, '/'),
      path.join(resolved, 'index.js').replace(/\\/g, '/'),
    ];

    for (const cand of candidates) {
      const full = path.join(projectRoot, cand);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        return cand;
      }
    }
  }

  if (!resolved.endsWith('.ts') && !resolved.endsWith('.js') && !resolved.endsWith('.tsx') && !resolved.endsWith('.jsx')) {
    resolved = `${resolved}.ts`;
  }

  return resolved;
}

function getTypeString(node: t.TypeAnnotation | t.TSTypeAnnotation | t.Noop | null | undefined): string | undefined {
  if (!node) return undefined;
  if (node.type === 'TSTypeAnnotation') {
    const type = node.typeAnnotation;
    if (type.type === 'TSTypeReference' && 'name' in type.typeName) {
      return type.typeName.name;
    }
    if (type.type === 'TSStringKeyword') return 'string';
    if (type.type === 'TSNumberKeyword') return 'number';
    if (type.type === 'TSBooleanKeyword') return 'boolean';
    if (type.type === 'TSVoidKeyword') return 'void';
    if (type.type === 'TSAnyKeyword') return 'any';
    if (type.type === 'TSUnknownKeyword') return 'unknown';
    if (type.type === 'TSArrayType') return 'Array';
    if (type.type === 'TSTypeLiteral') return 'object';
  }
  return undefined;
}

function extractDocComment(node: t.Node): string | undefined {
  if (node.leadingComments && node.leadingComments.length > 0) {
    return node.leadingComments.map(c => c.value.trim()).join('\n');
  }
  return undefined;
}

function extractParamInfo(param: any): ParamInfo | null {
  if (!param) return null;
  if (t.isIdentifier(param)) {
    return {
      name: param.name,
      type: getTypeString(param.typeAnnotation as any),
    };
  }
  if (t.isAssignmentPattern(param)) {
    if (t.isIdentifier(param.left)) {
      return {
        name: param.left.name,
        type: getTypeString(param.left.typeAnnotation as any),
      };
    }
  }
  if (t.isTSParameterProperty(param)) {
    return extractParamInfo(param.parameter);
  }
  return null;
}

function extractApiRoutesFromComment(comment?: string, handlerName: string = '', className?: string): ApiRouteInfo[] {
  if (!comment) return [];
  const routes: ApiRouteInfo[] = [];
  const lines = comment.split('\n');

  for (const line of lines) {
    const match = line.match(/(GET|POST|PUT|DELETE|PATCH|USE)\s+([\/\w\-\:\{\}\.]+)/i);
    if (match) {
      routes.push({
        method: match[1].toUpperCase() as any,
        path: match[2],
        handlerName,
        className,
      });
    }
  }

  return routes;
}

/**
 * Parses TypeScript/JavaScript file into structured AST metadata
 */
export function parseTypeScriptFile(
  content: string,
  filePath: string,
  projectRoot?: string
): ParsedFile {
  const normFilePath = filePath.replace(/\\/g, '/');
  const hash = crypto.createHash('sha256').update(content).digest('hex');
  const rawTokenCount = countTokens(content);
  const layer = detectLayer(normFilePath, content);

  let ast: t.File;
  try {
    ast = parse(content, {
      sourceType: 'module',
      plugins: [
        'typescript',
        'jsx',
        'decorators-legacy',
        'classProperties',
        'asyncGenerators',
        'dynamicImport',
        'objectRestSpread',
      ],
    });
  } catch (err: any) {
    // If syntax parsing fails, fallback with empty AST
    return {
      filePath: normFilePath,
      layer,
      imports: [],
      exports: [],
      classes: [],
      functions: [],
      interfaces: [],
      apiRoutes: [],
      contentHash: hash,
      rawTokenCount,
    };
  }

  const imports: ImportInfo[] = [];
  const exports: ExportInfo[] = [];
  const classes: ClassInfo[] = [];
  const functions: FunctionInfo[] = [];
  const interfaces: InterfaceInfo[] = [];
  const apiRoutes: ApiRouteInfo[] = [];

  traverse(ast, {
    ImportDeclaration(pathNode: any) {
      const source = pathNode.node.source.value;
      const resolvedPath = resolveImportPath(source, normFilePath, projectRoot);
      const specifiers: ImportInfo['specifiers'] = [];

      for (const spec of pathNode.node.specifiers) {
        if (t.isImportSpecifier(spec)) {
          const importedName = t.isIdentifier(spec.imported) ? spec.imported.name : (spec.imported as any).value;
          specifiers.push({
            importedName,
            localName: spec.local.name,
          });
        } else if (t.isImportDefaultSpecifier(spec)) {
          specifiers.push({
            importedName: 'default',
            localName: spec.local.name,
            isDefault: true,
          });
        } else if (t.isImportNamespaceSpecifier(spec)) {
          specifiers.push({
            importedName: '*',
            localName: spec.local.name,
            isNamespace: true,
          });
        }
      }

      imports.push({
        source,
        resolvedPath,
        specifiers,
      });
    },

    ExportNamedDeclaration(pathNode: any) {
      if (pathNode.node.source) {
        // e.g. export { ModB } from './mod-b';
        const source = pathNode.node.source.value;
        const resolvedPath = resolveImportPath(source, normFilePath, projectRoot);
        const specifiers: ImportInfo['specifiers'] = [];
        if (pathNode.node.specifiers) {
          for (const spec of pathNode.node.specifiers) {
            if (t.isExportSpecifier(spec)) {
              const exportedName = t.isIdentifier(spec.exported) ? spec.exported.name : (spec.exported as any).value;
              const localName = t.isIdentifier(spec.local) ? spec.local.name : exportedName;
              specifiers.push({ importedName: localName, localName: exportedName });
              exports.push({ name: exportedName, kind: 'variable' });
            }
          }
        }
        imports.push({ source, resolvedPath, specifiers });
      } else if (pathNode.node.declaration) {
        const decl = pathNode.node.declaration;
        if (t.isClassDeclaration(decl) && decl.id) {
          exports.push({ name: decl.id.name, kind: 'class' });
        } else if (t.isFunctionDeclaration(decl) && decl.id) {
          exports.push({ name: decl.id.name, kind: 'function' });
        } else if (t.isTSInterfaceDeclaration(decl)) {
          exports.push({ name: decl.id.name, kind: 'interface' });
        } else if (t.isTSTypeAliasDeclaration(decl)) {
          exports.push({ name: decl.id.name, kind: 'type' });
        } else if (t.isVariableDeclaration(decl)) {
          for (const d of decl.declarations) {
            if (t.isIdentifier(d.id)) {
              exports.push({ name: d.id.name, kind: 'variable' });
            }
          }
        }
      } else if (pathNode.node.specifiers) {
        for (const spec of pathNode.node.specifiers) {
          if (t.isExportSpecifier(spec)) {
            const exportedName = t.isIdentifier(spec.exported) ? spec.exported.name : (spec.exported as any).value;
            exports.push({ name: exportedName, kind: 'variable' });
          }
        }
      }
    },

    ExportAllDeclaration(pathNode: any) {
      // e.g. export * from './mod-a';
      const source = pathNode.node.source.value;
      const resolvedPath = resolveImportPath(source, normFilePath, projectRoot);
      imports.push({
        source,
        resolvedPath,
        specifiers: [{ importedName: '*', localName: '*', isNamespace: true }],
      });
    },

    CallExpression(pathNode: any) {
      // Dynamic import: import('./lazy-module')
      if (t.isImport(pathNode.node.callee)) {
        const arg = pathNode.node.arguments[0];
        if (t.isStringLiteral(arg)) {
          const source = arg.value;
          const resolvedPath = resolveImportPath(source, normFilePath, projectRoot);
          imports.push({
            source,
            resolvedPath,
            specifiers: [{ importedName: '*', localName: '*', isNamespace: true }],
          });
        }
      }
    },

    ExportDefaultDeclaration(pathNode: any) {
      const decl = pathNode.node.declaration;
      if (t.isClassDeclaration(decl) && decl.id) {
        exports.push({ name: decl.id.name, kind: 'class', isDefault: true });
      } else if (t.isFunctionDeclaration(decl) && decl.id) {
        exports.push({ name: decl.id.name, kind: 'function', isDefault: true });
      } else if (t.isIdentifier(decl)) {
        exports.push({ name: decl.name, kind: 'variable', isDefault: true });
      }
    },

    TSInterfaceDeclaration(pathNode: any) {
      const name = pathNode.node.id.name;
      const properties: InterfaceInfo['properties'] = [];

      for (const member of pathNode.node.body.body) {
        if (t.isTSPropertySignature(member) && t.isIdentifier(member.key)) {
          properties.push({
            name: member.key.name,
            optional: member.optional || false,
            type: getTypeString(member.typeAnnotation),
          });
        }
      }

      interfaces.push({
        name,
        properties,
      });
    },

    ClassDeclaration(pathNode: any) {
      if (!pathNode.node.id) return;
      const className = pathNode.node.id.name;
      const docComment = extractDocComment(pathNode.node);
      const methods: MethodInfo[] = [];
      const properties: ClassInfo['properties'] = [];
      let constructorParams: ParamInfo[] = [];

      for (const member of pathNode.node.body.body) {
        if (t.isClassProperty(member) && t.isIdentifier(member.key)) {
          properties.push({
            name: member.key.name,
            type: getTypeString(member.typeAnnotation as any),
            visibility: member.accessibility || 'public',
          });
        } else if (t.isClassMethod(member)) {
          const methodName = t.isIdentifier(member.key) ? member.key.name : 'unknown';
          const methodDoc = extractDocComment(member);
          const params: ParamInfo[] = [];

          for (const param of member.params) {
            const info = extractParamInfo(param);
            if (info) params.push(info);
          }

          if (member.kind === 'constructor') {
            constructorParams = params;
          } else {
            // Find calls within method body
            const calls: string[] = [];
            pathNode.traverse({
              CallExpression(callPath: any) {
                if (t.isMemberExpression(callPath.node.callee)) {
                  if (t.isIdentifier(callPath.node.callee.property)) {
                    calls.push(callPath.node.callee.property.name);
                  }
                }
              },
            });

            methods.push({
              name: methodName,
              isAsync: member.async,
              isStatic: member.static,
              visibility: member.accessibility || 'public',
              params,
              returnType: getTypeString(member.returnType as any),
              docComment: methodDoc,
              calls: Array.from(new Set(calls)),
            });

            const methodRoutes = extractApiRoutesFromComment(methodDoc, methodName, className);
            apiRoutes.push(...methodRoutes);
          }
        }
      }

      classes.push({
        name: className,
        constructorParams,
        methods,
        properties,
        docComment,
      });
    },

    FunctionDeclaration(pathNode: any) {
      if (!pathNode.node.id) return;
      const fnName = pathNode.node.id.name;
      const docComment = extractDocComment(pathNode.node);
      const params: ParamInfo[] = [];

      for (const param of pathNode.node.params) {
        const info = extractParamInfo(param);
        if (info) params.push(info);
      }

      functions.push({
        name: fnName,
        isAsync: pathNode.node.async,
        params,
        returnType: getTypeString(pathNode.node.returnType as any),
        docComment,
      });

      const fnRoutes = extractApiRoutesFromComment(docComment, fnName);
      apiRoutes.push(...fnRoutes);
    },
  });

  return {
    filePath: normFilePath,
    layer,
    imports,
    exports,
    classes,
    functions,
    interfaces,
    apiRoutes,
    contentHash: hash,
    rawTokenCount,
  };
}
