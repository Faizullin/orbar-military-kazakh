"use client";

import React from "react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Pencil,
  MapPin,
  Lock,
  Unlock,
  Eye,
  EyeOff,
} from "lucide-react";
import type { EntityId } from "@/types/base";

export interface UnitMenuAction {
  type:
    | "addSubordinate"
    | "delete"
    | "clone"
    | "cloneWithState"
    | "moveUp"
    | "moveDown"
    | "changeSymbol"
    | "addPosition"
    | "clearState"
    | "lock"
    | "unlock"
    | "zoomTo";
  unitId: EntityId;
}

interface Props {
  children: React.ReactNode;
  unitId: EntityId;
  unitName: string;
  isLocked?: boolean;
  hasState?: boolean;
  onAction: (action: UnitMenuAction) => void;
}

export function UnitContextMenuWrapper({
  children,
  unitId,
  unitName,
  isLocked,
  hasState,
  onAction,
}: Props) {
  const fire = (type: UnitMenuAction["type"]) => () =>
    onAction({ type, unitId });

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <ContextMenuItem onClick={fire("addSubordinate")}>
          <Plus className="h-3.5 w-3.5 mr-2" />
          Add subordinate
        </ContextMenuItem>
        <ContextMenuItem onClick={fire("addPosition")}>
          <MapPin className="h-3.5 w-3.5 mr-2" />
          Add position at current time
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={fire("changeSymbol")}>
          <Pencil className="h-3.5 w-3.5 mr-2" />
          Change symbol
        </ContextMenuItem>
        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <Copy className="h-3.5 w-3.5 mr-2" />
            Clone
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuItem onClick={fire("clone")}>
              Unit only
            </ContextMenuItem>
            <ContextMenuItem onClick={fire("cloneWithState")}>
              With state history
            </ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={fire("moveUp")}>
          <ArrowUp className="h-3.5 w-3.5 mr-2" />
          Move up
        </ContextMenuItem>
        <ContextMenuItem onClick={fire("moveDown")}>
          <ArrowDown className="h-3.5 w-3.5 mr-2" />
          Move down
        </ContextMenuItem>
        <ContextMenuItem onClick={fire("zoomTo")}>
          <Eye className="h-3.5 w-3.5 mr-2" />
          Zoom to
        </ContextMenuItem>
        <ContextMenuSeparator />
        {isLocked ? (
          <ContextMenuItem onClick={fire("unlock")}>
            <Unlock className="h-3.5 w-3.5 mr-2" />
            Unlock
          </ContextMenuItem>
        ) : (
          <ContextMenuItem onClick={fire("lock")}>
            <Lock className="h-3.5 w-3.5 mr-2" />
            Lock
          </ContextMenuItem>
        )}
        {hasState && (
          <ContextMenuItem onClick={fire("clearState")}>
            <EyeOff className="h-3.5 w-3.5 mr-2" />
            Clear all states
          </ContextMenuItem>
        )}
        <ContextMenuSeparator />
        <ContextMenuItem
          onClick={fire("delete")}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5 mr-2" />
          Delete {unitName}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
