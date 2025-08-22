import { getRagService } from '@/lib/rag';
import fs from 'fs';
import path from 'path';

export async function autoIngestData() {
  try {
    if (!process.env.GEMINI_API_KEY) {
      console.log('Gemini API key not configured, skipping auto-ingestion');
      return;
    }

    const ragService = getRagService();
    
    // Check if data is already loaded
    if (ragService.hasData()) {
      console.log('RAG data already loaded, skipping auto-ingestion');
      return;
    }

    // Look for JSON files in the json-rag directory
    const ragJsonDir = path.join(process.cwd(), 'public', 'json-rag');
    
    if (!fs.existsSync(ragJsonDir)) {
      console.log('No json-rag directory found, skipping auto-ingestion');
      return;
    }

    const files = fs.readdirSync(ragJsonDir).filter(file => file.endsWith('.json'));
    
    if (files.length === 0) {
      console.log('No JSON files found in json-rag directory');
      return;
    }

    console.log(`Found ${files.length} JSON file(s) for auto-ingestion`);

    // Ingest each JSON file
    for (const file of files) {
      try {
        const filePath = path.join(ragJsonDir, file);
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const jsonData = JSON.parse(fileContent);
        
        const sourceLabel = `Auto-loaded: ${file}`;
        console.log(`Auto-ingesting ${file} as source: ${sourceLabel}`);
        
        await ragService.ingestJsonData(jsonData, sourceLabel);
        
        console.log(`Successfully auto-ingested ${file}`);
      } catch (fileError) {
        console.error(`Failed to auto-ingest ${file}:`, fileError);
      }
    }

    const stats = ragService.getStats();
    console.log(`Auto-ingestion completed. Total documents: ${stats.totalDocuments}, Sources: ${stats.sources}`);
    
  } catch (error) {
    console.error('Error during auto-ingestion:', error);
  }
}
