"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CircleShapeFields } from "../../canvas.types";
import type { PropertiesFieldsProps } from "../_shared/element.types";
import { ShapeStyleFields } from "../_shared/shape-style-fields";

type CircleFields = { _type: "shape" } & CircleShapeFields;

export function CirclePropertiesFields({
  fields,
  onChange,
}: PropertiesFieldsProps<CircleFields>) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label className="text-xs">Radius</Label>
        <Input
          type="number"
          className="h-8 text-sm"
          value={Math.round(fields.radius || 0)}
          onChange={(e) => onChange({ radius: parseFloat(e.target.value) || 0 } as any)}
        />
      </div>
      <ShapeStyleFields fields={fields} onChange={onChange} />
    </div>
  );
}
