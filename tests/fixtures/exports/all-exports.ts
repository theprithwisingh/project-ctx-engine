// Named exports
export class MyExportedClass {}
export function myExportedFunction(): string { return 'ok'; }
export const MY_EXPORTED_CONST = 42;
export interface IMyExportedInterface { key: string; }

// Re-exports
export { SourceClass } from './source';
export * from './source';

// Default export
export default class DefaultExportedClass {}
