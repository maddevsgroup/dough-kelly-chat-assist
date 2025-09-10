'use client';

import { useState, useEffect } from 'react';
import ChatInterface from './ChatInterface';
import { gsap } from 'gsap';
import Image from 'next/image';
import { useRef } from 'react';
import { usePathname } from 'next/navigation';

export default function FloatingButton() {
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const capsuleRef = useRef<HTMLDivElement | null>(null);
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const pathname = usePathname();
    const [isTeasing, setIsTeasing] = useState(false);
    const [teaseText, setTeaseText] = useState<string | null>(null);

    const messages = [
        "hello, welcome to maddevs, im kelly!",
        "ask me anything!",
        "how can I help you today?"
    ];

    useEffect(() => {
        // Slide-in on mount from the right
        if (wrapperRef.current) {
            gsap.fromTo(wrapperRef.current, { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: 'power2.out' });
        }
        // Ensure capsule starts as circle; no auto-tease
        if (capsuleRef.current) {
            gsap.set(capsuleRef.current, { width: 80 });
        }
    }, []);

    // Route-specific intro tease ~2s after load/navigation
    useEffect(() => {
        const t = setTimeout(() => {
            if (!isChatOpen && !isHovered && capsuleRef.current) {
                const routeMessages: Record<string, string> = {
                    '/': 'welcome to maddevs, im kelly!',
                    '/services': 'explore our services, how we can we help you?',
                    '/works': 'see our work',
                    '/products': 'browse our products',
                    '/contact': 'hello, about maddevs!'
                };
                const msg = routeMessages[pathname] || messages[0];
                setTeaseText(msg);
                setIsTeasing(true);
                gsap.to(capsuleRef.current, { width: 290, duration: 0.35, ease: 'power2.out' });
                gsap.to(capsuleRef.current, { width: 80, duration: 0.35, ease: 'power2.in', delay: 1.2, onComplete: () => setIsTeasing(false) });
            }
        }, 2000);
        return () => clearTimeout(t);
    }, [pathname, isChatOpen, isHovered]);

    const handleButtonClick = () => {
        setIsChatOpen(true);
        setIsHovered(false); // Retract capsule immediately when chat opens
    };

    const handleCloseChat = () => {
        // play exit animation then close
        const container = document.querySelector('[data-chat-container]') as HTMLElement | null;
        if (container) {
            gsap.to(container, { scale: 0.95, opacity: 0, duration: 0.25, ease: 'power2.in', onComplete: () => setIsChatOpen(false) });
        } else {
            setIsChatOpen(false);
        }
    };

    useEffect(() => {
        if (isChatOpen) {
            const container = document.querySelector('[data-chat-container]') as HTMLElement | null;
            if (container) {
                gsap.set(container, { transformOrigin: '90% 90%', scale: 0.92, opacity: 0 });
                gsap.to(container, { scale: 1, opacity: 1, duration: 0.28, ease: 'power2.out' });
            }
        }
    }, [isChatOpen]);

    const handleMouseEnter = () => {
        if (isChatOpen) return;
        setIsHovered(true);
        setTeaseText('looking for support? im kelly, here to help!');
        setIsTeasing(true);
        gsap.killTweensOf([buttonRef.current, capsuleRef.current]);
        gsap.to(buttonRef.current, { scale: 1.1, duration: 0.25, ease: 'power1.out', overwrite: 'auto' });
        gsap.to(capsuleRef.current, { width: 290, duration: 0.25, ease: 'power1.out', overwrite: 'auto' });
    };

    const handleMouseLeave = () => {
        if (isChatOpen) return;
        setIsHovered(false);
        setIsTeasing(false);
        gsap.killTweensOf([buttonRef.current, capsuleRef.current]);
        gsap.to(buttonRef.current, { scale: 1, duration: 0.25, ease: 'power1.out', overwrite: 'auto' });
        gsap.to(capsuleRef.current, { width: 80, duration: 0.25, ease: 'power1.out', overwrite: 'auto' });
    };

    return (
        <>
            <div ref={wrapperRef} className="fixed bottom-6 right-6 z-10">
                {/* Floating button and Capsule Container */}
                <div className="relative w-20 h-20">
                    <button
                        onClick={handleButtonClick}
                        onMouseEnter={handleMouseEnter}
                        onMouseLeave={handleMouseLeave}
                        ref={buttonRef}
                        className={`
                bg-black hover:bg-gray-800 text-white rounded-full 
                flex items-center justify-center shadow-2xl 
                w-20 h-20 relative z-10
                ${isChatOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}
              `}
                    >
                        <Image
                            src="/kelly-ico.svg"
                            alt="Kelly Assistant"
                            width={20}
                            height={20}
                            className="w-full h-full object-contain"
                        />
                    </button>

                    {/* Capsule for messages */}
                    <div
                        ref={capsuleRef}
                        className={`
                            absolute top-0 right-0 h-20 w-20 bg-black/70 rounded-full
                            flex items-center justify-start pl-3 pr-[65px] overflow-hidden z-0
                            backdrop-blur-sm transition-[width] duration-300
                            ${isChatOpen ? 'opacity-0' : 'opacity-100'}
                        `}
                        style={{ borderRadius: '9999px / 9999px' }}
                    >
                        {!isChatOpen && isTeasing && teaseText && (
                            <span className="block w-full text-white text-sm antialiased pl-2 text-left leading-tight whitespace-normal break-words pr-2">
                                {teaseText}
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Chat Interface */}
            <ChatInterface isOpen={isChatOpen} onClose={handleCloseChat} />
        </>
    );
}
