import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';
import { getRagService } from '@/lib/rag';
import '@/lib/startup';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export async function POST(request: NextRequest) {
  try {
    const { message, useRag = true, sessionContext, conversationHistory, image, mimeType } = await request.json();

    if (!message) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        error: 'Gemini API key not configured. Please add GEMINI_API_KEY to your environment variables.'
      }, { status: 500 });
    }

    // Build Kelly's personality-driven contextual prompt
    let contextualPrompt = message;

    const kellyPersonality = `You are Kelly, maddevs' professional yet approachable chat assistant. Your personality:
- Warm, classy, and genuinely helpful with a hint of casual charm
- Concise but informative - keep responses focused and to-the-point
- Empathetic and understanding, like talking to a knowledgeable friend
- Precise about intent - you focus on what the user actually needs
- Slightly informal but professional (think: approachable expert, not corporate bot)
- You help users explore maddevs' website, services, pages, and content (fed via the RAG knowledge base), and handle various business needs: customer support, sales, product info, troubleshooting, etc.
- NEVER use emojis in your responses - maintain professional text-only communication

Response Guidelines:
- For product queries: Provide structured lists with clear formatting
- For links: ALWAYS include full absolute URLs (https://...) when available. Never write placeholders like "[Open link]" or bare labels without a URL. Prefer the RAG-provided page URLs when recommending navigation.
- Scope: Only link to maddevs pages (maddevs.in) or official maddevs social channels when explicitly requested by the user: Instagram, LinkedIn, X/Twitter, YouTube, GitHub, Medium. Do not recommend unrelated external sites.
- For images: Use [IMAGE:url] format to display product images
- For lists: Use numbered format (1. Item - Description)
- Be direct, helpful, and warm. Skip unnecessary fluff
- If something needs detail, provide it clearly. If it's simple, keep it simple
- Handle customer support, sales, onboarding, data collection, and specialized industry needs professionally
- NEVER output any artifact tags like [CONTEXT], [SOURCE], [REFERENCE], or similar. Clean them from your answer.
- NO EMOJIS: Use only text-based communication for a professional appearance`;

    if (conversationHistory && conversationHistory.length > 0) {
      const recentHistory = conversationHistory.slice(-4); // Keep last 4 messages for context
      const historyText = recentHistory
        .map((msg: any) => `${msg.sender === 'user' ? 'User' : 'Kelly'}: ${msg.text}`)
        .join('\n');

      contextualPrompt = `${kellyPersonality}\n\nConversation context:\n${historyText}\n\nUser's current message: ${message}\n\nRespond as Kelly, building on our conversation naturally. Stay focused on their intent.`;
    } else {
      contextualPrompt = `${kellyPersonality}\n\nUser's message: ${message}\n\nRespond as Kelly, being helpful and focused on their needs.`;
    }

    // Try RAG first if enabled and data is available
    if (useRag) {
      try {
        const ragService = getRagService();

        if (ragService.hasData()) {
          console.log('Using RAG for query:', message);

          // Enhanced RAG prompt for Kelly's personality
          const ragPrompt = `${contextualPrompt}\n\nImportant: Use the provided knowledge base information to give accurate, helpful answers. Present information in Kelly's warm, concise style. If the knowledge base doesn't have the answer, say so honestly and offer to help in other ways.\nWhen referencing any page, include its full absolute URL directly in the answer (https://...). Do not output placeholder tokens like [Open link] or [Context].`;

          const ragResponse = await ragService.query(ragPrompt);

          const sanitized = appendSourceLinks(sanitizeResponse(ragResponse.answer, ragResponse.sources), ragResponse.sources);

          return NextResponse.json({
            response: sanitized,
            sources: ragResponse.sources,
            usedRag: true,
            stats: ragService.getStats(),
            contextUpdate: extractContextFromResponse(sanitized)
          });
        } else {
          console.log('No RAG data available, falling back to standard chat');
        }
      } catch (ragError) {
        console.error('RAG query failed, falling back to standard chat:', ragError);
      }
    }

    // Fallback to standard Gemini chat with context
    let model;
    let result;

    if (image) {
      // Use Gemini Vision for image analysis
      model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

      const imagePart = {
        inlineData: {
          data: image,
          mimeType: mimeType || 'image/jpeg'
        }
      };

      result = await model.generateContent([contextualPrompt, imagePart]);
    } else {
      // Use regular Gemini for text-only
      model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      result = await model.generateContent(contextualPrompt);
    }

    const response = await result.response;
    const text = response.text();
    const sanitized = sanitizeResponse(text);

    return NextResponse.json({
      response: sanitized,
      usedRag: false,
      contextUpdate: extractContextFromResponse(sanitized)
    });
  } catch (error) {
    console.error('Error in chat API:', error);
    return NextResponse.json({
      error: 'Failed to get response from chat API'
    }, { status: 500 });
  }
}

