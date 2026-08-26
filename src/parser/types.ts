export type LayerType =
  | 'controller'
  | 'service'
  | 'repository'
  | 'job'
  | 'client'
  | 'model'
  | 'utility'
  | 'config'
  | 'unknown';

export interface ImportInfo {
  source: string; // original import path e.g. './user.service' or '@prisma/client'
  resolvedPath?: string; // resolved absolute or normalized relative path e.g. 'src/users/user.service.ts'
  specifiers: {
    importedName: string;
    localName: string;
    isDefault?: boolean;
    isNamespace?: boolean;
  }[];
}

export interface ExportInfo {
  name: string;
  kind: 'class' | 'function' | 'interface' | 'type' | 'variable' | 'enum';
  isDefault?: boolean;
}

export interface ParamInfo {
  name: string;
  type?: string;
  defaultValue?: string;
}

export interface MethodInfo {
  name: string;
  isStatic?: boolean;
  isAsync?: boolean;
  visibility?: 'public' | 'private' | 'protected';
  params: ParamInfo[];
  returnType?: string;
  docComment?: string;
  calls?: string[]; // symbol names called within method
}

export interface ClassInfo {
  name: string;
  superClass?: string;
  implementsInterfaces?: string[];
  constructorParams?: ParamInfo[];
  methods: MethodInfo[];
  properties: { name: string; type?: string; visibility?: string }[];
  docComment?: string;
}

export interface FunctionInfo {
  name: string;
  isAsync?: boolean;
  params: ParamInfo[];
  returnType?: string;
  docComment?: string;
  calls?: string[];
}

export interface InterfaceInfo {
  name: string;
  properties: { name: string; type?: string; optional?: boolean }[];
  extends?: string[];
}

export interface ApiRouteInfo {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'USE';
  path: string;
  handlerName: string;
  className?: string;
}

export interface ParsedFile {
  filePath: string; // relative to project root e.g. 'src/auth/auth.service.ts'
  layer: LayerType;
  imports: ImportInfo[];
  exports: ExportInfo[];
  classes: ClassInfo[];
  functions: FunctionInfo[];
  interfaces: InterfaceInfo[];
  apiRoutes: ApiRouteInfo[];
  contentHash: string;
  rawTokenCount: number;
}

export interface PrismaField {
  name: string;
  type: string;
  isId?: boolean;
  isUnique?: boolean;
  isOptional?: boolean;
  relationModel?: string;
  relationFields?: string[];
}

export interface PrismaModel {
  name: string;
  fields: PrismaField[];
}

export interface ParsedPrismaSchema {
  filePath: string;
  models: PrismaModel[];
  contentHash: string;
}
