const SENTENCE_END = /(?<=[.!?…])\s+/u;

/** Splits text into readable sentences, keeping the closing punctuation. */
export function splitSentences(text: string): string[] {
  return text
    .split(/\n+/u)
    .flatMap((paragraph) => paragraph.trim().split(SENTENCE_END))
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
}
