"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ShapeBase } from "../../canvas.types";

interface ShapeStyleFieldsProps {
  fields: ShapeBase;
  onChange: (updates: Partial<ShapeBase>) => void;
}

export function ShapeStyleFields({ fields, onChange }: ShapeStyleFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label className="text-xs">Fill Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            className="w-10 h-8 p-1 cursor-pointer"
            value={fields.fill || "#3b82f6"}
            onChange={(e) => onChange({ fill: e.target.value })}
          />
          <Input
            className="h-8 text-sm"
            value={fields.fill || "#3b82f6"}
            onChange={(e) => onChange({ fill: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Stroke Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            className="w-10 h-8 p-1 cursor-pointer"
            value={fields.stroke || "#000000"}
            onChange={(e) => onChange({ stroke: e.target.value })}
          />
          <Input
            className="h-8 text-sm"
            value={fields.stroke || "#000000"}
            onChange={(e) => onChange({ stroke: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Stroke Width</Label>
        <Input
          type="number"
          className="h-8 text-sm"
          value={fields.strokeWidth ?? 1}
          onChange={(e) => onChange({ strokeWidth: parseFloat(e.target.value) || 0 })}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Opacity ({Math.round((fields.opacity ?? 1) * 100)}%)</Label>
        <Input
          type="range"
          min="0"
          max="1"
          step="0.01"
          className="h-4"
          value={fields.opacity ?? 1}
          onChange={(e) => onChange({ opacity: parseFloat(e.target.value) })}
        />
      </div>
    </div>
  );
}
