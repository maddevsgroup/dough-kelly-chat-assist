# RAG (Retrieval Augmented Generation) Integration

This project now includes a complete RAG system that enhances your Gemini chatbot with the ability to answer questions based on your own data.

## Features

- **Automatic Text Processing**: Extracts and chunks text from JSON files
- **Google Embeddings**: Uses Google's `text-embedding-004` model for high-quality embeddings
- **In-Memory Vector Store**: Fast development and testing with built-in similarity search
- **Weaviate Integration**: Ready for production with Weaviate vector database
- **Smart Fallback**: Falls back to standard Gemini chat when no relevant data is found
- **RESTful APIs**: Easy data ingestion and management

## 📁 Project Structure

```
lib/rag/
├── text-processor.ts    # Text extraction and chunking utilities
├── embeddings.ts        # Google embedding service
├── vector-store.ts      # In-memory vector storage
├── rag-service.ts       # Main RAG orchestration
├── weaviate-store.ts    # Weaviate integration (for production)
└── index.ts            # Exports and singleton service

app/api/
├── chat/route.ts        # Enhanced chat API with RAG
└── ingest/route.ts      # Data ingestion endpoints

app/components/
└── RagManager.tsx       # UI component for RAG management
```

## Setup Instructions

### 1. Environment Variables
Make sure you have your Gemini API key in `.env.local`:
```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

### 2. Test the System
1. Start your development server:
   ```bash
   npm run dev
   ```

2. The system includes sample data at `public/sample-data.json`

3. Use the ingestion API to load data:
   ```bash
   # Ingest sample data
   curl -X POST http://localhost:3000/api/ingest \
     -H "Content-Type: application/json" \
     -d '{"fileName": "sample-data.json", "source": "Sample Knowledge Base"}'

   # Check RAG status
   curl http://localhost:3000/api/ingest

   # Clear all data
   curl -X DELETE http://localhost:3000/api/ingest
   ```

4. Test RAG-enhanced chat:
   ```bash
   curl -X POST http://localhost:3000/api/chat \
     -H "Content-Type: application/json" \
     -d '{"message": "What is machine learning?", "useRag": true}'
   ```

## How It Works

### Data Processing Pipeline
1. **JSON Parsing**: Recursively extracts text from JSON objects
2. **Text Cleaning**: Normalizes whitespace and removes special characters
3. **Chunking**: Splits text into overlapping chunks (default: 1000 chars with 200 overlap)
4. **Embedding**: Generates embeddings using Google's embedding model
5. **Storage**: Stores in vector database with metadata

### Query Pipeline
1. **Query Embedding**: Convert user question to embedding
2. **Similarity Search**: Find most relevant document chunks
3. **Context Building**: Combine retrieved chunks into context
4. **Answer Generation**: Use Gemini with retrieved context to generate answer

## API Endpoints

### Chat API (`/api/chat`)
```typescript
POST /api/chat
{
  "message": "Your question here",
  "useRag": true  // optional, defaults to true
}

Response:
{
  "response": "Generated answer",
  "sources": [
    {
      "content": "Relevant chunk preview...",
      "source": "source_name",
      "similarity": 0.85
    }
  ],
  "usedRag": true,
  "stats": {
    "totalDocuments": 10,
    "sources": ["Sample Knowledge Base"],
    "averageContentLength": 250
  }
}
```

### Ingestion API (`/api/ingest`)
```typescript
// Ingest data
POST /api/ingest
{
  "fileName": "your-data.json",  // file in public/ folder
  "source": "Custom Source Name"  // optional
}

// Get status
GET /api/ingest

// Clear all data
DELETE /api/ingest
```

## Adding Your Own Data

### 1. Prepare Your JSON File
Place your JSON file in the `public/` folder. The system can handle:
- Arrays of objects
- Nested objects
- Mixed data types
- Any JSON structure

Example:
```json
[
  {
    "title": "Your Document Title",
    "content": "Your document content here...",
    "metadata": {
      "author": "Author Name",
      "date": "2024-01-01"
    }
  }
]
```

### 2. Ingest the Data
```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"fileName": "your-data.json", "source": "Your Knowledge Base"}'
```

### 3. Test Your Data
Ask questions related to your data content, and the system will retrieve relevant information to answer your questions.

## Weaviate Integration

When you're ready to use Weaviate as your vector database:

### 1. Install Weaviate Dependencies
```bash
npm install weaviate-ts-client
```

### 2. Set Up Weaviate
Start Weaviate using Docker:
```bash
docker run -d \
  --name weaviate \
  -p 8080:8080 \
  -e QUERY_DEFAULTS_LIMIT=25 \
  -e AUTHENTICATION_ANONYMOUS_ACCESS_ENABLED=true \
  -e PERSISTENCE_DATA_PATH='/var/lib/weaviate' \
  semitechnologies/weaviate:latest
```

### 3. Update RAG Service
Modify `lib/rag/index.ts` to use WeaviateVectorStore instead of InMemoryVectorStore:

```typescript
import { WeaviateVectorStore } from './weaviate-store';

// Replace InMemoryVectorStore with WeaviateVectorStore
const weaviateStore = new WeaviateVectorStore({
  host: 'localhost:8080',
  geminiApiKey: process.env.GEMINI_API_KEY!,
  className: 'Document'
});

await weaviateStore.initializeSchema();
```

## Best Practices

### Data Preparation
- **Clean Data**: Remove unnecessary formatting and special characters
- **Meaningful Content**: Ensure your JSON contains substantial text content
- **Logical Structure**: Organize data in a way that makes sense for retrieval

### Chunking Strategy
- **Size**: Default 1000 characters works well for most content
- **Overlap**: 200-character overlap helps maintain context across chunks
- **Boundaries**: The system tries to break at sentence/word boundaries

### Query Optimization
- **Specific Questions**: More specific questions yield better results
- **Context**: Include relevant context in your questions
- **Iterative**: Refine questions based on initial results

## 🔍 Troubleshooting

### Common Issues

1. **No embeddings generated**: Check your GEMINI_API_KEY
2. **No relevant results**: Lower the similarity threshold or improve data quality
3. **Slow responses**: Consider using Weaviate for production workloads
4. **Memory issues**: Use chunking and batching for large datasets

### Debug Mode
Enable detailed logging by setting:
```bash
NODE_ENV=development
```

## Production Deployment

For production use:
1. Use Weaviate or another production vector database
2. Implement proper error handling and retry logic
3. Add authentication and rate limiting
4. Monitor embedding API usage and costs
5. Implement data backup and recovery

## 📈 Performance Tips

- **Batch Processing**: Process multiple documents in batches
- **Caching**: Cache frequently accessed embeddings
- **Indexing**: Use proper indexing in production vector databases
- **Monitoring**: Track query performance and accuracy metrics

---

Your RAG system is now ready! Start by ingesting the sample data and asking questions like:
- "What is machine learning?"
- "How do RAG systems work?"
- "What are vector databases used for?"
