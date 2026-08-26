import crypto from 'crypto';
import { ParsedPrismaSchema, PrismaModel, PrismaField } from './types.js';

export function parsePrismaSchema(content: string, filePath: string): ParsedPrismaSchema {
  const models: PrismaModel[] = [];
  const hash = crypto.createHash('sha256').update(content).digest('hex');

  const lines = content.split(/\r?\n/);
  let currentModel: PrismaModel | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line || line.startsWith('//')) {
      continue;
    }

    if (line.startsWith('model ') && line.endsWith('{')) {
      const modelName = line.split(/\s+/)[1];
      currentModel = {
        name: modelName,
        fields: [],
      };
      continue;
    }

    if (line === '}' && currentModel) {
      models.push(currentModel);
      currentModel = null;
      continue;
    }

    if (currentModel && !line.startsWith('@@')) {
      const parts = line.split(/\s+/);
      if (parts.length >= 2) {
        const fieldName = parts[0];
        const fieldType = parts[1];
        const isOptional = fieldType.endsWith('?');
        const cleanType = fieldType.replace('?', '').replace('[]', '');
        const isId = line.includes('@id');
        const isUnique = line.includes('@unique');

        let relationModel: string | undefined;
        // If type refers to another model (usually starts with capital letter or known types)
        if (!['String', 'Int', 'Float', 'Boolean', 'DateTime', 'Json', 'Bytes', 'Decimal'].includes(cleanType)) {
          relationModel = cleanType;
        }

        const field: PrismaField = {
          name: fieldName,
          type: fieldType,
          isId,
          isUnique,
          isOptional,
          relationModel,
        };

        currentModel.fields.push(field);
      }
    }
  }

  return {
    filePath,
    models,
    contentHash: hash,
  };
}
