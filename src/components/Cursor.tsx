
'use client';

import { useState, useEffect } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { Look } from '@/content/general-pages';

const Cursor = ({ look }: { look: Look }) => {
  const [isHovered, setIsHovered] = useState(false);
  
  const outerSize = 30; // Keep size consistent
  const innerSize = isHovered ? 0 : 8;

  const mouse = {
    x: useMotionValue(0),
    y: useMotionValue(0),
  };

  // Adjusted for a smoother, slower, and bouncier outer circle
  const smoothOptions = { damping: 20, stiffness: 200, mass: 0.5 };
  const smoothMouse = {
    x: useSpring(mouse.x, smoothOptions),
    y: useSpring(mouse.y, smoothOptions),
  };
  
  // Adjusted for a slightly quicker inner ball, creating more separation
  const innerSmoothOptions = { damping: 25, stiffness: 500, mass: 0.8 };
  const innerSmoothMouse = {
    x: useSpring(mouse.x, innerSmoothOptions),
    y: useSpring(mouse.y, innerSmoothOptions),
  };

  const manageMouseMove = (e: MouseEvent) => {
    const { clientX, clientY } = e;
    mouse.x.set(clientX);
    mouse.y.set(clientY);
  };

  const manageMouseOver = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.tagName === 'A' ||
      target.tagName === 'BUTTON' ||
      target.closest('a') ||
      target.closest('button')
    ) {
      setIsHovered(true);
    }
  };

  const manageMouseLeave = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
     if (
      target.tagName === 'A' ||
      target.tagName === 'BUTTON' ||
      target.closest('a') ||
      target.closest('button')
    ) {
      setIsHovered(false);
    }
  };

  useEffect(() => {
    window.addEventListener('mousemove', manageMouseMove);
    document.body.addEventListener('mouseover', manageMouseOver);
    document.body.addEventListener('mouseout', manageMouseLeave);
    
    return () => {
      window.removeEventListener('mousemove', manageMouseMove);
      document.body.removeEventListener('mouseover', manageMouseOver);
      document.body.removeEventListener('mouseout', manageMouseLeave);
    };
  }, []);

  return (
    <div className="hidden md:block">
      {/* Outer circle */}
      <motion.div
        style={{
          left: smoothMouse.x,
          top: smoothMouse.y,
          translateX: '-50%',
          translateY: '-50%',
        }}
        className="fixed z-[9999] pointer-events-none"
      >
        {/* On the dental pages it's a dentist's mirror: over a link or button it turns to glass and its handle slides out. Everywhere else it's a plain ring. */}
        <motion.div
          animate={{ width: outerSize, height: outerSize }}
          className={cn(
            "relative rounded-full border-2 border-primary transition-[background-color,box-shadow] duration-300",
            look === 'dental' && isHovered && "bg-white/10 shadow-[inset_0_2px_5px_rgba(255,255,255,0.55)]"
          )}
        >
          {look === 'dental' && <span className={cn("absolute left-1/2 top-1/2 h-[3px] w-6 origin-left rounded-full bg-primary transition-[transform,opacity] duration-300", isHovered ? "opacity-100" : "opacity-0")} style={{ transform: `rotate(45deg) translateX(${outerSize / 2 - 1}px) scaleX(${isHovered ? 1 : 0})` }} />}
        </motion.div>
      </motion.div>
      {/* Inner ball */}
      <motion.div
         style={{
          left: innerSmoothMouse.x,
          top: innerSmoothMouse.y,
          translateX: '-50%',
          translateY: '-50%',
        }}
        className="fixed z-[9999] pointer-events-none"
      >
        <motion.div
           animate={{ width: innerSize, height: innerSize }}
           className="rounded-full bg-black dark:bg-white"
        />
      </motion.div>
    </div>
  );
};

export default Cursor;
