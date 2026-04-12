"use client";

import { useMemo } from "react";
import Konva from "konva";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowDownToLine, ArrowUpToLine, Eye, EyeOff, Lock, Trash2, Unlock } from "lucide-react";
import { useNativeEditor } from "./native-editor-context";

function getNumeric(node: Konva.Node, key: string, fallback = 0): number {
  const fn = (node as any)[key];
  if (typeof fn === "function") {
    const value = Number(fn.call(node));
    return Number.isFinite(value) ? value : fallback;
  }
  const attr = Number(node.getAttr(key));
  return Number.isFinite(attr) ? attr : fallback;
}

function setNumeric(node: Konva.Node, key: string, value: number) {
  if (!Number.isFinite(value)) return;
  const fn = (node as any)[key];
  if (typeof fn === "function") {
    fn.call(node, value);
  } else {
    node.setAttr(key, value);
  }
}

function getString(node: Konva.Node, key: string, fallback = ""): string {
  const fn = (node as any)[key];
  if (typeof fn === "function") {
    const value = fn.call(node);
    return typeof value === "string" ? value : fallback;
  }
  const attr = node.getAttr(key);
  return typeof attr === "string" ? attr : fallback;
}

function setString(node: Konva.Node, key: string, value: string) {
  const fn = (node as any)[key];
  if (typeof fn === "function") {
    fn.call(node, value);
  } else {
    node.setAttr(key, value);
  }
}

function hasMethod(node: Konva.Node, key: string): boolean {
  return typeof (node as any)[key] === "function";
}

function asColorInputValue(value: string, fallback = "#000000"): string {
  const hex = value.trim();
  const shortHex = /^#([0-9a-fA-F]{3})$/;
  const longHex = /^#([0-9a-fA-F]{6})$/;

  if (longHex.test(hex)) return hex;

  if (shortHex.test(hex)) {
    const [, short] = shortHex.exec(hex) ?? [];
    if (!short) return fallback;
    return `#${short[0]}${short[0]}${short[1]}${short[1]}${short[2]}${short[2]}`;
  }

  return fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = asColorInputValue(hex, "#000000").slice(1);
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return { r, g, b };
}

function toColorWithAlpha(hex: string, alpha: number): string {
  const normalizedAlpha = clamp(alpha, 0, 1);
  const normalizedHex = asColorInputValue(hex, "#000000");

  if (normalizedAlpha >= 0.999) {
    return normalizedHex;
  }

  const { r, g, b } = hexToRgb(normalizedHex);
  return `rgba(${r}, ${g}, ${b}, ${normalizedAlpha.toFixed(3)})`;
}

function parseColorAndAlpha(value: string, fallback = "#000000"): { hex: string; alpha: number } {
  const v = value.trim();

  const hex6 = /^#([0-9a-fA-F]{6})$/;
  const hex3 = /^#([0-9a-fA-F]{3})$/;
  const hex8 = /^#([0-9a-fA-F]{8})$/;
  const hex4 = /^#([0-9a-fA-F]{4})$/;
  const rgba = /^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*([\d.]+)\s*\)$/i;
  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i;

  if (hex6.test(v) || hex3.test(v)) {
    return { hex: asColorInputValue(v, fallback), alpha: 1 };
  }

  if (hex8.test(v)) {
    const raw = v.slice(1);
    const hex = `#${raw.slice(0, 6)}`;
    const a = Number.parseInt(raw.slice(6, 8), 16) / 255;
    return { hex: asColorInputValue(hex, fallback), alpha: clamp(a, 0, 1) };
  }

  if (hex4.test(v)) {
    const raw = v.slice(1);
    const hex = `#${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`;
    const a = Number.parseInt(`${raw[3]}${raw[3]}`, 16) / 255;
    return { hex: asColorInputValue(hex, fallback), alpha: clamp(a, 0, 1) };
  }

  const rgbaMatch = rgba.exec(v);
  if (rgbaMatch) {
    const r = clamp(Number.parseInt(rgbaMatch[1] ?? "0", 10), 0, 255);
    const g = clamp(Number.parseInt(rgbaMatch[2] ?? "0", 10), 0, 255);
    const b = clamp(Number.parseInt(rgbaMatch[3] ?? "0", 10), 0, 255);
    const a = clamp(Number.parseFloat(rgbaMatch[4] ?? "1"), 0, 1);
    const hex = `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
    return { hex, alpha: a };
  }

  const rgbMatch = rgb.exec(v);
  if (rgbMatch) {
    const r = clamp(Number.parseInt(rgbMatch[1] ?? "0", 10), 0, 255);
    const g = clamp(Number.parseInt(rgbMatch[2] ?? "0", 10), 0, 255);
    const b = clamp(Number.parseInt(rgbMatch[3] ?? "0", 10), 0, 255);
    const hex = `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
    return { hex, alpha: 1 };
  }

  return { hex: asColorInputValue(v, fallback), alpha: 1 };
}

