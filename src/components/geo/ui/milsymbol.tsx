"use client";
import React, { useEffect, useRef } from 'react';
import { symbolGenerator } from '@/symbology/milsymbwrapper';

interface MilSymbolProps {
  sidc: string;
  size?: number;
  options?: any;
}

export default function MilSymbol({ sidc, size = 30, options = {} }: MilSymbolProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const sym = symbolGenerator(sidc, { size, simpleStatusModifier: true, ...options });
    const el = sym.asCanvas();
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(el);
  }, [sidc, size, options]);

  return <div ref={containerRef} className="inline-block" />;
}
