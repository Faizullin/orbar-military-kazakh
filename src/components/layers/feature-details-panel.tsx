"use client";

import React, { useState } from "react";
import { useScenarioStore } from "@/store/use-scenario-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  X,
  Paintbrush,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import type { EntityId } from "@/types/base";

interface Props {
  featureId: EntityId;
  onClose: () => void;
}

/**
 * Feature details panel — shown when a drawn map feature is selected.
 * Tabs: Style (stroke/fill editing), Details (name/description).
 */
export function FeatureDetailsPanel({ featureId, onClose }: Props) {
  const { featureMap, layerMap, updateFeature, deleteFeature } = useScenarioStore();
  const feature = featureMap[featureId];

  // Style state — read from feature.style or defaults
  // All hooks must be called before any early return
  const [strokeColor, setStrokeColor] = useState(
    (feature?.style as any)?.stroke || "#3b82f6",
  );
  const [strokeWidth, setStrokeWidth] = useState(
    (feature?.style as any)?.["stroke-width"] || 2,
  );
  const [fillColor, setFillColor] = useState(
    (feature?.style as any)?.fill || "rgba(59,130,246,0.15)",
  );
  const [featureName, setFeatureName] = useState(feature?.meta?.name || "");
  const [description, setDescription] = useState(feature?.meta?.description || "");

  if (!feature) {
    return (
      <div className="p-4 text-sm text-muted-foreground">Feature not found.</div>
    );
  }

  const layer = layerMap[feature._pid];
  const geoType = feature.meta?.type || "Unknown";

  const saveStyle = () => {
    updateFeature(featureId, {
      style: {
        ...feature.style,
        stroke: strokeColor,
        "stroke-width": strokeWidth,
        fill: fillColor,
      },
    } as any);
  };

  const saveMeta = () => {
    updateFeature(featureId, {
      meta: { ...feature.meta, name: featureName, description },
    } as any);
  };

  const handleDelete = () => {
    deleteFeature(featureId);
    onClose();
  };

  const toggleVisibility = () => {
    updateFeature(featureId, { _hidden: !feature._hidden });
  };

  return (
    <div className="flex flex-col h-full bg-card">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b bg-muted/30">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <Paintbrush className="h-4 w-4 text-primary shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate">
              {feature.meta?.name || `${geoType} feature`}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {geoType} · {layer?.name || "Unknown layer"}
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={toggleVisibility}
          title={feature._hidden ? "Show" : "Hide"}
        >
          {feature._hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-destructive hover:text-destructive"
          onClick={handleDelete}
          title="Delete feature"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="style" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="w-full rounded-none border-b" variant="line">
          <TabsTrigger value="style" className="text-xs">
            Style
          </TabsTrigger>
          <TabsTrigger value="details" className="text-xs">
            Details
          </TabsTrigger>
        </TabsList>

        {/* Style tab */}
        <TabsContent value="style" className="flex-1 overflow-y-auto p-3 space-y-4">
          {/* Stroke */}
          {geoType !== "Point" && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Stroke
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[10px]">Color</Label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={strokeColor}
                      onChange={(e) => setStrokeColor(e.target.value)}
                      className="h-7 w-7 rounded border cursor-pointer"
                    />
                    <Input
                      className="h-7 text-[10px] font-mono flex-1"
                      value={strokeColor}
                      onChange={(e) => setStrokeColor(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px]">Width</Label>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    className="h-7 text-xs"
                    value={strokeWidth}
                    onChange={(e) => setStrokeWidth(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Fill */}
          {(geoType === "Polygon" || geoType === "Circle") && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Fill
              </h4>
              <div className="space-y-1">
                <Label className="text-[10px]">Color</Label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={fillColor.startsWith("rgba") ? "#3b82f6" : fillColor}
                    onChange={(e) => setFillColor(e.target.value + "40")}
                    className="h-7 w-7 rounded border cursor-pointer"
                  />
                  <Input
                    className="h-7 text-[10px] font-mono flex-1"
                    value={fillColor}
                    onChange={(e) => setFillColor(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <Separator />

          <Button size="sm" className="w-full h-7 text-xs" onClick={saveStyle}>
            Apply Style
          </Button>
        </TabsContent>

        {/* Details tab */}
        <TabsContent value="details" className="flex-1 overflow-y-auto p-3 space-y-3">
          <div className="space-y-1">
            <Label className="text-[10px]">Name</Label>
            <Input
              className="h-7 text-xs"
              value={featureName}
              onChange={(e) => setFeatureName(e.target.value)}
              onBlur={saveMeta}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px]">Description</Label>
            <textarea
              className="w-full text-xs border rounded p-2 bg-background resize-none"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={saveMeta}
            />
          </div>
          <Separator />
          <div className="text-[10px] text-muted-foreground space-y-1">
            <div>Type: <span className="font-medium">{geoType}</span></div>
            <div>Layer: <span className="font-medium">{layer?.name || "—"}</span></div>
            <div>ID: <span className="font-mono">{String(featureId).slice(0, 12)}</span></div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