export function NativePropertiesPanel() {
  const { selectedNodes, setSelectedNodes } = useNativeEditor();

  const validSelection = useMemo(
    () => selectedNodes.filter((node) => !!node.getStage()),
    [selectedNodes],
  );

  const selectedNode = validSelection.length === 1 ? validSelection[0] : null;

  const redrawSelection = () => {
    validSelection.forEach((node) => node.getLayer()?.batchDraw());
  };

  const bringToFront = () => {
    validSelection.forEach((node) => node.moveToTop());
    redrawSelection();
  };

  const sendToBack = () => {
    [...validSelection].reverse().forEach((node) => node.moveToBottom());
    redrawSelection();
  };

  const deleteSelection = () => {
    const layer = validSelection[0]?.getLayer();
    validSelection.forEach((node) => node.destroy());
    setSelectedNodes([]);
    layer?.batchDraw();
  };

  if (validSelection.length === 0) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        <p className="text-sm">Select an element to edit its properties.</p>
      </div>
    );
  }

  if (!selectedNode) {
    return (
      <div className="flex flex-col h-full bg-card p-6 gap-6">
        <div className="space-y-1">
          <h3 className="font-semibold text-sm">Multiple Selection</h3>
          <p className="text-xs text-muted-foreground">{validSelection.length} elements selected</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" onClick={bringToFront}>
            <ArrowUpToLine className="w-4 h-4 mr-2" />
            Front
          </Button>
          <Button variant="outline" size="sm" onClick={sendToBack}>
            <ArrowDownToLine className="w-4 h-4 mr-2" />
            Back
          </Button>
        </div>

        <Button variant="destructive" size="sm" onClick={deleteSelection}>
          <Trash2 className="w-4 h-4 mr-2" />
          Delete All
        </Button>
      </div>
    );
  }

  const className = selectedNode.getClassName();
  const nodeId = selectedNode.id() || "native-node";
  const visible = selectedNode.visible();
  const locked = !!selectedNode.getAttr("__locked");
  const hasFill = hasMethod(selectedNode, "fill");
  const hasStroke = hasMethod(selectedNode, "stroke");
  const hasText = className === "Text" && hasMethod(selectedNode, "text");
  const hasRadius = className === "Circle" && hasMethod(selectedNode, "radius");
  const hasWidth = hasMethod(selectedNode, "width") && className !== "Circle";
  const hasHeight = hasMethod(selectedNode, "height") && className !== "Circle";
  const hasOpacity = hasMethod(selectedNode, "opacity");
  const fillRaw = getString(selectedNode, "fill", "#000000");
  const strokeRaw = getString(selectedNode, "stroke", "#000000");
  const fillParsed = parseColorAndAlpha(fillRaw, "#000000");
  const strokeParsed = parseColorAndAlpha(strokeRaw, "#000000");

  return (
    <div className="flex flex-col h-full bg-card">
      <div className="p-4 border-b flex items-center justify-between bg-muted/20 sticky top-0 z-10">
        <div className="flex flex-col">
          <h3 className="font-semibold text-sm capitalize">{className}</h3>
          <span className="text-[10px] text-muted-foreground font-mono">{nodeId}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => {
              const nextLocked = !locked;
              selectedNode.setAttr("__locked", nextLocked);
              selectedNode.draggable(!nextLocked);
              selectedNode.getLayer()?.batchDraw();
            }}
            title={locked ? "Unlock" : "Lock"}
          >
            {locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => {
              selectedNode.visible(!visible);
              selectedNode.getLayer()?.batchDraw();
            }}
            title={visible ? "Hide" : "Show"}
          >
            {visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={deleteSelection}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Tabs defaultValue="transform" className="flex-1 overflow-y-auto">
        <div className="px-4 py-2 border-b bg-muted/5">
          <TabsList className="w-full h-8">
            <TabsTrigger value="transform" className="flex-1 text-xs">Layout</TabsTrigger>
            <TabsTrigger value="style" className="flex-1 text-xs">Style</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="transform" className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">X</Label>
              <Input
                className="h-8 text-sm"
                type="number"
                value={Math.round(getNumeric(selectedNode, "x", 0))}
                onChange={(e) => {
                  setNumeric(selectedNode, "x", Number(e.target.value) || 0);
                  selectedNode.getLayer()?.batchDraw();
                }}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Y</Label>
              <Input
                className="h-8 text-sm"
                type="number"
                value={Math.round(getNumeric(selectedNode, "y", 0))}
                onChange={(e) => {
                  setNumeric(selectedNode, "y", Number(e.target.value) || 0);
                  selectedNode.getLayer()?.batchDraw();
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs">Rotation (°)</Label>
              <Input
                className="h-8 text-sm"
                type="number"
                value={Math.round(getNumeric(selectedNode, "rotation", 0))}
                onChange={(e) => {
                  setNumeric(selectedNode, "rotation", Number(e.target.value) || 0);
                  selectedNode.getLayer()?.batchDraw();
                }}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs">Scale X</Label>
              <Input
                className="h-8 text-sm"
                type="number"
                step="0.1"
                value={getNumeric(selectedNode, "scaleX", 1)}
                onChange={(e) => {
                  setNumeric(selectedNode, "scaleX", Number(e.target.value) || 1);
                  selectedNode.getLayer()?.batchDraw();
                }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Scale Y</Label>
            <Input
              className="h-8 text-sm"
              type="number"
              step="0.1"
              value={getNumeric(selectedNode, "scaleY", 1)}
              onChange={(e) => {
                setNumeric(selectedNode, "scaleY", Number(e.target.value) || 1);
                selectedNode.getLayer()?.batchDraw();
              }}
            />
          </div>

          {hasWidth && (
            <div className="space-y-2">
              <Label className="text-xs">Width</Label>
              <Input
                className="h-8 text-sm"
                type="number"
                value={Math.round(getNumeric(selectedNode, "width", 0))}
                onChange={(e) => {
                  setNumeric(selectedNode, "width", Number(e.target.value) || 0);
                  selectedNode.getLayer()?.batchDraw();
                }}
              />
            </div>
          )}

          {hasHeight && (
            <div className="space-y-2">
              <Label className="text-xs">Height</Label>
              <Input
                className="h-8 text-sm"
                type="number"
                value={Math.round(getNumeric(selectedNode, "height", 0))}
                onChange={(e) => {
                  setNumeric(selectedNode, "height", Number(e.target.value) || 0);
                  selectedNode.getLayer()?.batchDraw();
                }}
              />
            </div>
          )}

          {hasRadius && (
            <div className="space-y-2">
              <Label className="text-xs">Radius</Label>
              <Input
                className="h-8 text-sm"
                type="number"
                value={Math.round(getNumeric(selectedNode, "radius", 0))}
                onChange={(e) => {
                  setNumeric(selectedNode, "radius", Number(e.target.value) || 0);
                  selectedNode.getLayer()?.batchDraw();
                }}
              />
            </div>
          )}

          <div className="space-y-2 pt-2 border-t">
            <Label className="text-xs font-medium">Layering</Label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={bringToFront}>
                <ArrowUpToLine className="w-3.5 h-3.5 mr-1" />
                To Front
              </Button>
              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={sendToBack}>
                <ArrowDownToLine className="w-3.5 h-3.5 mr-1" />
                To Back
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="style" className="p-4 space-y-4">
          {!hasFill && !hasStroke && !hasText && !hasOpacity ? (
            <p className="text-xs text-muted-foreground">No style options for this element.</p>
          ) : (
            <>
              {hasFill && (
                <div className="space-y-2">
                  <Label className="text-xs">Fill</Label>
                  <div className="flex gap-2">
                    <Input
                      className="h-8 w-10 p-1"
                      type="color"
                      value={fillParsed.hex}
                      onChange={(e) => {
                        setString(selectedNode, "fill", toColorWithAlpha(e.target.value, fillParsed.alpha));
                        selectedNode.getLayer()?.batchDraw();
                      }}
                    />
                    <Input
                      className="h-8 text-sm"
                      value={fillRaw}
                      onChange={(e) => {
                        setString(selectedNode, "fill", e.target.value);
                        selectedNode.getLayer()?.batchDraw();
                      }}
                    />
                    <Input
                      className="h-8 w-20 text-sm"
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.round(fillParsed.alpha * 100)}
                      onChange={(e) => {
                        const value = clamp(Number(e.target.value) || 0, 0, 100);
                        setString(selectedNode, "fill", toColorWithAlpha(fillParsed.hex, value / 100));
                        selectedNode.getLayer()?.batchDraw();
                      }}
                    />
                  </div>
                </div>
              )}

              {hasStroke && (
                <>
                  <div className="space-y-2">
                    <Label className="text-xs">Stroke</Label>
                    <div className="flex gap-2">
                      <Input
                        className="h-8 w-10 p-1"
                        type="color"
                        value={strokeParsed.hex}
                        onChange={(e) => {
                          setString(selectedNode, "stroke", toColorWithAlpha(e.target.value, strokeParsed.alpha));
                          selectedNode.getLayer()?.batchDraw();
                        }}
                      />
                      <Input
                        className="h-8 text-sm"
                        value={strokeRaw}
                        onChange={(e) => {
                          setString(selectedNode, "stroke", e.target.value);
                          selectedNode.getLayer()?.batchDraw();
                        }}
                      />
                      <Input
                        className="h-8 w-20 text-sm"
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        value={Math.round(strokeParsed.alpha * 100)}
                        onChange={(e) => {
                          const value = clamp(Number(e.target.value) || 0, 0, 100);
                          setString(selectedNode, "stroke", toColorWithAlpha(strokeParsed.hex, value / 100));
                          selectedNode.getLayer()?.batchDraw();
                        }}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Stroke Width</Label>
                    <Input
                      className="h-8 text-sm"
                      type="number"
                      value={getNumeric(selectedNode, "strokeWidth", 1)}
                      onChange={(e) => {
                        setNumeric(selectedNode, "strokeWidth", Number(e.target.value) || 0);
                        selectedNode.getLayer()?.batchDraw();
                      }}
                    />
                  </div>
                </>
              )}

              {hasOpacity && (
                <div className="space-y-2">
                  <Label className="text-xs">Opacity</Label>
                  <Input
                    className="h-8 text-sm"
                    type="number"
                    step="0.05"
                    min={0}
                    max={1}
                    value={getNumeric(selectedNode, "opacity", 1)}
                    onChange={(e) => {
                      const value = Number(e.target.value);
                      const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 1));
                      setNumeric(selectedNode, "opacity", clamped);
                      selectedNode.getLayer()?.batchDraw();
                    }}
                  />
                </div>
              )}

              {hasText && (
                <>
                  <div className="space-y-2">
                    <Label className="text-xs">Text</Label>
                    <Input
                      className="h-8 text-sm"
                      value={getString(selectedNode, "text", "")}
                      onChange={(e) => {
                        setString(selectedNode, "text", e.target.value);
                        selectedNode.getLayer()?.batchDraw();
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs">Font Size</Label>
                    <Input
                      className="h-8 text-sm"
                      type="number"
                      value={Math.round(getNumeric(selectedNode, "fontSize", 16))}
                      onChange={(e) => {
                        setNumeric(selectedNode, "fontSize", Number(e.target.value) || 16);
                        selectedNode.getLayer()?.batchDraw();
                      }}
                    />
                  </div>
                </>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
