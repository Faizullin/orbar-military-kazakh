"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { RectShapeFields } from "../../canvas.types";
import type { PropertiesFieldsProps } from "../_shared/element.types";
import { ShapeStyleFields } from "../_shared/shape-style-fields";

type RectFields = { _type: "shape" } & RectShapeFields;

export function RectPropertiesFields({
  fields,
  onChange,
}: PropertiesFieldsProps<RectFields>) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label className="text-xs">Corner Radius</Label>
        <Input
          type="number"
          className="h-8 text-sm"
          value={fields.cornerRadius ?? 0}
          onChange={(e) => onChange({ cornerRadius: parseFloat(e.target.value) || 0 })}
        />
      </div>
      <ShapeStyleFields fields={fields} onChange={onChange} />
    </div>
  );
}
