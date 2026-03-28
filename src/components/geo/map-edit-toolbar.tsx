// "use client";

// import React, { useState, useEffect } from "react";
// import Map from "ol/Map";
// import VectorLayer from "ol/layer/Vector";
// import VectorSource from "ol/source/Vector";
// import {
//   MousePointer2,
//   MapPin,
//   Waypoints,
//   Triangle,
//   Circle as CircleIcon,
//   PencilLine,
//   Trash2,
//   Lock,
//   LockOpen,
// } from "lucide-react";
// import { VerticalToolbar } from "./ui/base-toolbar";
// import { ToolbarButton } from "./ui/toolbar-button";
// import { useMapEditInteraction, DrawType } from "@/hooks/use-map-edit-interaction";

// export type DrawToolType = DrawType | null;

// interface MapEditToolbarProps {
//   map: Map | null;
//   layer: VectorLayer<VectorSource> | null;
//   onToolChange?: (tool: DrawToolType) => void;
//   onModify?: () => void;
//   onDelete?: () => void;
// }

// export function MapEditToolbar({
//   map,
//   layer,
//   onToolChange,
//   onModify,
//   onDelete,
// }: MapEditToolbarProps) {
//   const [isLocked, setIsLocked] = useState(false);

//   const {
//     activeTool,
//     isModifying,
//     startDrawing,
//     stopDrawing,
//     startModify,
//     stopModify,
//     deleteSelection,
//   } = useMapEditInteraction({
//     map,
//     layer,
//     addMultiple: isLocked,
//   });

//   // optional: notify parent of changes if needed
//   useEffect(() => {
//     onToolChange?.(activeTool);
//   }, [activeTool, onToolChange]);

//   useEffect(() => {
//     if (isModifying) {
//       onModify?.();
//     }
//   }, [isModifying, onModify]);

//   const handleToolClick = (tool: DrawType) => {
//     if (activeTool === tool) {
//       stopDrawing();
//     } else {
//       startDrawing(tool);
//     }
//   };

//   const handleModifyClick = () => {
//     if (isModifying) {
//       stopModify();
//     } else {
//       startModify();
//     }
//   };

//   const handleDeleteClick = () => {
//     deleteSelection();
//     onDelete?.();
//   };

//   return (
//     <div className="flex flex-col gap-2">
//       <VerticalToolbar>
//         <ToolbarButton
//           active={isLocked}
//           onClick={() => setIsLocked(!isLocked)}
//           tooltip="Keep tool active"
//           icon={isLocked ? Lock : LockOpen}
//         />
//         <ToolbarButton
//           active={activeTool === null && !isModifying}
//           onClick={() => {
//             stopDrawing();
//             stopModify();
//           }}
//           tooltip="Select"
//           icon={MousePointer2}
//         />
//         <ToolbarButton
//           active={activeTool === "Point"}
//           onClick={() => handleToolClick("Point")}
//           tooltip="Draw Point"
//           icon={MapPin}
//         />
//         <ToolbarButton
//           active={activeTool === "LineString"}
//           onClick={() => handleToolClick("LineString")}
//           tooltip="Draw Line"
//           icon={Waypoints}
//         />
//         <ToolbarButton
//           active={activeTool === "Polygon"}
//           onClick={() => handleToolClick("Polygon")}
//           tooltip="Draw Polygon"
//           icon={Triangle}
//         />
//         <ToolbarButton
//           active={activeTool === "Circle"}
//           onClick={() => handleToolClick("Circle")}
//           tooltip="Draw Circle"
//           icon={CircleIcon}
//         />
//       </VerticalToolbar>

//       <VerticalToolbar>
//         <ToolbarButton
//           active={isModifying}
//           onClick={handleModifyClick}
//           tooltip="Modify Features"
//           icon={PencilLine}
//         />
//         <ToolbarButton
//           onClick={handleDeleteClick}
//           tooltip="Delete Selected"
//           className="text-destructive hover:bg-destructive/10 hover:text-destructive"
//           icon={Trash2}
//         />
//       </VerticalToolbar>
//     </div>
//   );
// }

"use client";

import { useState, useEffect } from "react";
import OLMap from "ol/Map";
import VectorLayer from "ol/layer/Vector";
import Select from "ol/interaction/Select";
import { Icon } from "@iconify/react";

