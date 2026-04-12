"use client";

import { useEffect, useRef } from "react";
import Konva from "konva";

interface Props {
  code: string;
  isStreaming: boolean;
  onCapture?: (dataUrl: string) => void;
}

export function LocalKonvaPreview({ code, isStreaming, onCapture }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const capturedCodeRef = useRef<string>("");

  useEffect(() => {
    if (!containerRef.current || isStreaming) return;

    try {
        const container = containerRef.current;
        const width = 600; // Reduced base width
        const height = 400; // aspect ratio 3:2

        // Determine available space
        const displayWidth = container.clientWidth || width;
        const displayHeight = Math.min(container.clientHeight || height, 400); 
        
        // Calculate scale to fit within displayWidth
        const scale = displayWidth / width;

        const stage = new Konva.Stage({
          container: container,
          width: displayWidth,
          height: Math.round(height * scale),
        });

        const layer = new Konva.Layer();
        stage.add(layer);

        // Standard scaling for the layer contents
        layer.scale({ x: scale, y: scale });

        // Execute AI-generated code
        new Function("container", "stage", "Konva", code)(layer, stage, Konva);

        stageRef.current = stage;

        // Auto-capture screenshot for iteration
        if (onCapture && code !== capturedCodeRef.current) {
            capturedCodeRef.current = code;
            
            // Wait for a frame to ensure Konva has rendered the newly added nodes
            requestAnimationFrame(() => {
              try {
                 // Render original scale to data URL for high-quality screenshot
                 stage.scale({ x: 1, y: 1 });
                 stage.height(height);
                 stage.batchDraw();
                 const dataUrl = stage.toDataURL({ pixelRatio: 1 });
                 
                 // Re-apply scale for UI
                 stage.scale({ x: scale, y: scale });
                 stage.height(Math.round(height * scale));
                 stage.batchDraw();
                 
                 onCapture(dataUrl);
              } catch (e) {
                // Silent error in production-like UI
              }
            });
        }

    } catch (err) {
      // Silent error in production-like UI
    }

    return () => {
      stageRef.current?.destroy();
    };
  }, [code, isStreaming, onCapture]);

  return (
    <div className="w-full max-h-[400px] border-2 border-dashed border-muted rounded-lg bg-white overflow-hidden shadow-inner flex flex-col items-center justify-center">
       <div ref={containerRef} className="w-full flex items-center justify-center min-h-[150px] bg-[#fdfdfd]" />
       <div className="w-full bg-muted/30 p-1 text-[10px] text-muted-foreground text-center border-t uppercase tracking-widest font-mono">
          Konva.js Sandbox
       </div>
    </div>
  );
}
