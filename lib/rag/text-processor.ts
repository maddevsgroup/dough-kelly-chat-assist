export interface TextChunk {
  id: string;
  content: string;
  metadata: {
    source: string;
    chunkIndex: number;
    originalLength: number;
    [key: string]: any;
  };
}

export class TextProcessor {
  private static readonly DEFAULT_CHUNK_SIZE = 1000;
  private static readonly DEFAULT_OVERLAP = 200;

  /**
   * Extract text content from JSON objects recursively
   */
  static extractTextFromJson(obj: any, path: string = ''): string[] {
    const texts: string[] = [];

    if (typeof obj === 'string') {
      if (obj.trim().length > 10) { // Only include meaningful text
        texts.push(obj.trim());
      }
    } else if (typeof obj === 'number') {
      texts.push(obj.toString());
    } else if (Array.isArray(obj)) {
      obj.forEach((item, index) => {
        const itemPath = `${path}[${index}]`;
        texts.push(...this.extractTextFromJson(item, itemPath));
      });
    } else if (typeof obj === 'object' && obj !== null) {
      Object.entries(obj).forEach(([key, value]) => {
        const keyPath = path ? `${path}.${key}` : key;
        texts.push(...this.extractTextFromJson(value, keyPath));
      });
    }

    return texts;
  }

  /**
   * Clean and normalize text content
   */
  static cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/[^\w\s.,!?;:()\-]/g, '') // Remove special characters but keep punctuation
      .trim();
  }

  /**
   * Split text into chunks with overlap
   */
  static chunkText(
    text: string,
    chunkSize: number = this.DEFAULT_CHUNK_SIZE,
    overlap: number = this.DEFAULT_OVERLAP
  ): string[] {
    if (text.length <= chunkSize) {
      return [text];
    }

    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      let end = start + chunkSize;

      // If we're not at the end, try to break at a sentence or word boundary
      if (end < text.length) {
        const sentenceEnd = text.lastIndexOf('.', end);
        const wordEnd = text.lastIndexOf(' ', end);

        if (sentenceEnd > start + chunkSize * 0.5) {
          end = sentenceEnd + 1;
        } else if (wordEnd > start + chunkSize * 0.5) {
          end = wordEnd;
        }
      }

      chunks.push(text.slice(start, end).trim());
      start = end - overlap;
    }

    return chunks.filter(chunk => chunk.length > 0);
  }

  /**
   * Process JSON data into text chunks
   */
  static processJsonToChunks(
    jsonData: any,
    source: string,
    chunkSize?: number,
    overlap?: number
  ): TextChunk[] {
    const chunks: TextChunk[] = [];

    if (Array.isArray(jsonData)) {
      // Process array of objects
      jsonData.forEach((item, index) => {
        const itemChunks = this.processItemToChunks(
          item,
          `${source}[${index}]`,
          chunkSize,
          overlap
        );
        chunks.push(...itemChunks);
      });
    } else if (typeof jsonData === 'object') {
      // Process single object
      const itemChunks = this.processItemToChunks(
        jsonData,
        source,
        chunkSize,
        overlap
      );
      chunks.push(...itemChunks);
    }

    return chunks;
  }

  private static processItemToChunks(
    item: any,
    source: string,
    chunkSize?: number,
    overlap?: number
  ): TextChunk[] {
    const texts = this.extractTextFromJson(item);
    const combinedText = texts
      .map(t => this.cleanText(t))
      .filter(t => t.length > 0)
      .join(' ');

    if (combinedText.length === 0) {
      return [];
    }

    const textChunks = this.chunkText(combinedText, chunkSize, overlap);

    return textChunks.map((chunk, index) => ({
      id: `${source}_chunk_${index}`,
      content: chunk,
      metadata: {
        source,
        docType: this.inferDocType(source),
        chunkIndex: index,
        originalLength: combinedText.length,
        extractedTexts: texts.length,
        originalItem: item
      }
    }));
  }

  /**
   * Create a summary of the chunk for better context
   */
  static createChunkSummary(chunk: TextChunk): string {
    const preview = chunk.content.length > 100
      ? chunk.content.substring(0, 100) + '...'
      : chunk.content;

    return `Source: ${chunk.metadata.source} | Content: ${preview}`;
  }

  private static inferDocType(source: string): string {
    const s = (source || '').toLowerCase();
    if (s.includes('sitemap.json')) return 'sitemap';
    if (s.includes('services.json')) return 'services';
    if (s.includes('works-one.json')) return 'work';
    if (s.includes('website.json')) return 'website';
    return 'general';
  }
}
