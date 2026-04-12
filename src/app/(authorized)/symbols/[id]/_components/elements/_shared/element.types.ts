import type { ComponentType } from "react";
import type { CanvasObject, CanvasFields } from "../../canvas.types";

export interface CanvasElementProps<F = CanvasFields> {
  element: CanvasObject;
  fields: F;
  isSelected: boolean;
  onSelect: (e: any) => void;
  onChange: (updates: Partial<CanvasObject>) => void;
}

export interface PropertiesFieldsProps<F = CanvasFields> {
  fields: F;
  onChange: (updates: Partial<F>) => void;
}

export interface ElementDefinition<F = CanvasFields> {
  label: string;
  icon: ComponentType<{ className?: string }>;
  canvasElement: ComponentType<CanvasElementProps<F>>;
  propertiesFields: ComponentType<PropertiesFieldsProps<F>>;
  createDefault: () => Omit<CanvasObject, "id">;
}
