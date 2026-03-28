import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Trash2, Lock, Unlock, Eye, EyeOff, ArrowUpToLine, ArrowDownToLine } from "lucide-react";
import type { CanvasObjectTransform } from "./canvas.types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEditor } from "./editor-context";
import { useMemo } from "react";
import { elementRegistry, getElementKey } from "./element-registry";

export function PropertiesPanel() {
  const { content, selectedIds, updateObject, deleteObject, bringToFront, sendToBack } = useEditor();

  const element = useMemo(
    () => content.objects.find((obj) => obj.id === selectedIds[0]),
    [content.objects, selectedIds]
  );

  if (selectedIds.length === 0 || !element) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        <p className="text-sm">Select an element to edit its properties.</p>
      </div>
    );
  }

  if (selectedIds.length > 1) {
    return (
      <div className="flex flex-col h-full bg-card p-6 gap-6">
        <div className="space-y-1">
            <h3 className="font-semibold text-sm">Multiple Selection</h3>
            <p className="text-xs text-muted-foreground">{selectedIds.length} elements selected</p>
        </div>
        
        <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => selectedIds.forEach(id => bringToFront(id))}>
                <ArrowUpToLine className="w-4 h-4 mr-2" />
                Front
            </Button>
            <Button variant="outline" size="sm" onClick={() => selectedIds.forEach(id => sendToBack(id))}>
                <ArrowDownToLine className="w-4 h-4 mr-2" />
                Back
            </Button>
        </div>
        
        <Button variant="destructive" size="sm" onClick={() => selectedIds.forEach(id => deleteObject(id))}>
            <Trash2 className="w-4 h-4 mr-2" />
            Delete All
        </Button>
      </div>
    );
  }

  const { transform, fields, properties } = element;
  const def = elementRegistry[getElementKey(fields)];
  const FieldsComponent = def?.propertiesFields;

  const updateTransform = (updates: Partial<CanvasObjectTransform>) => {
    updateObject(element.id, { transform: { ...transform, ...updates } });
  };

  const updateFields = (updates: object) => {
    updateObject(element.id, { fields: { ...fields, ...updates } as any });
  };

  return (
    <div className="flex flex-col h-full bg-card">
      <div className="p-4 border-b flex items-center justify-between bg-muted/20 sticky top-0 z-10">
        <div className="flex flex-col">
          <h3 className="font-semibold capitalize text-sm">
            {def?.label ?? fields._type}
          </h3>
          <span className="text-[10px] text-muted-foreground font-mono">{element.id}</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() =>
              updateObject(element.id, {
                properties: { ...properties, locked: !properties?.locked },
              })
            }
            title={properties?.locked ? "Unlock" : "Lock"}
          >
            {properties?.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() =>
              updateObject(element.id, {
                properties: { ...properties, visible: properties?.visible === false },
              })
            }
            title={properties?.visible === false ? "Show" : "Hide"}
          >
            {properties?.visible === false ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive"
            onClick={() => deleteObject(element.id)}
          >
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
              <Label htmlFor="x" className="text-xs">X</Label>
              <Input
                id="x"
                type="number"
                className="h-8 text-sm"
                value={Math.round(transform.x)}
                onChange={(e) => updateTransform({ x: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="y" className="text-xs">Y</Label>
              <Input
                id="y"
                type="number"
                className="h-8 text-sm"
                value={Math.round(transform.y)}
                onChange={(e) => updateTransform({ y: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          {transform.width !== undefined && transform.width !== null && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="width" className="text-xs">Width</Label>
                <Input
                  id="width"
                  type="number"
                  className="h-8 text-sm"
                  value={Math.round(transform.width || 0)}
                  onChange={(e) => updateTransform({ width: parseFloat(e.target.value) || 0 })}
                />
              </div>
              {transform.height !== undefined && transform.height !== null && (
                <div className="space-y-2">
                  <Label htmlFor="height" className="text-xs">Height</Label>
                  <Input
                    id="height"
                    type="number"
                    className="h-8 text-sm"
                    value={Math.round(transform.height || 0)}
                    onChange={(e) => updateTransform({ height: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="rotation" className="text-xs">Rotation (°)</Label>
            <Input
              id="rotation"
              type="number"
              className="h-8 text-sm"
              value={Math.round(transform.rotation || 0)}
              onChange={(e) => updateTransform({ rotation: parseFloat(e.target.value) || 0 })}
            />
          </div>

          <div className="space-y-2 pt-2 border-t">
            <Label className="text-xs font-medium">Layering</Label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => bringToFront(element.id)}>
                <ArrowUpToLine className="w-3.5 h-3.5 mr-1" />
                To Front
              </Button>
              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => sendToBack(element.id)}>
                <ArrowDownToLine className="w-3.5 h-3.5 mr-1" />
                To Back
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="style" className="p-4 space-y-4">
          {FieldsComponent ? (
            <FieldsComponent
              fields={fields as any}
              onChange={(updates) => updateFields(updates)}
            />
          ) : (
            <p className="text-xs text-muted-foreground">No style options for this element.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
