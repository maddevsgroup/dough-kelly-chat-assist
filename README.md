# [DOUGH] kelly - ask away

**kelly** is a professional yet approachable AI chat assistant built with Next.js, featuring advanced RAG (Retrieval Augmented Generation) capabilities, image analysis, and seamless business integration.

*Developed @ maddevs*

## Features

### **Kelly's Personality**
- **Warm & Professional**: Classy, genuinely helpful with casual charm
- **Concise & Focused**: Direct responses without unnecessary fluff  
- **Empathetic**: Like talking to a knowledgeable friend
- **Business-Ready**: Handles customer support, sales, product info, troubleshooting
- **Text-Only Communication**: Professional, emoji-free responses

### **Advanced AI Capabilities**
- **RAG Integration**: Semantic search with custom knowledge base
- **Vision Analysis**: Image upload and analysis with Gemini 2.0 Flash
- **Contextual Memory**: Session-based conversation history
- **Auto-Ingestion**: Automatic data loading from JSON files
- **Dual Storage**: In-memory vectors + optional Weaviate database

### **Modern UI/UX**
- **Floating Chat Interface**: Elegant, non-intrusive design
- **Image Preview**: Upload and preview images before sending
- **Session Management**: Refresh conversations with context retention
- **Responsive Design**: Works seamlessly across devices
- **Auto-Scroll**: Smooth conversation flow

## Quick Start

### Prerequisites
- Node.js 18+ 
- npm/yarn/pnpm
- Gemini API key

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd kelly-chat-assist

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
```

### Environment Configuration

Create `.env.local` with your API keys:

```env
# Required: Gemini API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Weaviate Database
WEAVIATE_URL=http://localhost:8080
USE_WEAVIATE=false
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to start chatting with Kelly.

## Data Ingestion

### Automatic JSON Processing

Kelly automatically ingests data from `public/json-rag/` directory:

```bash
public/json-rag/
├── sample-data.json          # AI/ML knowledge base
├── sample-products.json      # Product catalog
└── your-custom-data.json     # Your business data
```

### Supported Data Formats

```json
{
  "items": [
    {
      "id": "unique_id",
      "type": "article|product|faq|service",
      "title": "Clear, descriptive title",
      "content": "Main content for semantic search",
      "metadata": {
        "category": "Support|Sales|Technical",
        "tags": ["keyword1", "keyword2"],
        "url": "source_url"
      }
    }
  ]
}
```

## Architecture

### Core Components

- **`app/components/ChatInterface.tsx`** - Main chat UI component
- **`app/components/FloatingButton.tsx`** - Chat activation button
- **`app/api/chat/route.ts`** - AI chat endpoint with RAG
- **`lib/rag/`** - RAG system (embeddings, vector store, text processing)
- **`lib/auto-ingest.ts`** - Automatic data ingestion pipeline

### RAG System Flow

```
JSON Data → Text Processing → Chunking → Embeddings → Vector Store → Semantic Search → AI Response
```

## Technical Specifications

### Frontend Stack
- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **UI Components**: Shadcn/ui
- **Icons**: Lucide React
- **TypeScript**: Full type safety

### Backend & AI
- **AI Model**: Google Gemini 2.0 Flash (text + vision)
- **Embeddings**: Google text-embedding-004
- **Vector Storage**: In-memory + optional Weaviate
- **Text Processing**: Custom chunking with overlap
- **Image Processing**: Base64 conversion with MIME detection

### Performance Features
- **Streaming Responses**: Real-time AI response streaming
- **Session Management**: Contextual conversation memory
- **Auto-Ingestion**: Background data processing
- **Error Handling**: Graceful fallbacks and retry logic
- **Memory Optimization**: Efficient vector storage and cleanup

## Advanced Setup

### Weaviate Database Integration

For production-scale vector storage:

```bash
# Start Weaviate with Docker
docker-compose -f docker-compose.weaviate.yml up -d

# Enable Weaviate in .env.local
USE_WEAVIATE=true
WEAVIATE_URL=http://localhost:8080
```

See [WEAVIATE_SETUP.md](./WEAVIATE_SETUP.md) for complete instructions.

### Data Scraping & Ingestion

For automated data collection:

```bash
# Install scraping dependencies
pip install beautifulsoup4 requests scrapy playwright

# Run custom scraping scripts
python scripts/scrape-knowledge-base.py
```

See [DATA_INGESTION_GUIDE.md](./DATA_INGESTION_GUIDE.md) for comprehensive scraping strategies.

## Usage Examples

### Basic Chat
```
User: "What services do you offer?"
Kelly: "Based on our service catalog, we provide..."
```

### Image Analysis
```
User: [uploads car image] "What car is this?"
Kelly: "This appears to be a 2023 Tesla Model S based on..."
```

### Knowledge Base Queries
```
User: "How do I reset my password?"
Kelly: "Here's the step-by-step process from our support documentation..."
```

## Business Use Cases

### Customer Support
- **FAQ Automation**: Instant answers from knowledge base
- **Ticket Deflection**: Resolve common issues before escalation
- **24/7 Availability**: Always-on customer assistance

### Sales & Marketing
- **Product Information**: Detailed specs and comparisons
- **Lead Qualification**: Intelligent customer interaction
- **Content Discovery**: Help users find relevant resources

### Internal Operations
- **Employee Onboarding**: Company policy and procedure guidance
- **Technical Documentation**: Code examples and API references
- **Process Automation**: Workflow and troubleshooting assistance

## Security & Privacy

- **API Key Protection**: Environment-based configuration
- **No Data Persistence**: Conversations not stored permanently
- **Local Processing**: Embeddings generated locally
- **Secure Uploads**: Image processing with validation

## Deployment

### Vercel (Recommended)
```bash
# Deploy to Vercel
vercel --prod

# Set environment variables in Vercel dashboard
GEMINI_API_KEY=your_key_here
```

### Docker Deployment
```bash
# Build container
docker build -t kelly-chat-assist .

# Run with environment
docker run -p 3000:3000 -e GEMINI_API_KEY=your_key kelly-chat-assist
```

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- **Google Gemini**: Advanced AI capabilities
- **Weaviate**: Vector database infrastructure  
- **Next.js**: React framework excellence
- **Tailwind CSS**: Utility-first styling
- **maddevs**: Development and innovation

---

**Ready to chat?** Start the development server and ask Kelly anything!
