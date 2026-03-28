"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ArcShapeFields } from "../../canvas.types";
import type { PropertiesFieldsProps } from "../_shared/element.types";
import { ShapeStyleFields } from "../_shared/shape-style-fields";

type ArcFields = { _type: "shape" } & ArcShapeFields;

export function ArcPropertiesFields({
  fields,
  onChange,
}: PropertiesFieldsProps<ArcFields>) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label className="text-xs">Radius</Label>
        <Input
          type="number"
          className="h-8 text-sm"
          value={Math.round(fields.radius)}
          onChange={(e) => onChange({ radius: parseFloat(e.target.value) || 1 })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-xs">Start Angle (°)</Label>
          <Input
            type="number"
            className="h-8 text-sm"
            value={Math.round(fields.startAngle)}
            onChange={(e) => onChange({ startAngle: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs">End Angle (°)</Label>
          <Input
            type="number"
            className="h-8 text-sm"
            value={Math.round(fields.endAngle)}
            onChange={(e) => onChange({ endAngle: parseFloat(e.target.value) || 90 })}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Label className="text-xs">Closed (pie slice)</Label>
        <Switch
          checked={fields.closed ?? false}
          onCheckedChange={(v) => onChange({ closed: v })}
        />
      </div>

      <ShapeStyleFields fields={fields} onChange={onChange} />
    </div>
  );
}