// You'll need to rewrite these for React
import { useEditingInteraction } from "@/hooks/use-editing-interaction";
import { useUiStore } from "@/store/use-ui-store";
import { VerticalToolbar } from "./ui/base-toolbar";
import ToolbarButton from "./ui/toolbar-button";

interface Props {
  olMap: OLMap;
  layer: VectorLayer<any>;
  select?: Select;
  deleteEnabled?: boolean;
  className?: string; // Standard React practice to allow parent container styling
  
  // Emits converted to callback props
  onAdd?: (feature: any, layer: any) => void;
  onModify?: (features: any[]) => void;
  onDelete?: () => void;
}

export default function MapEditToolbar({
  olMap,
  layer,
  select,
  deleteEnabled = false,
  className = "",
  onAdd,
  onModify,
  onDelete,
}: Props) {
  // Replace VueUse useToggle with standard React state
  const [addMultiple, setAddMultiple] = useState(false);
  const toggleAddMultiple = () => setAddMultiple((prev) => !prev);

  // Custom hook (requires conversion from the Vue composable)
  const {
    startDrawing,
    currentDrawType,
    startModify,
    isModifying,
    cancel,
    isDrawing,
  } = useEditingInteraction(olMap, layer, {
    onAdd,
    onModify,
    addMultiple,
    select,
  });

  // Accessing your Zustand UI store
  const setEditToolbarActive = useUiStore((state) => state.setEditToolbarActive);

  // Sync with UI store (Equivalent to Vue's watch)
  useEffect(() => {
    if (setEditToolbarActive) {
      setEditToolbarActive(isDrawing || isModifying);
    }
  }, [isDrawing, isModifying, setEditToolbarActive]);

  // Handle Escape key to cancel (Equivalent to onKeyStroke)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        cancel();
      }
    };
    
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [cancel]);

  return (
    <div className={`flex flex-col ${className}`}>
      <VerticalToolbar className="shadow-sm">
        <ToolbarButton
          top
          onClick={toggleAddMultiple}
          title="Keep selected tool active after drawing"
        >
          {addMultiple ? (
            <Icon icon="mdi:lock-outline" className="h-5 w-5" />
          ) : (
            <Icon icon="mdi:lock-open-variant-outline" className="h-5 w-5" />
          )}
        </ToolbarButton>
        
        <ToolbarButton 
          title="Select features" 
          onClick={cancel} 
          active={!currentDrawType}
        >
          <Icon icon="mdi:cursor-default-outline" className="h-5 w-5" />
        </ToolbarButton>
        
        <ToolbarButton
          title="Draw point feature"
          onClick={() => startDrawing("Point")}
          active={currentDrawType === "Point"}
        >
          <Icon icon="mdi:map-marker" className="h-5 w-5" />
        </ToolbarButton>
        
        <ToolbarButton
          title="Draw polyline"
          onClick={() => startDrawing("LineString")}
          active={currentDrawType === "LineString"}
        >
          <Icon icon="mdi:vector-line" className="h-5 w-5" />
        </ToolbarButton>
        
        <ToolbarButton
          title="Draw polygon"
          onClick={() => startDrawing("Polygon")}
          active={currentDrawType === "Polygon"}
        >
          <Icon icon="mdi:vector-triangle" className="h-5 w-5" />
        </ToolbarButton>
        
        <ToolbarButton
          bottom
          title="Draw circle"
          onClick={() => startDrawing("Circle")}
          active={currentDrawType === "Circle"}
        >
          <Icon icon="mdi:vector-circle-variant" className="h-5 w-5" />
        </ToolbarButton>
      </VerticalToolbar>

      <VerticalToolbar className="mt-2 shadow-sm">
        <ToolbarButton
          top
          title="Modify feature"
          onClick={startModify}
          active={isModifying}
        >
          <Icon icon="mdi:square-edit-outline" className="h-5 w-5" />
        </ToolbarButton>
        
        <ToolbarButton
          bottom
          title="Delete feature"
          disabled={!deleteEnabled}
          onClick={onDelete}
        >
          <Icon icon="mdi:trash-can-outline" className="h-5 w-5" />
        </ToolbarButton>
      </VerticalToolbar>
    </div>
  );
}