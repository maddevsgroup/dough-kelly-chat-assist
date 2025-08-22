import { NextRequest, NextResponse } from 'next/server';
import { getRagService } from '@/lib/rag';
import fs from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const { fileName, source } = await request.json();

    if (!fileName) {
      return NextResponse.json({ error: 'fileName is required' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ 
        error: 'Gemini API key not configured. Please add GEMINI_API_KEY to your environment variables.' 
      }, { status: 500 });
    }

    // Read JSON file from public/json-rag directory
    const filePath = path.join(process.cwd(), 'public', 'json-rag', fileName);
    
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ 
        error: `File ${fileName} not found in public/json-rag directory` 
      }, { status: 404 });
    }

    const fileContent = fs.readFileSync(filePath, 'utf-8');
    let jsonData;

    try {
      jsonData = JSON.parse(fileContent);
    } catch (parseError) {
      return NextResponse.json({ 
        error: 'Invalid JSON file format' 
      }, { status: 400 });
    }

    // Get RAG service and ingest data
    const ragService = getRagService();
    const sourceLabel = source || fileName;
    
    console.log(`Starting ingestion of ${fileName} as source: ${sourceLabel}`);
    
    await ragService.ingestJsonData(jsonData, sourceLabel);
    
    const stats = ragService.getStats();
    
    return NextResponse.json({
      message: 'Data ingested successfully',
      stats,
      source: sourceLabel
    });

  } catch (error) {
    console.error('Error ingesting data:', error);
    return NextResponse.json({ 
      error: 'Failed to ingest data: ' + (error as Error).message 
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ 
        error: 'Gemini API key not configured' 
      }, { status: 500 });
    }

    const ragService = getRagService();
    const stats = ragService.getStats();
    
    return NextResponse.json({
      stats,
      hasData: ragService.hasData(),
      sources: ragService.getSources()
    });
  } catch (error) {
    console.error('Error getting RAG stats:', error);
    return NextResponse.json({ 
      error: 'Failed to get RAG statistics' 
    }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ 
        error: 'Gemini API key not configured' 
      }, { status: 500 });
    }

    const ragService = getRagService();
    ragService.clearData();
    
    return NextResponse.json({
      message: 'All RAG data cleared successfully'
    });
  } catch (error) {
    console.error('Error clearing RAG data:', error);
    return NextResponse.json({ 
      error: 'Failed to clear RAG data' 
    }, { status: 500 });
  }
}
