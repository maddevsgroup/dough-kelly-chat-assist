import { EmbeddingResult, EmbeddingService } from './embeddings';
import { TextChunk } from './text-processor';
import { v4 as uuidv4 } from 'uuid';

export interface VectorDocument {
  id: string;
  content: string;
  embedding: number[];
  metadata: {
    source: string;
    chunkIndex: number;
    timestamp: number;
    [key: string]: any;
  };
}

export interface SearchResult {
  document: VectorDocument;
  similarity: number;
}

// Global document store that persists across requests
declare global {
  var __vectorDocuments: Map<string, VectorDocument> | undefined;
}

export class InMemoryVectorStore {
  private documents: Map<string, VectorDocument>;
  private embeddingService: EmbeddingService;

  constructor(apiKey: string) {
    // Use global document store to persist data across requests
    if (!global.__vectorDocuments) {
      global.__vectorDocuments = new Map<string, VectorDocument>();
    }
    this.documents = global.__vectorDocuments;
    this.embeddingService = new EmbeddingService(apiKey);
  }

  /**
   * Add a single document to the vector store
   */
  async addDocument(chunk: TextChunk): Promise<string> {
    const embedding = await this.embeddingService.generateEmbedding(
      chunk.content, 
      chunk.id
    );

    const document: VectorDocument = {
      id: chunk.id,
      content: chunk.content,
      embedding: embedding.embedding,
      metadata: {
        ...chunk.metadata,
        timestamp: Date.now()
      }
    };

    this.documents.set(document.id, document);
    return document.id;
  }

  /**
   * Add multiple documents in batches
   */
  async addDocuments(chunks: TextChunk[]): Promise<string[]> {
    const textItems = chunks.map(chunk => ({
      text: chunk.content,
      id: chunk.id
    }));

    const embeddings = await this.embeddingService.generateEmbeddings(textItems);
    const documentIds: string[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embedding = embeddings[i];

      const document: VectorDocument = {
        id: chunk.id,
        content: chunk.content,
        embedding: embedding.embedding,
        metadata: {
          ...chunk.metadata,
          timestamp: Date.now()
        }
      };

      this.documents.set(document.id, document);
      documentIds.push(document.id);
    }

    return documentIds;
  }

  /**
   * Search for similar documents
   */
  async search(
    query: string,
    topK: number = 5,
    threshold: number = 0.1
  ): Promise<SearchResult[]> {
    if (this.documents.size === 0) {
      return [];
    }

    // Generate embedding for the query
    const queryEmbedding = await this.embeddingService.generateEmbedding(
      query, 
      `query_${uuidv4()}`
    );

    // Convert documents to embedding results format
    const embeddingResults: EmbeddingResult[] = Array.from(this.documents.values()).map(doc => ({
      embedding: doc.embedding,
      text: doc.content,
      id: doc.id
    }));

    // Find similar documents
    const similar = EmbeddingService.findSimilar(
      queryEmbedding.embedding,
      embeddingResults,
      topK,
      threshold
    );

    // Convert back to search results
    return similar.map(item => ({
      document: this.documents.get(item.id)!,
      similarity: item.similarity
    }));
  }

  /**
   * Get document by ID
   */
  getDocument(id: string): VectorDocument | undefined {
    return this.documents.get(id);
  }

  /**
   * Get all documents
   */
  getAllDocuments(): VectorDocument[] {
    return Array.from(this.documents.values());
  }

  /**
   * Delete document by ID
   */
  deleteDocument(id: string): boolean {
    return this.documents.delete(id);
  }

  /**
   * Clear all documents
   */
  clear(): void {
    this.documents.clear();
  }

  /**
   * Get store statistics
   */
  getStats(): {
    totalDocuments: number;
    sources: string[];
    averageContentLength: number;
  } {
    const documents = Array.from(this.documents.values());
    const sources = [...new Set(documents.map(doc => doc.metadata.source))];
    const averageContentLength = documents.length > 0 
      ? documents.reduce((sum, doc) => sum + doc.content.length, 0) / documents.length
      : 0;

    return {
      totalDocuments: documents.length,
      sources,
      averageContentLength: Math.round(averageContentLength)
    };
  }

  /**
   * Export documents for backup or migration
   */
  exportDocuments(): VectorDocument[] {
    return this.getAllDocuments();
  }

  /**
   * Import documents from backup
   */
  importDocuments(documents: VectorDocument[]): void {
    this.clear();
    documents.forEach(doc => {
      this.documents.set(doc.id, doc);
    });
  }
}
