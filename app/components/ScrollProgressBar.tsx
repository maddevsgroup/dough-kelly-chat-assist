'use client';

import React, { useEffect, useRef, useState } from 'react';

// Vertical left-edge scroll progress bar that appears on scroll and fades out
export default function ScrollProgressBar({ position = 'viewport', bottomOffset = 88 }: { position?: 'viewport' | 'container', bottomOffset?: number }) {
    const [scrollProgress, setScrollProgress] = useState(0);
    const [animationState, setAnimationState] = useState<'hidden' | 'visible' | 'resting'>('hidden');
    const restingTimeoutRef = useRef<number | null>(null);
    const hiddenTimeoutRef = useRef<number | null>(null);

    useEffect(() => {
        const handleScroll = () => {
            setAnimationState('visible');

            if (restingTimeoutRef.current) window.clearTimeout(restingTimeoutRef.current);
            if (hiddenTimeoutRef.current) window.clearTimeout(hiddenTimeoutRef.current);

            restingTimeoutRef.current = window.setTimeout(() => setAnimationState('resting'), 1500);
            hiddenTimeoutRef.current = window.setTimeout(() => setAnimationState('hidden'), 3000);

            const totalHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            const progress = totalHeight > 0 ? (window.scrollY / totalHeight) * 100 : 0;
            setScrollProgress(progress);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', handleScroll);
            if (restingTimeoutRef.current) window.clearTimeout(restingTimeoutRef.current);
            if (hiddenTimeoutRef.current) window.clearTimeout(hiddenTimeoutRef.current);
        };
    }, []);

    const getAnimationClasses = () => {
        switch (animationState) {
            case 'visible':
                return 'translate-x-[6px] opacity-100';
            case 'resting':
                return 'translate-x-0 opacity-100';
            case 'hidden':
            default:
                return '-translate-x-full opacity-0';
        }
    };

    const positionClasses = position === 'viewport' ? 'fixed left-0 z-50 pointer-events-none' : 'absolute left-0 top-0 z-30 pointer-events-none';

    if (position === 'container') {
        return (
            <div className={`${positionClasses}`} style={{ bottom: bottomOffset }}>
                <div
                    data-scroll-progress
                    className={`relative mx-0 my-auto top-1/2 -translate-y-1/2 h-1/3 w-1.5 bg-white/30 backdrop-blur-sm rounded-none transition-all duration-700 ease-in-out transform ${getAnimationClasses()}`}
                >
                    <div className="w-full bg-black/60 rounded-none" style={{ height: `${scrollProgress}%` }} />
                </div>
            </div>
        );
    }

    return (
        <div
            data-scroll-progress
            className={`${positionClasses} top-1/2 h-1/3 w-1.5 bg-white/30 backdrop-blur-sm rounded-none transition-all duration-700 ease-in-out transform -translate-y-1/2 ${getAnimationClasses()}`}
        >
            <div className="w-full bg-black/60 rounded-none" style={{ height: `${scrollProgress}%` }} />
        </div>
    );
}


