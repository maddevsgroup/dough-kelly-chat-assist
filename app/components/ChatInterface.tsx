'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import Image from 'next/image';
import ScrollProgressBar from './ScrollProgressBar';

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
    const [selectedImage, setSelectedImage] = useState<{ file: File, preview: string } | null>(null);
    const [sessionContext, setSessionContext] = useState<SessionContext>({
        conversationHistory: [],
        contextualMemory: {},
        sessionId: Date.now().toString()
    });
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    // Voice mode removed

    // Voice mode removed

    // Split long bot messages into tightly paragraphed segments for multiple bubbles
    const segmentMessage = (text: string): string[] => {
        if (!text) return [];
        // Normalize line breaks
        const normalized = text.replace(/\r\n/g, '\n').trim();
        // Prefer splitting on blank lines (double newlines)
        let parts = normalized.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
        // If still one very long chunk, soft-split by sentence boundaries
        if (parts.length === 1 && parts[0].length > 900) {
            const sentences = parts[0].split(/(?<=[.!?])\s+/);
            const out: string[] = [];
            let buf = '';
            for (const s of sentences) {
                if ((buf + ' ' + s).trim().length > 600) {
                    if (buf.trim()) out.push(buf.trim());
                    buf = s;
                } else {
                    buf = (buf ? buf + ' ' : '') + s;
                }
            }
            if (buf.trim()) out.push(buf.trim());
            parts = out;
        }
        return parts;
    };

    const fileToBase64 = useCallback((file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                const result = reader.result as string;
                const base64 = result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
        });
    }, []);

    // Voice mode removed

    const handleSendMessage = useCallback(async (spokenText?: string) => {
        const messageToSend = spokenText || inputValue;
        if (!messageToSend.trim() && !selectedImage) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            text: messageToSend || (selectedImage ? 'What can you tell me about this image?' : ''),
            sender: 'user',
            timestamp: new Date(),
            image: selectedImage || undefined,
        };

        setMessages(prev => [...prev, userMessage]);
        const currentInput = messageToSend;
        const currentImage = selectedImage;
        setInputValue('');
        setSelectedImage(null);

        setSessionContext(prev => ({
            ...prev,
            conversationHistory: [...prev.conversationHistory, userMessage]
        }));

        const typingMessage: Message = {
            id: 'typing',
            text: '...',
            sender: 'bot',
            timestamp: new Date(),
        };
        setMessages(prev => [...prev, typingMessage]);

        // Voice mode removed

        try {
            let requestBody: any = {
                message: currentInput || 'What can you tell me about this image?',
                sessionContext: sessionContext,
                conversationHistory: sessionContext.conversationHistory
            };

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

            setMessages(prev => prev.filter(msg => msg.id !== 'typing'));

            if (response.ok) {
                const botResponse: Message = {
                    id: (Date.now() + 1).toString(),
                    text: data.response,
                    sender: 'bot',
                    timestamp: new Date(),
                };
                setMessages(prev => [...prev, botResponse]);

                // Voice mode removed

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
                // Voice mode removed
            }
        } catch (error) {
            setMessages(prev => prev.filter(msg => msg.id !== 'typing'));

            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: 'Sorry, I\'m having trouble connecting. Please check your internet connection and try again.',
                sender: 'bot',
                timestamp: new Date(),
            };
            setMessages(prev => [...prev, errorMessage]);
            // Voice mode removed
        }

        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        }, 100);
    }, [inputValue, selectedImage, setMessages, setInputValue, setSelectedImage, setSessionContext, messagesEndRef, fileToBase64, sessionContext]);

    const handleRefreshSession = useCallback(() => {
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
        // Voice mode removed
    }, [setMessages, setSessionContext, setInputValue, setSelectedImage]);

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && file.type.startsWith('image/')) {
            const preview = URL.createObjectURL(file);
            setSelectedImage({ file, preview });
        }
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

    // Voice mode removed

    // Voice mode removed

    const formatMessageContent = (text: string): string => {
        if (!text) return '';

        let formattedText = text;

        // Strip '(Context ...)' parentheticals and any square-bracket segments containing 'context' (case-insensitive)
        formattedText = formattedText.replace(/\([^\)]*context[^\)]*\)/gi, '');
        formattedText = formattedText.replace(/\[[^\]]*context[^\]]*\]/gi, '');

        // Clean RAG artifacts like [CONTEXT], [SOURCE], etc., but keep [IMAGE:...]
        formattedText = formattedText.replace(/\[(?!IMAGE:)[A-Z][A-Z0-9 _-]{2,}\]/gi, '');
        formattedText = formattedText.replace(/^\s*(CONTEXT|SOURCE|REFERENCES?|METADATA|INFO)\s*:.*$/gmi, '');
        formattedText = formattedText.replace(/\n{3,}/g, '\n\n');

        // Links as pill buttons
        // Remove orphan placeholders like "[Open link ...]" if any remain
        formattedText = formattedText.replace(/\[\s*Open\s+link[^\]]*\]/gi, '');

        // Markdown links [text](url) -> pill buttons
        formattedText = formattedText.replace(
            /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
            '<a href="$2" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-200 text-black hover:bg-gray-300 transition-colors">$1<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg></a>'
        );

        // Plain URLs -> pill buttons
        const detectedUrls = (text.match(/https?:\/\/[^\s)]+/g) || []);
        formattedText = formattedText.replace(
            /(https?:\/\/[^\s]+)/g,
            '<a href="$1" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-200 text-black hover:bg-gray-300 transition-colors">Open link<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg></a>'
        );
        // If no links rendered but a URL exists, append a button for the first URL
        if (!/href=\"https?:/.test(formattedText) && detectedUrls.length > 0) {
            const firstUrl = detectedUrls[0];
            formattedText += ` <a href="${firstUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-200 text-black hover:bg-gray-300 transition-colors">Open link<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 17 17 7\"/><path d=\"M7 7h10v10\"/></svg></a>`;
        }

        // Product-like lists into compact cards
        formattedText = formattedText.replace(
            /(\d+\.\s+)([^-\n]+)(\s*-\s*)([^\n]+)/g,
            '<div class="mb-3 p-3 rounded-xl bg-white text-black shadow-sm border border-gray-200"><div class="font-semibold">$2</div><div class="text-sm text-gray-700 mt-1">$4</div></div>'
        );

        // Structured blocks (Title/Link/Price/Description) into a richer card
        formattedText = formattedText.replace(
            /(?:^|\n)Title:\s*(.+?)\n(?:Link:\s*(https?:\/\/[^\s]+)\n)?(?:Price:\s*([^\n]+)\n)?(?:Description:\s*([\s\S]*?))(?:\n{2,}|$)/g,
            (_m, title, link, price, desc) => {
                const linkHtml = link ? `<a href="${link}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-200 text-black hover:bg-gray-300 transition-colors">Visit<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg></a>` : '';
                const priceHtml = price ? `<div class="text-sm text-gray-700"><span class="font-medium">Price:\u00A0</span>${price}</div>` : '';
                const safeDesc = (desc || '').trim().replace(/\n/g, '<br>');
                return `\n<div class="mb-3 p-4 rounded-xl bg-white text-black shadow-sm border border-gray-200">` +
                    `<div class="flex items-start justify-between gap-3">` +
                    `<div class="font-semibold">${title}</div>` +
                    `${linkHtml}` +
                    `</div>` +
                    `${priceHtml}` +
                    `<div class="text-sm text-gray-800 mt-2">${safeDesc}</div>` +
                    `</div>`;
            }
        );

        // Bullets, emphasis
        formattedText = formattedText.replace(
            /^[•·-]\s+(.+)$/gm,
            '<div class="flex items-start mb-1"><span class="text-black mr-2">•</span><span>$1</span></div>'
        );
        formattedText = formattedText.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-black">$1</strong>');
        formattedText = formattedText.replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>');

        // Images and line breaks
        formattedText = formattedText.replace(/\n/g, '<br>');
        formattedText = formattedText.replace(/\[IMAGE:([^\]]+)\]/g, '<img src="$1" alt="Product image" class="max-w-full h-auto rounded-lg mt-2 mb-2 border border-gray-200" style="max-height: 150px; object-fit: contain;" />');

        return formattedText;
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
            setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
            }, 50);
        }
    };

    // Visual viewport handling to keep chat above keyboard and avoid overlap on mobile
    useEffect(() => {
        if (!isOpen) return;

        const container = containerRef.current;
        if (!container) return;

        // Initialize CSS custom properties for dynamic viewport sizing
        container.style.setProperty('--vvh', '100dvh');
        container.style.setProperty('--vdvw', '100dvw');
        container.style.setProperty('--keyboard-inset', '0px');

        const applyViewport = () => {
            const vv = (typeof window !== 'undefined' && (window as any).visualViewport) ? (window as any).visualViewport : null;
            if (vv) {
                const height = Math.round(vv.height);
                const width = Math.round(vv.width);
                const offsetTop = Math.round(vv.offsetTop || 0);
                const keyboardInset = Math.max((window.innerHeight || height) - (height + offsetTop), 0);
                container.style.setProperty('--vvh', height + 'px');
                container.style.setProperty('--vdvw', width + 'px');
                container.style.setProperty('--keyboard-inset', keyboardInset + 'px');
            } else {
                container.style.setProperty('--vvh', '100dvh');
                container.style.setProperty('--vdvw', '100dvw');
                container.style.setProperty('--keyboard-inset', '0px');
            }
        };

        applyViewport();

        let vv: any = (typeof window !== 'undefined' && (window as any).visualViewport) ? (window as any).visualViewport : null;
        if (vv) {
            const onVvResize = () => {
                applyViewport();
                // Keep the last message visible when viewport height changes (keyboard show/hide)
                setTimeout(() => {
                    messagesEndRef.current?.scrollIntoView({ behavior: 'instant', block: 'end' } as any);
                }, 0);
            };
            vv.addEventListener('resize', onVvResize);
            vv.addEventListener('scroll', applyViewport);
            // store handler on element for cleanup
            (vv as any).__onVvResize = onVvResize;
        } else {
            window.addEventListener('resize', applyViewport);
        }

        return () => {
            if (vv) {
                vv.removeEventListener('resize', (vv as any).__onVvResize || applyViewport);
                vv.removeEventListener('scroll', applyViewport);
            } else {
                window.removeEventListener('resize', applyViewport);
            }
        };
    }, [isOpen]);

    // Prevent iOS zoom on focus on MOBILE ONLY by ensuring font-size >= 16px and adjusting meta
    useEffect(() => {
        if (!isOpen) return;
        if (typeof window === 'undefined') return;
        if (window.innerWidth >= 768) return; // desktop/tablet unchanged
        const existing = document.querySelector('meta[name="viewport"]') as HTMLMetaElement | null;
        if (existing) {
            // Keep existing but ensure maximum-scale isn't forcing zoom
            if (!/maximum-scale/.test(existing.content)) {
                existing.content += ', maximum-scale=1';
            }
            if (!/user-scalable/.test(existing.content)) {
                existing.content += ', user-scalable=no';
            }
        }
    }, [isOpen]);

    // MutationObserver scroll-keeper: keep last message in view on DOM changes (e.g., input growth, images load)
    useEffect(() => {
        if (!isOpen) return;
        const container = messagesContainerRef.current;
        const end = messagesEndRef.current;
        if (!container || !end) return;

        const observer = new MutationObserver(() => {
            end.scrollIntoView({ behavior: 'instant', block: 'end' } as any);
        });

        observer.observe(container, {
            childList: true,
            subtree: true,
            attributes: true,
            characterData: true,
        });

        return () => observer.disconnect();
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <>
            <div className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-30" onClick={onClose} />

            {/* Chat Interface */}
            <div ref={containerRef} data-chat-container className={`
        fixed z-40 border border-transparent shadow-2xl rounded-none md:rounded-2xl
        md:bottom-6 md:right-6 md:w-[420px] md:h-[650px]
        inset-0 md:inset-auto
        flex flex-col
        animate-in slide-in-from-bottom-4 md:slide-in-from-bottom-2
        duration-300
        h-[var(--vvh)] w-[var(--vdvw)]
      `}>
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-transparent bg-[#1A1A1A] rounded-none md:rounded-t-2xl">
                    <div className="flex items-center space-x-3">
                        <Avatar className="w-14 h-14">
                            <AvatarFallback className="bg-transparent text-white text-sm font-bold flex items-center justify-center">
                                <Image src="/just-logo.svg" alt="Kelly Logo" width={35} height={35} className="w-12 h-12 object-contain" />
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <span style={{ fontFamily: '"Meow Script", cursive' }} className="block text-white text-3xl leading-none">kelly</span>
                            <p className="text-xs text-gray-400">assistant</p>
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClose}
                        className="text-gray-400 hover:text-white hover:bg-transparent h-8 w-18 p-0 rounded-full"
                    >
                        <Image src="/close.svg" alt="Close" width={44} height={14} />
                    </Button>
                </div>

                {/* Chat Messages */}
                <div ref={messagesContainerRef} className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6 bg-[#230000] relative pb-0 md:pb-0 custom-scrollbar"
                    style={{ WebkitOverflowScrolling: 'touch' }}>
                    {/* Left-edge scroll progress inside chat container; keep above messages */}
                    <ScrollProgressBar position="container" bottomOffset={0} />
                    {messages.map((message) => {
                        if (message.id === 'typing') {
                            return (
                                <div key={message.id} className="flex justify-start">
                                    <div className="flex items-center space-x-2 pl-1">
                                        <Avatar className="w-8 h-8 bg-black flex-shrink-0 mt-1">
                                            <AvatarFallback className="bg-black text-white text-xs font-medium">
                                                <Image src="/just-logo.svg" alt="Kelly Logo" width={12} height={12} className="w-5 h-5 object-contain" />
                                            </AvatarFallback>
                                        </Avatar>
                                        <span className="text-white text-base md:text-lg leading-relaxed lowercase">{message.text}</span>
                                    </div>
                                </div>
                            );
                        }
                        return (
                            <div
                                key={message.id}
                                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className="flex items-start space-x-3 max-w-[85%]">
                                    {message.sender === 'bot' && (
                                        <Avatar className="w-8 h-8 bg-black flex-shrink-0 mt-1">
                                            <AvatarFallback className="bg-black text-white text-xs font-medium">
                                                <Image src="/just-logo.svg" alt="Kelly Logo" width={12} height={12} className="w-5 h-5 object-contain" />
                                            </AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div className="flex flex-col gap-2 w-full">
                                        {message.image && (
                                            <div className="mb-1">
                                                <img
                                                    src={message.image.preview}
                                                    alt="Uploaded image"
                                                    className="max-w-full h-auto rounded-xl max-h-48 object-contain border border-transparent"
                                                />
                                            </div>
                                        )}
                                        {(message.sender === 'bot' ? segmentMessage(message.text) : [message.text]).map((seg, idx) => (
                                            <div
                                                key={idx}
                                                className={`px-4 py-3 rounded-2xl text-sm leading-relaxed lowercase ${message.sender === 'user'
                                                    ? 'bg-black/80 text-white rounded-br-md ml-auto'
                                                    : 'bg-black/70 text-white border border-transparent rounded-bl-md backdrop-blur-sm'
                                                    }`}
                                                dangerouslySetInnerHTML={{ __html: formatMessageContent(seg) }}
                                            />
                                        ))}
                                        <p className="text-xs mt-1 text-gray-400">
                                            {message.timestamp.toLocaleTimeString([], {
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    <div ref={messagesEndRef} />
                </div>

                {/* Floating Input Area */}
                <div className="px-1 pt-4 bg-[#1A1A1A] border-b border-l border-r border-transparent rounded-none md:rounded-b-2xl border-t border-transparent"
                    style={{
                        // Container tracks visual viewport; only account for safe-area
                        paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)'
                    }}>
                    {/* Image Preview */}
                    {selectedImage && (
                        <div className="mb-3 relative inline-block">
                            <img
                                src={selectedImage.preview}
                                alt="Selected image"
                                className="max-h-20 rounded-xl border border-transparent shadow-sm"
                            />
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={removeSelectedImage}
                                className="absolute -top-2 -right-2 h-5 w-5 p-0 bg-black hover:bg-gray-800 text-white rounded-full"
                            >
                                <Image src="/close.svg" alt="Remove Image" width={10} height={10} />
                            </Button>
                        </div>
                    )}

                    <div className="flex gap-2 items-center justify-start mb-2 px-3">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleRefreshSession}
                            title="Start new session"
                            className="text-white hover:text-white hover:bg-transparent h-9 w-9 p-0 flex-shrink-0 rounded-xl transition-all duration-200"
                        >
                            <Image src="/refresh.svg" alt="Refresh" width={16} height={16} />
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
                            className="text-white hover:text-white hover:bg-transparent h-9 w-9 p-0 flex-shrink-0 rounded-xl transition-all duration-200"
                        >
                            <Image src="/attachment.svg" alt="Attach" width={16} height={16} />
                        </Button>
                        {/* Voice mode removed */}
                    </div>

                    <div className="flex items-center space-x-3 rounded-full pl-4 pr-2 h-10">
                        <div className="flex-1 relative h-full">
                            <Input
                                ref={inputRef}
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                onKeyPress={handleKeyPress}
                                onFocus={() => {
                                    setTimeout(() => {
                                        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
                                    }, 300);
                                }}
                                placeholder="ask away"
                                inputMode="text"
                                enterKeyHint="send"
                                className="bg-[#3A3A3A] border-[0] rounded-full text-white placeholder-gray-400 focus:ring-0 focus:outline-none focus:shadow-none focus:border-transparent ring-0 outline-none pr-24 text-[16px] md:text-sm h-full"
                            />
                            <button
                                type="button"
                                onClick={() => handleSendMessage()}
                                className="absolute right-0 top-1/2 -translate-y-1/2 h-10 px-9 bg-gray-200 hover:bg-gray-300 text-black rounded-full transition-all duration-200 font-medium z-10 pointer-events-auto"
                                disabled={!inputValue.trim() && !selectedImage}
                                aria-label="Send message"
                            >
                                <Image src="/right.svg" alt="Send" width={16} height={16} />
                            </button>
                        </div>
                    </div>
                    {/* Disclaimer under input */}
                    <div className="mt-2 text-center text-[11px] text-gray-400/80">
                        the chatbot can generate wrong responses. use with precaution.
                    </div>
                </div>
            </div>
        </>
    );
}