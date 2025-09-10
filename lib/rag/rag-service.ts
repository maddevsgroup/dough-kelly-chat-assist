import { InMemoryVectorStore, SearchResult } from './vector-store';
import { TextProcessor, TextChunk } from './text-processor';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface RAGConfig {
  apiKey: string;
  chunkSize?: number;
  chunkOverlap?: number;
  maxRetrievedChunks?: number;
  similarityThreshold?: number;
}

export interface RAGResponse {
  answer: string;
  sources: Array<{
    content: string;
    source: string;
    similarity: number;
  }>;
  context: string;
}

export class RAGService {
  private vectorStore: InMemoryVectorStore;
  private genAI: GoogleGenerativeAI;
  private config: Required<RAGConfig>;

  constructor(config: RAGConfig) {
    this.config = {
      chunkSize: 1000,
      chunkOverlap: 200,
      maxRetrievedChunks: 5,
      similarityThreshold: 0.1,
      ...config
    };

    this.vectorStore = new InMemoryVectorStore(config.apiKey);
    this.genAI = new GoogleGenerativeAI(config.apiKey);
  }

  /**
   * Ingest JSON data into the vector store
   */
  async ingestJsonData(jsonData: any, source: string): Promise<void> {
    try {
      console.log(`Processing data from source: ${source}`);

      // Process JSON into text chunks
      const chunks = TextProcessor.processJsonToChunks(
        jsonData,
        source,
        this.config.chunkSize,
        this.config.chunkOverlap
      );

      console.log(`Generated ${chunks.length} chunks from ${source}`);

      if (chunks.length === 0) {
        throw new Error('No text content could be extracted from the JSON data');
      }

      // Add chunks to vector store
      await this.vectorStore.addDocuments(chunks);

      console.log(`Successfully ingested ${chunks.length} chunks into vector store`);
    } catch (error) {
      console.error('Error ingesting JSON data:', error);
      throw error;
    }
  }

  /**
   * Query the RAG system with a user question
   */
  async query(question: string): Promise<RAGResponse> {
    try {
      // Route query to the right subset by intent keywords
      const lowerQ = question.toLowerCase();
      const sourceHints: string[] = [];
      if (/\b(nav(igation)?|menu|sitemap|page|where|find|go to)\b/.test(lowerQ)) sourceHints.push('sitemap.json');
      if (/\b(service|offer|pricing|capabilit|what do you do)\b/.test(lowerQ)) sourceHints.push('services.json');
      if (/\bwork|case study|portfolio|project\b/.test(lowerQ)) sourceHints.push('works-one.json');
      if (sourceHints.length === 0) sourceHints.push('website.json');

      // Retrieve relevant documents (boost hinted sources)
      const searchResults = await this.vectorStore.search(
        `${question} \n[prefer-sources:${sourceHints.join(',')}]`,
        this.config.maxRetrievedChunks,
        this.config.similarityThreshold
      );

      if (searchResults.length === 0) {
        return {
          answer: "I don't have enough information in my knowledge base to answer that question. Please make sure you've uploaded relevant data.",
          sources: [],
          context: ""
        };
      }

      // Prepare context from retrieved documents
      const context = this.buildContext(searchResults);

      // Generate answer using Gemini with retrieved context
      const answer = await this.generateAnswer(question, context);

      // Prepare sources for response
      const sources = searchResults.map(result => ({
        content: result.document.content.substring(0, 200) + '...',
        source: result.document.metadata.source,
        similarity: Math.round(result.similarity * 100) / 100
      }));

      return {
        answer,
        sources,
        context
      };
    } catch (error) {
      console.error('Error in RAG query:', error);
      throw error;
    }
  }

  /**
   * Build context string from search results
   */
  private buildContext(searchResults: SearchResult[]): string {
    return searchResults
      .map((result, index) => {
        const source = result.document.metadata.source;
        const content = result.document.content;
        return `[Context ${index + 1}] (Source: ${source}, Similarity: ${(result.similarity * 100).toFixed(1)}%)\n${content}`;
      })
      .join('\n\n');
  }

  /**
   * Generate answer using Gemini with retrieved context
   */
  private async generateAnswer(question: string, context: string): Promise<string> {
    const model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `You are a helpful AI assistant that answers questions based on the provided context. Use the context information to provide accurate and relevant answers.

Context Information:
${context}

User Question: ${question}

Instructions:
1. Answer the question based primarily on the provided context
2. If the context doesn't contain enough information, say so clearly
3. Be concise but comprehensive
4. Reference specific parts of the context when relevant
5. If you need to make inferences, clearly indicate that

Answer:`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  }

  /**
   * Get vector store statistics
   */
  getStats() {
    return this.vectorStore.getStats();
  }

  /**
   * Clear all data from the vector store
   */
  clearData(): void {
    this.vectorStore.clear();
  }

  /**
   * Check if the RAG system has data
   */
  hasData(): boolean {
    return this.vectorStore.getStats().totalDocuments > 0;
  }

  /**
   * Get all sources in the vector store
   */
  getSources(): string[] {
    return this.vectorStore.getStats().sources;
  }
}
