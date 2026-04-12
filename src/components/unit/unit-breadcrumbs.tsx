"use client";

import React from "react";
import { useScenarioStore } from "@/store/use-scenario-store";
import { ChevronRight } from "lucide-react";
import type { EntityId } from "@/types/base";

interface Props {
  unitId: EntityId;
  onNavigate: (unitId: EntityId) => void;
}

/**
 * Breadcrumb path: Side > Group > ... > Parent > Unit
 * Each ancestor is clickable to navigate/select it.
 */
export function UnitBreadcrumbs({ unitId, onNavigate }: Props) {
  const { unitMap, sideMap, sideGroupMap } = useScenarioStore();
  const unit = unitMap[unitId];
  if (!unit) return null;

  // Build ancestor chain: walk _pid until we hit a side
  const crumbs: { id: EntityId; name: string; type: "side" | "group" | "unit" }[] = [];

  let currentId: EntityId | undefined = unitId;
  const visited = new Set<EntityId>();
  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    if (unitMap[currentId]) {
      crumbs.unshift({ id: currentId, name: unitMap[currentId].name, type: "unit" });
      currentId = unitMap[currentId]._pid;
    } else if (sideGroupMap[currentId]) {
      crumbs.unshift({ id: currentId, name: sideGroupMap[currentId].name, type: "group" });
      currentId = sideGroupMap[currentId]._pid;
    } else if (sideMap[currentId]) {
      crumbs.unshift({ id: currentId, name: sideMap[currentId].name, type: "side" });
      break;
    } else {
      break;
    }
  }

  if (crumbs.length <= 1) return null;

  return (
    <nav className="flex items-center gap-0.5 px-3 py-1 border-b bg-muted/20 text-[10px] text-muted-foreground overflow-x-auto">
      {crumbs.map((crumb, i) => (
        <React.Fragment key={crumb.id}>
          {i > 0 && <ChevronRight className="h-2.5 w-2.5 shrink-0 opacity-40" />}
          {i < crumbs.length - 1 ? (
            <button
              className="hover:text-foreground hover:underline transition-colors truncate max-w-[80px] shrink-0"
              title={crumb.name}
              onClick={() => {
                if (crumb.type === "unit") onNavigate(crumb.id);
              }}
            >
              {crumb.name}
            </button>
          ) : (
            <span className="text-foreground font-medium truncate max-w-[100px]" title={crumb.name}>
              {crumb.name}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
