"use client";

import { Badge } from "@/components/ui/badge";

interface SymbolDetailViewProps {
  symbol: {
    name: string;
    description: string;
    renderType: string;
  };
}

export function SymbolDetailView({ symbol }: SymbolDetailViewProps) {
  return (
    <div className="p-8 flex items-center justify-center h-full">
      <div className="text-center max-w-lg">
        <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          {symbol.name}
        </h1>
        <div className="flex justify-center mb-6">
          <Badge variant="secondary" className="px-3 py-1">
            {symbol.renderType}
          </Badge>
        </div>
        <p className="text-muted-foreground text-lg mb-8 leading-relaxed">
          {symbol.description || "No description provided."}
        </p>
        <div className="bg-muted/50 p-6 rounded-xl border border-dashed border-muted-foreground/20">
          <p className="text-sm text-muted-foreground">
            This symbol is configured for {symbol.renderType} rendering. 
            Interactive editing is only available for EDITOR type symbols.
          </p>
        </div>
      </div>
    </div>
  );
}