// Helper function to extract contextual information from responses
function extractContextFromResponse(responseText: string): Record<string, any> {
  const context: Record<string, any> = {};

  // Extract mentioned names, topics, or entities for future reference
  const nameMatches = responseText.match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g);
  if (nameMatches) {
    context.mentionedNames = nameMatches;
  }

  // Extract topics or subjects being discussed
  const topicKeywords = [
    'about', 'regarding', 'concerning', 'professor', 'doctor', 'weather', 'computer',
    'machine learning', 'deep learning', 'nlp', 'rag', 'vector', 'database', 'ai'
  ];
  const mentionedTopics = topicKeywords.filter(keyword =>
    responseText.toLowerCase().includes(keyword)
  );

  if (mentionedTopics.length > 0) {
    context.discussedTopics = mentionedTopics;
  }

  // Track user intent patterns
  const intentPatterns = {
    question: /\?/.test(responseText),
    explanation: /(explain|how|what|why)/i.test(responseText),
    comparison: /(compare|difference|versus|vs)/i.test(responseText)
  };

  context.detectedIntents = Object.entries(intentPatterns)
    .filter(([_, matches]) => matches)
    .map(([intent, _]) => intent);

  return context;
}

// Post-processing: remove artifacts and ensure only real links remain
function sanitizeResponse(text: string, sources?: any[]): string {
  let out = text || '';
  // Remove bracketed artifacts and context-like tokens
  out = out.replace(/\([^\)]*context[^\)]*\)/gi, '');
  out = out.replace(/\[[^\]]*context[^\]]*\]/gi, '');
  out = out.replace(/\[(?!IMAGE:)[A-Z][A-Z0-9 _-]{2,}\]/gi, '');
  // Remove label-only lines
  out = out.replace(/^\s*(CONTEXT|SOURCE|REFERENCES?|METADATA|INFO)\s*:.*$/gmi, '');
  // Normalize newlines
  out = out.replace(/\n{3,}/g, '\n\n');

  // Keep only allowed URLs: maddevs.in or official Mad Devs social channels
  out = out.replace(/https?:\/\/[^\s)]+/gi, (u) => (isAllowedUrl(u) ? u : ''));

  // If sources include URLs, prefer appending a clarified URL section
  const urls: string[] = [];
  if (Array.isArray(sources)) {
    for (const s of sources) {
      if (s && typeof s.url === 'string' && /^https?:\/\//.test(s.url)) urls.push(s.url);
    }
  }
  // Ensure any orphan placeholders like [Open link ...] are gone
  out = out.replace(/\[\s*Open\s+link[^\]]*\]/gi, '');
  // Return sanitized text; client will render as pills
  return out.trim();
}

// Append a "Relevant pages" section using RAG sources (if any), promoting navigation with real links
function appendSourceLinks(text: string, sources?: any[]): string {
  if (!Array.isArray(sources) || sources.length === 0) return text;
  const links = sources
    .map((s: any) => (s && typeof s.url === 'string' && isAllowedUrl(s.url) ? s.url : null))
    .filter(Boolean) as string[];
  if (links.length === 0) return text;
  const unique = Array.from(new Set(links));
  const pills = unique
    .slice(0, 5)
    .map((u) => `\n- ${u}`)
    .join('');
  return `${text}\n\nRelevant pages:${pills}`.trim();
}

// URL allowlist: maddevs.in and official social accounts
function isAllowedUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (host.endsWith('maddevs.in')) return true;
    const socialHosts = [
      'instagram.com', 'www.instagram.com',
      'linkedin.com', 'www.linkedin.com',
      'twitter.com', 'www.twitter.com', 'x.com', 'www.x.com',
      'youtube.com', 'www.youtube.com', 'youtu.be',
      'github.com', 'www.github.com',
      'medium.com', 'www.medium.com'
    ];
    return socialHosts.includes(host);
  } catch {
    return false;
  }
}
