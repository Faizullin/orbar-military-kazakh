"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TextFields } from "../../canvas.types";
import type { PropertiesFieldsProps } from "../_shared/element.types";

type TFields = { _type: "text" } & TextFields;

export function TextPropertiesFields({
  fields,
  onChange,
}: PropertiesFieldsProps<TFields>) {
  return (
    <div className="space-y-4 border rounded-md p-3 bg-muted/10">
      <div className="space-y-2">
        <Label htmlFor="text-content" className="text-xs">Content</Label>
        <Input
          id="text-content"
          className="h-8 text-sm"
          value={fields.text || ""}
          onChange={(e) => onChange({ text: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="text-fontSize" className="text-xs">Font Size</Label>
        <Input
          id="text-fontSize"
          type="number"
          className="h-8 text-sm"
          value={fields.fontSize || 16}
          onChange={(e) => onChange({ fontSize: parseFloat(e.target.value) || 16 })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="text-fontFamily" className="text-xs">Font Family</Label>
        <Input
          id="text-fontFamily"
          className="h-8 text-sm"
          value={fields.fontFamily || "Arial"}
          onChange={(e) => onChange({ fontFamily: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Color</Label>
        <div className="flex gap-2">
          <Input
            type="color"
            className="w-10 h-8 p-1 cursor-pointer"
            value={fields.color || "#000000"}
            onChange={(e) => onChange({ color: e.target.value })}
          />
          <Input
            className="h-8 text-sm"
            value={fields.color || "#000000"}
            onChange={(e) => onChange({ color: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
