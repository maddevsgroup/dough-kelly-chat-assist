import { RAGService } from './rag-service';

// Global singleton RAG service instance that persists across requests
declare global {
  var __ragServiceInstance: RAGService | undefined;
}

export function getRagService(): RAGService {
  if (!global.__ragServiceInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }
    
    global.__ragServiceInstance = new RAGService({
      apiKey,
      chunkSize: 1000,
      chunkOverlap: 200,
      maxRetrievedChunks: 5,
      similarityThreshold: 0.1
    });
  }
  
  return global.__ragServiceInstance;
}

export * from './rag-service';
export * from './vector-store';
export * from './embeddings';
export * from './text-processor';
