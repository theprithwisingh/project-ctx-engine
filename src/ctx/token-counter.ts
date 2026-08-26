import { getEncoding } from 'js-tiktoken';

let tokenizer: ReturnType<typeof getEncoding> | null = null;

export function getTokenizer() {
  if (!tokenizer) {
    try {
      tokenizer = getEncoding('cl100k_base');
    } catch {
      tokenizer = getEncoding('gpt2');
    }
  }
  return tokenizer;
}

/**
 * Counts exact BPE tokens for the given text using cl100k_base
 */
export function countTokens(text: string): number {
  if (!text) return 0;
  const enc = getTokenizer();
  return enc.encode(text).length;
}
