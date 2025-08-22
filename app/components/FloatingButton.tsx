'use client';

import { useState, useEffect } from 'react';
import ChatInterface from './ChatInterface';
import Image from 'next/image';

export default function FloatingButton() {
  const [showPopup, setShowPopup] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    // Show popup on initial load
    const timer = setTimeout(() => {
      setShowPopup(true);
      // Hide popup after 3 seconds
      setTimeout(() => setShowPopup(false), 3000);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  const handleButtonClick = () => {
    setIsChatOpen(true);
    setShowPopup(false);
  };

  const handleCloseChat = () => {
    setIsChatOpen(false);
  };

  return (
    <>
      <div className="fixed bottom-6 right-6 z-40">
        {/* Popup message */}
        {showPopup && !isChatOpen && (
          <div className="absolute bottom-20 right-0 bg-black text-white px-4 py-2 rounded-lg shadow-lg animate-bounce mb-2 whitespace-nowrap">
            <div className="text-sm font-medium">Hi! I'm Kelly</div>
            {/* Arrow pointing down to button */}
            <div className="absolute top-full right-6 w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-black"></div>
          </div>
        )}
        
        {/* Floating button */}
        <button 
          onClick={handleButtonClick}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`
            bg-black hover:bg-gray-800 text-white rounded-full 
            flex items-center justify-center shadow-2xl 
            transition-all duration-300 ease-out
            ${isHovered ? 'w-24 h-24 scale-110' : 'w-20 h-20'}
            ${isChatOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}
          `}
        >
          <Image
            src="/kelly-ico.svg"
            alt="Kelly Assistant"
            width={isHovered ? 24 : 20}
            height={isHovered ? 24 : 20}
            className="transition-all duration-300 w-full h-full object-contain"
          />
        </button>
      </div>

      {/* Chat Interface */}
      <ChatInterface isOpen={isChatOpen} onClose={handleCloseChat} />
    </>
  );
}
