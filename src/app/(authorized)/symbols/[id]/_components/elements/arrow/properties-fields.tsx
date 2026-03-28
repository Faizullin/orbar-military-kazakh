"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ArrowShapeFields } from "../../canvas.types";
import type { PropertiesFieldsProps } from "../_shared/element.types";
import { ShapeStyleFields } from "../_shared/shape-style-fields";

type AFields = { _type: "shape" } & ArrowShapeFields;

export function ArrowPropertiesFields({
  fields,
  onChange,
}: PropertiesFieldsProps<AFields>) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-xs">X1</Label>
          <Input
            type="number"
            className="h-8 text-sm"
            value={Math.round(fields.x1)}
            onChange={(e) => onChange({ x1: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs">Y1</Label>
          <Input
            type="number"
            className="h-8 text-sm"
            value={Math.round(fields.y1)}
            onChange={(e) => onChange({ y1: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs">X2</Label>
          <Input
            type="number"
            className="h-8 text-sm"
            value={Math.round(fields.x2)}
            onChange={(e) => onChange({ x2: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs">Y2</Label>
          <Input
            type="number"
            className="h-8 text-sm"
            value={Math.round(fields.y2)}
            onChange={(e) => onChange({ y2: parseFloat(e.target.value) || 0 })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Arrowhead</Label>
        <Select
          value={fields.arrowHead ?? "end"}
          onValueChange={(v) => onChange({ arrowHead: v as ArrowShapeFields["arrowHead"] })}
        >
          <SelectTrigger className="h-8 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="end">End only</SelectItem>
            <SelectItem value="start">Start only</SelectItem>
            <SelectItem value="both">Both ends</SelectItem>
            <SelectItem value="none">None</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Arrow Size (px)</Label>
        <Input
          type="number"
          className="h-8 text-sm"
          value={fields.arrowSize ?? 10}
          onChange={(e) => onChange({ arrowSize: parseFloat(e.target.value) || 10 })}
        />
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Line Cap</Label>
        <Select
          value={fields.lineCap ?? "butt"}
          onValueChange={(v) => onChange({ lineCap: v as ArrowShapeFields["lineCap"] })}
        >
          <SelectTrigger className="h-8 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="butt">Butt</SelectItem>
            <SelectItem value="round">Round</SelectItem>
            <SelectItem value="square">Square</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label className="text-xs">Dash (e.g. 5,5)</Label>
        <Input
          className="h-8 text-sm"
          placeholder="5,5"
          value={fields.dashArray?.join(",") ?? ""}
          onChange={(e) => {
            const raw = e.target.value.trim();
            onChange({
              dashArray: raw
                ? raw.split(",").map((n) => parseFloat(n)).filter((n) => !isNaN(n))
                : undefined,
            });
          }}
        />
      </div>

      <ShapeStyleFields fields={fields} onChange={onChange} />
    </div>
  );
}
