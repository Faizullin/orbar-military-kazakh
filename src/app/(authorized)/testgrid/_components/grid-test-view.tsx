"use client";

import { useEffect, useState } from "react";
import { OrbatGrid } from "@/components/grid/orbat-grid";
import { type ColumnProperties } from "@/types/grid";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function GridTestView() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any[]>([]);
  const [doSelect, setDoSelect] = useState(true);

  const columns: ColumnProperties[] = [
    { field: "sidc", label: "Icon", type: "sidc", width: 65, resizable: false },
    { field: "name", label: "Name", sortable: true },
    { field: "shortName", label: "Short name", sortable: true },
    // { field: "externalUrl", label: "URL" },
    { field: "sideName", label: "Side", rowGroup: true, sortable: true },
    { field: "id", label: "id" },
    { field: "state.0.location", label: "p[0]" },
  ];

  useEffect(() => {
    async function load() {
        try {
            const res = await fetch("/scenarios/falkland82.json");
            const json = await res.json();
            const units: any[] = [];
            
            if (json.sides) {
                json.sides.forEach((side: any) => {
                    if (side.groups) {
                        side.groups.forEach((group: any) => {
                            const walk = (u: any) => {
                                units.push({...u, sideId: side.id, sideName: side.name});
                                if (u.subUnits) {
                                    u.subUnits.forEach(walk);
                                }
                            };
                            if (group.subUnits) group.subUnits.forEach(walk);
                        });
                    }
                });
            }
            setData(units);
        } catch (e) {
            console.error("Failed to load scenario", e);
        } finally {
            setLoading(false);
        }
    }
    load();
  }, []);

  const mutateData = () => {
    if (data.length > 15) {
        const newData = [...data];
        newData.splice(10, 5);
        setData(newData);
    }
  };

  return (
    <main className="h-full pt-10 sm:p-10 flex flex-col gap-4">
        <div className="fixed top-0 z-40 flex items-center gap-4 p-4 bg-background/80 backdrop-blur w-full border-b">
            <div className="flex items-center space-x-2">
                <Switch 
                    id="select-mode"
                    checked={doSelect} 
                    onCheckedChange={setDoSelect} 
                />
                <Label htmlFor="select-mode" className="font-medium cursor-pointer">
                    Select Mode
                </Label>
            </div>
            {doSelect && <span className="text-sm text-muted-foreground">Selected: {selected.length}</span>}
            <Button onClick={mutateData} variant="secondary" size="sm">Mutate Data</Button>
        </div>
        
        <section className="flex-1 overflow-auto mt-8 border rounded-lg shadow-sm bg-card">
            {loading ? (
                <div className="flex items-center justify-center p-8 text-muted-foreground">Loading scenario data...</div>
            ) : (
                <OrbatGrid 
                    data={data} 
                    columns={columns} 
                    select={doSelect}
                    selected={selected}
                    onSelectChange={setSelected}
                />
            )}
        </section>
    </main>
  );
}
