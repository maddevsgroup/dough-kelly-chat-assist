# Weaviate Database Setup for Kelly Chat Assistant

This guide provides complete steps to set up Weaviate database with Docker for enhanced data ingestion and vector storage in your Kelly Chat Assistant.

## Prerequisites

- Docker and Docker Compose installed
- Kelly Chat Assistant project running
- Basic understanding of vector databases

## Step 1: Docker Setup for Weaviate

### 1.1 Create Docker Compose File

Create `docker-compose.weaviate.yml` in your project root:

```yaml
version: '3.4'
services:
  weaviate:
    command:
    - --host
    - 0.0.0.0
    - --port
    - '8080'
    - --scheme
    - http
    image: cr.weaviate.io/semitechnologies/weaviate:1.25.6
    ports:
    - 8080:8080
    - 50051:50051
    restart: on-failure:0
    environment:
      QUERY_DEFAULTS_LIMIT: 25
      AUTHENTICATION_ANONYMOUS_ACCESS_ENABLED: 'true'
      PERSISTENCE_DATA_PATH: '/var/lib/weaviate'
      DEFAULT_VECTORIZER_MODULE: 'none'
      ENABLE_MODULES: 'text2vec-cohere,text2vec-huggingface,text2vec-palm,text2vec-openai,generative-openai,generative-cohere,generative-palm,ref2vec-centroid,reranker-cohere,qna-openai'
      CLUSTER_HOSTNAME: 'node1'
    volumes:
    - weaviate_data:/var/lib/weaviate
volumes:
  weaviate_data:
```

### 1.2 Start Weaviate

```bash
# Start Weaviate database
docker-compose -f docker-compose.weaviate.yml up -d

# Verify it's running
curl http://localhost:8080/v1/meta
```

## Step 2: Environment Configuration

### 2.1 Update .env.local

Add Weaviate configuration to your `.env.local`:

```env
# Existing Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Weaviate Configuration
WEAVIATE_URL=http://localhost:8080
WEAVIATE_API_KEY=optional_if_auth_enabled
USE_WEAVIATE=true
```

### 2.2 Install Weaviate Client

```bash
npm install weaviate-ts-client
```

## Step 3: Kelly Chat Assistant Integration

### 3.1 Update RAG Service Configuration

Modify `lib/rag/index.ts`:

```typescript
import { getRagService as getInMemoryRagService } from './rag-service';
import { WeaviateRagService } from './weaviate-store';

export function getRagService() {
  const useWeaviate = process.env.USE_WEAVIATE === 'true';
  
  if (useWeaviate && process.env.WEAVIATE_URL) {
    console.log('Using Weaviate vector database');
    return new WeaviateRagService();
  } else {
    console.log('Using in-memory vector store');
    return getInMemoryRagService();
  }
}
```

### 3.2 Configure Weaviate Service

The existing `lib/rag/weaviate-store.ts` needs these environment variables:

```typescript
// Weaviate configuration will use:
// - WEAVIATE_URL (default: http://localhost:8080)
// - WEAVIATE_API_KEY (optional)
// - GEMINI_API_KEY (for embeddings)
```

## Step 4: Data Migration and Ingestion

### 4.1 Migrate Existing Data

```bash
# Stop your development server
# Start Weaviate if not running
docker-compose -f docker-compose.weaviate.yml up -d

# Set USE_WEAVIATE=true in .env.local
# Restart development server - data will auto-migrate
npm run dev
```

### 4.2 Verify Data Ingestion

Check Weaviate dashboard or query directly:

```bash
# Check if data exists
curl http://localhost:8080/v1/objects

# Check schema
curl http://localhost:8080/v1/schema
```

## Step 5: Advanced Configuration

### 5.1 Custom Schema (Optional)

Create custom Weaviate schema for your data types:

```json
{
  "class": "KellyDocument",
  "description": "Documents for Kelly Chat Assistant",
  "properties": [
    {
      "name": "content",
      "dataType": ["text"],
      "description": "The document content"
    },
    {
      "name": "source",
      "dataType": ["string"],
      "description": "Source of the document"
    },
    {
      "name": "category",
      "dataType": ["string"],
      "description": "Document category"
    }
  ],
  "vectorizer": "none"
}
```

### 5.2 Performance Tuning

For production, update docker-compose.yml:

```yaml
environment:
  QUERY_DEFAULTS_LIMIT: 100
  PERSISTENCE_DATA_PATH: '/var/lib/weaviate'
  QUERY_MAXIMUM_RESULTS: 10000
  TRACK_VECTOR_DIMENSIONS: 'true'
```

## Step 6: Production Deployment

### 6.1 Persistent Storage

Ensure data persistence:

```yaml
volumes:
  - ./weaviate-data:/var/lib/weaviate  # Local path
  # OR for cloud deployment:
  - weaviate_data:/var/lib/weaviate
```

### 6.2 Authentication (Recommended)

Enable authentication for production:

```yaml
environment:
  AUTHENTICATION_ANONYMOUS_ACCESS_ENABLED: 'false'
  AUTHENTICATION_APIKEY_ENABLED: 'true'
  AUTHENTICATION_APIKEY_ALLOWED_KEYS: 'your-secret-key'
  AUTHENTICATION_APIKEY_USERS: 'admin@example.com'
```

## Step 7: Monitoring and Maintenance

### 7.1 Health Checks

```bash
# Check Weaviate health
curl http://localhost:8080/v1/meta

# Check data count
curl http://localhost:8080/v1/objects?limit=1

# Monitor logs
docker-compose -f docker-compose.weaviate.yml logs -f weaviate
```

### 7.2 Backup Strategy

```bash
# Create backup
docker exec weaviate_container tar -czf /backup.tar.gz /var/lib/weaviate

# Copy backup out
docker cp weaviate_container:/backup.tar.gz ./weaviate-backup.tar.gz
```

## Step 8: Troubleshooting

### Common Issues:

1. **Connection Refused**: Ensure Weaviate is running on port 8080
2. **Schema Errors**: Check if schema matches your data structure
3. **Memory Issues**: Increase Docker memory allocation
4. **Slow Queries**: Check vector dimensions and indexing

### Debug Commands:

```bash
# Check Weaviate status
docker-compose -f docker-compose.weaviate.yml ps

# View logs
docker-compose -f docker-compose.weaviate.yml logs weaviate

# Restart Weaviate
docker-compose -f docker-compose.weaviate.yml restart weaviate
```

## Benefits of Using Weaviate

1. **Scalability**: Handle millions of vectors efficiently
2. **Persistence**: Data survives server restarts
3. **Performance**: Optimized vector search algorithms
4. **Flexibility**: Support for multiple data types and schemas
5. **Production Ready**: Built for enterprise use cases

## Switching Back to In-Memory

To revert to in-memory storage:

1. Set `USE_WEAVIATE=false` in `.env.local`
2. Restart development server
3. Data will use in-memory vector store

Your Kelly Chat Assistant now supports both in-memory and Weaviate vector storage, providing flexibility for development and production environments.
