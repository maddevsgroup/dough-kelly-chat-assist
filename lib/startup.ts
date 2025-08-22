import { autoIngestData } from './auto-ingest';

let isInitialized = false;

export async function initializeApp() {
  if (isInitialized) {
    return;
  }

  console.log('Initializing Kelly Chat Assistant...');
  
  try {
    // Auto-ingest data on startup
    await autoIngestData();
    isInitialized = true;
    console.log('Kelly Chat Assistant initialized successfully');
  } catch (error) {
    console.error('Failed to initialize app:', error);
  }
}

// Auto-initialize when this module is imported
if (typeof window === 'undefined') {
  // Only run on server side
  initializeApp();
}
