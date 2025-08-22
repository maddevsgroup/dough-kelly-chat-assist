'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { X, Send, RotateCcw, Paperclip } from 'lucide-react';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  image?: {
    file: File;
    preview: string;
  };
}

interface SessionContext {
  conversationHistory: Message[];
  contextualMemory: Record<string, any>;
  sessionId: string;
}

interface ChatInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ChatInterface({ isOpen, onClose }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Hi there! I\'m Kelly, your friendly assistant here. What can I help you discover today?',
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [selectedImage, setSelectedImage] = useState<{file: File, preview: string} | null>(null);
  const [sessionContext, setSessionContext] = useState<SessionContext>({
    conversationHistory: [],
    contextualMemory: {},
    sessionId: Date.now().toString()
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSendMessage = async () => {
    if (!inputValue.trim() && !selectedImage) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue || (selectedImage ? 'What can you tell me about this image?' : ''),
      sender: 'user',
      timestamp: new Date(),
      image: selectedImage || undefined,
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputValue;
    const currentImage = selectedImage;
    setInputValue('');
    setSelectedImage(null);

    // Update session context with new message
    setSessionContext(prev => ({
      ...prev,
      conversationHistory: [...prev.conversationHistory, userMessage]
    }));

    // Add typing indicator
    const typingMessage: Message = {
      id: 'typing',
      text: 'Kelly is typing...',
      sender: 'bot',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, typingMessage]);

    try {
      let requestBody: any = {
        message: currentInput || 'What can you tell me about this image?',
        sessionContext: sessionContext,
        conversationHistory: sessionContext.conversationHistory
      };

      // If there's an image, convert it to base64
      if (currentImage) {
        const base64Image = await fileToBase64(currentImage.file);
        requestBody.image = base64Image;
        requestBody.mimeType = currentImage.file.type;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      // Remove typing indicator
      setMessages(prev => prev.filter(msg => msg.id !== 'typing'));

      if (response.ok) {
        const botResponse: Message = {
          id: (Date.now() + 1).toString(),
          text: data.response,
          sender: 'bot',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, botResponse]);
        
        // Update session context with bot response
        setSessionContext(prev => ({
          ...prev,
          conversationHistory: [...prev.conversationHistory, botResponse],
          contextualMemory: { ...prev.contextualMemory, ...data.contextUpdate }
        }));
      } else {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: data.error || 'Sorry, I encountered an error. Please try again.',
          sender: 'bot',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      // Remove typing indicator
      setMessages(prev => prev.filter(msg => msg.id !== 'typing'));
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, I\'m having trouble connecting. Please check your internet connection and try again.',
        sender: 'bot',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    }
    
    // Auto-scroll to bottom
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleRefreshSession = () => {
    const newSessionId = Date.now().toString();
    setMessages([
      {
        id: '1',
        text: 'Hi there! I\'m Kelly, your friendly assistant here. What can I help you discover today?',
        sender: 'bot',
        timestamp: new Date(),
      },
    ]);
    setSessionContext({
      conversationHistory: [],
      contextualMemory: {},
      sessionId: newSessionId
    });
    setInputValue('');
    setSelectedImage(null);
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const preview = URL.createObjectURL(file);
      setSelectedImage({ file, preview });
    }
    // Reset the input value to allow selecting the same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeSelectedImage = () => {
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage.preview);
      setSelectedImage(null);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data:image/jpeg;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
    });
  };

  const formatMessageContent = (text: string): string => {
    if (!text) return '';
    
    // Handle product listings and structured data
    let formattedText = text;
    
    // Convert URLs to clickable links
    formattedText = formattedText.replace(
      /(https?:\/\/[^\s]+)/g,
      '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-800 underline">$1</a>'
    );
    
    // Format product lists (detect patterns like "1. Product Name - $price")
    formattedText = formattedText.replace(
      /(\d+\.\s+)([^-\n]+)(\s*-\s*)([^\n]+)/g,
      '<div class="mb-2 p-2 bg-gray-50 rounded-lg border-l-2 border-black"><strong class="text-black">$2</strong><span class="text-gray-600 ml-2">$4</span></div>'
    );
    
    // Format bullet points
    formattedText = formattedText.replace(
      /^[•·-]\s+(.+)$/gm,
      '<div class="flex items-start mb-1"><span class="text-black mr-2">•</span><span>$1</span></div>'
    );
    
    // Format bold text
    formattedText = formattedText.replace(
      /\*\*([^*]+)\*\*/g,
      '<strong class="font-semibold text-black">$1</strong>'
    );
    
    // Format italic text
    formattedText = formattedText.replace(
      /\*([^*]+)\*/g,
      '<em class="italic">$1</em>'
    );
    
    // Convert line breaks to HTML
    formattedText = formattedText.replace(/\n/g, '<br>');
    
    // Handle image URLs in content (if data contains image_url field)
    formattedText = formattedText.replace(
      /\[IMAGE:([^\]]+)\]/g,
      '<img src="$1" alt="Product image" class="max-w-full h-auto rounded-lg mt-2 mb-2 border border-gray-200" style="max-height: 150px; object-fit: contain;" />'
    );
    
    return formattedText;
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Mobile overlay */}
      <div className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40" onClick={onClose} />
      
      {/* Chat Interface */}
      <div className={`
        fixed z-50 bg-white border border-gray-200 shadow-2xl
        md:bottom-6 md:right-6 md:w-[420px] md:h-[650px] md:rounded-2xl
        inset-0 md:inset-auto
        flex flex-col
        animate-in slide-in-from-bottom-4 md:slide-in-from-bottom-2
        duration-300
      `}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-white">
          <div className="flex items-center space-x-3">
            <Avatar className="w-10 h-10 bg-black">
              <AvatarFallback className="bg-black text-white text-sm font-bold">
                K
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-semibold text-black text-lg">Kelly</h3>
              <p className="text-xs text-gray-500">Assistant</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-gray-400 hover:text-black hover:bg-gray-50 h-8 w-8 p-0 rounded-full"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white relative pb-24">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className="flex items-start space-x-3 max-w-[85%]">
                {message.sender === 'bot' && (
                  <Avatar className="w-8 h-8 bg-black flex-shrink-0 mt-1">
                    <AvatarFallback className="bg-black text-white text-xs font-medium">
                      K
                    </AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={`
                    px-4 py-3 rounded-2xl text-sm leading-relaxed
                    ${message.sender === 'user'
                      ? 'bg-black text-white rounded-br-md ml-auto'
                      : 'bg-gray-50 text-gray-900 border border-gray-100 rounded-bl-md'
                    }
                  `}
                >
                  {message.image && (
                    <div className="mb-3">
                      <img 
                        src={message.image.preview} 
                        alt="Uploaded image" 
                        className="max-w-full h-auto rounded-xl max-h-48 object-contain border border-gray-200"
                      />
                    </div>
                  )}
                  <div dangerouslySetInnerHTML={{ __html: formatMessageContent(message.text) }} />
                  <p className={`text-xs mt-2 ${
                    message.sender === 'user' ? 'text-gray-300' : 'text-gray-400'
                  }`}>
                    {message.timestamp.toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Floating Input Area */}
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100">
          {/* Image Preview */}
          {selectedImage && (
            <div className="mb-3 relative inline-block">
              <img 
                src={selectedImage.preview} 
                alt="Selected image" 
                className="max-h-20 rounded-xl border border-gray-200 shadow-sm"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={removeSelectedImage}
                className="absolute -top-2 -right-2 h-5 w-5 p-0 bg-black hover:bg-gray-800 text-white rounded-full"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
          
          <div className="flex items-center space-x-3 bg-gray-50 rounded-2xl p-2 border border-gray-200">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefreshSession}
              title="Start new session"
              className="text-gray-400 hover:text-black hover:bg-white h-9 w-9 p-0 flex-shrink-0 rounded-xl transition-all duration-200"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              title="Upload image"
              className="text-gray-400 hover:text-black hover:bg-white h-9 w-9 p-0 flex-shrink-0 rounded-xl transition-all duration-200"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
            <div className="flex-1 relative">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Message Kelly..."
                className="bg-transparent border-0 text-gray-900 placeholder-gray-400 focus:ring-0 focus:outline-none pr-12 text-sm"
              />
              <Button
                onClick={handleSendMessage}
                size="sm"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0 bg-black hover:bg-gray-800 text-white rounded-xl transition-all duration-200"
                disabled={!inputValue.trim() && !selectedImage}
              >
                <Send className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
