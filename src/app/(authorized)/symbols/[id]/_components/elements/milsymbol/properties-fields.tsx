"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MilSymbolFields } from "../../canvas.types";
import type { PropertiesFieldsProps } from "../_shared/element.types";

type MilFields = { _type: "milsymbol" } & MilSymbolFields;

export function MilSymbolPropertiesFields({
  fields,
  onChange,
}: PropertiesFieldsProps<MilFields>) {
  return (
    <div className="space-y-4 border rounded-md p-3 bg-muted/10">
      <div className="space-y-2">
        <Label htmlFor="mil-sidc" className="text-xs">SIDC Code</Label>
        <Input
          id="mil-sidc"
          className="h-8 text-sm"
          value={fields.sidc || ""}
          onChange={(e) => onChange({ sidc: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="mil-size" className="text-xs">Size</Label>
        <Input
          id="mil-size"
          type="number"
          className="h-8 text-sm"
          value={fields.size || 40}
          onChange={(e) => onChange({ size: parseFloat(e.target.value) || 40 })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="mil-opacity" className="text-xs">
          Opacity ({Math.round((fields.opacity ?? 1) * 100)}%)
        </Label>
        <Input
          id="mil-opacity"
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
