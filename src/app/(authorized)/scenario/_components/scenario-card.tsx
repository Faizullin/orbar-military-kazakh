"use client";

import React from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Clock,
  ArrowRight,
  Trash2,
  Copy,
  MoreVertical,
  Download,
  Users,
  Shield,
} from "lucide-react";
import Link from "next/link";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

dayjs.extend(relativeTime);

interface ScenarioCardProps {
  scenario: {
    id: string;
    name: string;
    description?: string | null;
    updatedAt: Date | string;
    createdAt?: Date | string;
    data: any;
  };
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onExportJson?: (scenario: any) => void;
}

export function ScenarioCard({
  scenario,
  onDelete,
  onDuplicate,
  onExportJson,
}: ScenarioCardProps) {
  const lastUpdated = dayjs(scenario.updatedAt).fromNow();

  // Extract stats from data
  const data = scenario.data || {};
  const sides = data.sides || [];
  const sideCount = sides.length;
  const unitCount = (() => {
    let count = 0;
    const walk = (units: any[]) => {
      if (!units) return;
      for (const u of units) {
        count++;
        if (u.subUnits) walk(u.subUnits);
      }
    };
    for (const side of sides) {
      if (side.subUnits) walk(side.subUnits);
      for (const g of side.groups || []) {
        if (g.subUnits) walk(g.subUnits);
      }
    }
    return count;
  })();
  const eventCount = (data.events || []).length;

  return (
    <Card className="group hover:shadow-lg transition-all duration-200 border-muted-foreground/10 hover:border-primary/30 bg-card/50 backdrop-blur-sm overflow-hidden flex flex-col h-full">
      <CardHeader className="p-5 pb-2">
        <div className="flex justify-between items-start mb-1">
          <Badge
            variant="secondary"
            className="text-[10px] uppercase tracking-wider font-bold h-5 px-1.5 bg-primary/10 text-primary border-none"
          >
            Scenario
          </Badge>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {lastUpdated}
            </span>
            {/* Actions dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem asChild>
                  <Link href={`/scenario/${scenario.id}`}>
                    <ArrowRight className="h-3.5 w-3.5 mr-2" />
                    Open in editor
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onDuplicate?.(scenario.id)}>
                  <Copy className="h-3.5 w-3.5 mr-2" />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onExportJson?.(scenario)}>
                  <Download className="h-3.5 w-3.5 mr-2" />
                  Download JSON
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onDelete?.(scenario.id)}
                  className="text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <CardTitle className="text-lg font-bold leading-tight group-hover:text-primary transition-colors">
          {scenario.name}
        </CardTitle>
        <CardDescription className="line-clamp-2 text-xs min-h-[32px] mt-1.5">
          {scenario.description || "No description provided."}
        </CardDescription>
      </CardHeader>

      <CardContent className="p-5 pt-2 flex-1">
        <div className="flex items-center gap-4 mt-2">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-tight">
              Units
            </span>
            <span className="text-sm font-semibold flex items-center gap-1">
              <Users className="h-3 w-3 text-muted-foreground" />
              {unitCount}
            </span>
          </div>
          <div className="w-px h-6 bg-border" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-tight">
              Factions
            </span>
            <span className="text-sm font-semibold flex items-center gap-1">
              <Shield className="h-3 w-3 text-muted-foreground" />
              {sideCount}
            </span>
          </div>
          {eventCount > 0 && (
            <>
              <div className="w-px h-6 bg-border" />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-tight">
                  Events
                </span>
                <span className="text-sm font-semibold">{eventCount}</span>
              </div>
            </>
          )}
        </div>
      </CardContent>

      <CardFooter className="p-4 pt-0 border-t mt-auto bg-muted/20">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="flex-1 h-9 text-xs font-semibold group/btn"
        >
          <Link
            href={`/scenario/${scenario.id}`}
            className="flex items-center justify-center gap-2"
          >
            Open Editor
            <ArrowRight className="h-3 w-3 transition-transform group-hover/btn:translate-x-0.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
