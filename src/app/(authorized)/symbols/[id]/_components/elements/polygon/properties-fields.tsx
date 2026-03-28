"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2 } from "lucide-react";
import type { PolygonShapeFields } from "../../canvas.types";
import type { PropertiesFieldsProps } from "../_shared/element.types";
import { ShapeStyleFields } from "../_shared/shape-style-fields";

type PolyFields = { _type: "shape" } & PolygonShapeFields;

export function PolygonPropertiesFields({
  fields,
  onChange,
}: PropertiesFieldsProps<PolyFields>) {
  const updatePoint = (index: number, axis: "x" | "y", value: number) => {
    const next = fields.points.map((p, i) =>
      i === index ? { ...p, [axis]: value } : p
    );
    onChange({ points: next });
  };

  const addPoint = () => {
    const last = fields.points[fields.points.length - 1] ?? { x: 0, y: 0 };
    onChange({ points: [...fields.points, { x: last.x + 20, y: last.y + 20 }] });
  };

  const removePoint = (index: number) => {
    if (fields.points.length <= 2) return;
    onChange({ points: fields.points.filter((_, i) => i !== index) });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-xs">Closed</Label>
        <Switch
          checked={fields.closed ?? true}
          onCheckedChange={(v) => onChange({ closed: v })}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs">Points ({fields.points.length})</Label>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={addPoint}>
            <Plus className="w-3 h-3" />
          </Button>
        </div>
        <div className="space-y-1 max-h-48 overflow-y-auto">
          {fields.points.map((pt, i) => (
            <div key={i} className="flex items-center gap-1">
              <span className="text-[10px] text-muted-foreground w-4 shrink-0">{i + 1}</span>
              <Input
                type="number"
                className="h-7 text-xs"
                value={Math.round(pt.x)}
                onChange={(e) => updatePoint(i, "x", parseFloat(e.target.value) || 0)}
              />
              <Input
                type="number"
                className="h-7 text-xs"
                value={Math.round(pt.y)}
                onChange={(e) => updatePoint(i, "y", parseFloat(e.target.value) || 0)}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 text-destructive"
                onClick={() => removePoint(i)}
                disabled={fields.points.length <= 2}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <ShapeStyleFields fields={fields} onChange={onChange} />
    </div>
  );
}
