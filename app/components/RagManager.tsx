'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface RagStats {
  totalDocuments: number;
  sources: string[];
  averageContentLength: number;
}

interface RagStatus {
  stats: RagStats;
  hasData: boolean;
  sources: string[];
}

export function RagManager() {
  const [ragStatus, setRagStatus] = useState<RagStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchRagStatus = async () => {
    try {
      const response = await fetch('/api/ingest');
      const data = await response.json();
      setRagStatus(data);
    } catch (error) {
      console.error('Error fetching RAG status:', error);
    }
  };

  const ingestSampleData = async () => {
    setLoading(true);
    setMessage('');
    
    try {
      const response = await fetch('/api/ingest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: 'sample-data.json',
          source: 'Sample Knowledge Base'
        }),
      });

      const data = await response.json();
      
      if (response.ok) {
        setMessage(`✅ Successfully ingested data! Added ${data.stats.totalDocuments} document chunks.`);
        await fetchRagStatus();
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`❌ Error ingesting data: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const clearRagData = async () => {
    setLoading(true);
    setMessage('');
    
    try {
      const response = await fetch('/api/ingest', {
        method: 'DELETE',
      });

      const data = await response.json();
      
      if (response.ok) {
        setMessage('✅ All RAG data cleared successfully');
        await fetchRagStatus();
      } else {
        setMessage(`❌ Error: ${data.error}`);
      }
    } catch (error) {
      setMessage(`❌ Error clearing data: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRagStatus();
  }, []);

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>RAG System Manager</CardTitle>
        <CardDescription>
          Manage your knowledge base for enhanced chat responses
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {ragStatus && (
          <div className="p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold mb-2">Current Status</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Documents:</span> {ragStatus.stats.totalDocuments}
              </div>
              <div>
                <span className="font-medium">Has Data:</span> {ragStatus.hasData ? '✅ Yes' : '❌ No'}
              </div>
              <div className="col-span-2">
                <span className="font-medium">Sources:</span> {ragStatus.sources.length > 0 ? ragStatus.sources.join(', ') : 'None'}
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Button 
            onClick={ingestSampleData} 
            disabled={loading}
            className="flex-1"
          >
            {loading ? 'Processing...' : 'Ingest Sample Data'}
          </Button>
          <Button 
            onClick={clearRagData} 
            disabled={loading}
            variant="outline"
            className="flex-1"
          >
            {loading ? 'Processing...' : 'Clear All Data'}
          </Button>
        </div>

        <Button 
          onClick={fetchRagStatus} 
          variant="secondary"
          className="w-full"
        >
          Refresh Status
        </Button>

        {message && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm">{message}</p>
          </div>
        )}

        <div className="text-xs text-gray-500 space-y-1">
          <p><strong>Instructions:</strong></p>
          <p>1. Click "Ingest Sample Data" to load the sample knowledge base</p>
          <p>2. Once data is loaded, your chat will use RAG for relevant questions</p>
          <p>3. Try asking: &quot;What is machine learning?&quot; or &quot;How do RAG systems work?&quot;</p>
          <p>4. To add your own data, place JSON files in the public folder and modify the fileName in the code</p>
        </div>
      </CardContent>
    </Card>
  );
}
