"use client";

import MilSymbol from "@/components/geo/ui/milsymbol";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CUSTOM_SYMBOL_PREFIX } from "@/config/constants";
import { useDebounce } from "@/hooks/use-debounce";
import { useScenarioStore } from "@/store/use-scenario-store";
import { Sidc } from "@/symbology/sidc";
import {
  echelonValues,
  HQTFDummyValues,
  standardIdentityValues,
  statusValues,
  symbolSetValues,
} from "@/symbology/values";
import { api } from "@/trpc/react";
import type { CustomSymbol } from "@/types/scenario-models";
import { Loader2, Search, Star } from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialSidc?: string;
  onSelect: (sidc: string) => void;
}

/**
 * SIDC symbol picker modal with form-based SIDC builder and live preview.
 */
export function SymbolPickerModal({
  open,
  onOpenChange,
  initialSidc = "10031000000000000000",
  onSelect,
}: Props) {
  const [sidc, setSidc] = useState(() => new Sidc(initialSidc));

  // Re-derive the Sidc object when fields change
  const updateField = (field: keyof Sidc, value: string) => {
    const next = new Sidc(sidc.toString());
    (next as any)[field] = value;
    setSidc(next);
  };

  const sidcString = sidc.toString();

  // Quick symbol presets for common land units
  const quickPresets = useMemo(
    () => [
      { label: "Infantry", entity: "12", entityType: "11", entitySubType: "00" },
      { label: "Armor", entity: "12", entityType: "01", entitySubType: "00" },
      { label: "Artillery", entity: "13", entityType: "00", entitySubType: "00" },
      { label: "Air Defense", entity: "13", entityType: "02", entitySubType: "00" },
      { label: "Engineer", entity: "14", entityType: "00", entitySubType: "00" },
      { label: "Recon", entity: "12", entityType: "02", entitySubType: "00" },
      { label: "Signal", entity: "11", entityType: "02", entitySubType: "00" },
      { label: "Medical", entity: "16", entityType: "03", entitySubType: "00" },
      { label: "Supply", entity: "16", entityType: "01", entitySubType: "00" },
      { label: "HQ", entity: "12", entityType: "00", entitySubType: "00" },
    ],
    [],
  );

  const handleConfirm = () => {
    onSelect(sidcString);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Select Military Symbol</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="build">
          <TabsList className="w-full">
            <TabsTrigger value="build">Build</TabsTrigger>
            <TabsTrigger value="quick">Quick Select</TabsTrigger>
            <TabsTrigger value="custom">Custom</TabsTrigger>
          </TabsList>

          {/* ---- Build Tab ---- */}
          <TabsContent value="build" className="space-y-3 mt-3">
            {/* Live preview */}
            <div className="flex items-center justify-center gap-4 p-4 bg-muted/30 rounded-lg border">
              <MilSymbol sidc={sidcString} size={60} />
              <div className="text-xs font-mono text-muted-foreground break-all">
                {sidcString}
              </div>
            </div>

            {/* Standard Identity */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Standard Identity</Label>
                <select
                  className="w-full h-8 text-xs border rounded px-2 bg-background"
                  value={sidc.standardIdentity}
                  onChange={(e) =>
                    updateField("standardIdentity", e.target.value)
                  }
                >
                  {standardIdentityValues.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.text}
                    </option>
                  ))}
                </select>
              </div>

              {/* Symbol Set */}
              <div className="space-y-1">
                <Label className="text-xs">Symbol Set</Label>
                <select
                  className="w-full h-8 text-xs border rounded px-2 bg-background"
                  value={sidc.symbolSet}
                  onChange={(e) => updateField("symbolSet", e.target.value)}
                >
                  {symbolSetValues.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status + HQTFD */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Status</Label>
                <select
                  className="w-full h-8 text-xs border rounded px-2 bg-background"
                  value={sidc.status}
                  onChange={(e) => updateField("status", e.target.value)}
                >
                  {statusValues.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.text}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">HQ / TF / Dummy</Label>
                <select
                  className="w-full h-8 text-xs border rounded px-2 bg-background"
                  value={sidc.hqtfd}
                  onChange={(e) => updateField("hqtfd", e.target.value)}
                >
                  {HQTFDummyValues.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.text}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Echelon (Amplifier + Descriptor) */}
            <div className="space-y-1">
              <Label className="text-xs">Echelon / Mobility</Label>
              <select
                className="w-full h-8 text-xs border rounded px-2 bg-background"
                value={sidc.emt}
                onChange={(e) => {
                  const v = e.target.value;
                  const next = new Sidc(sidc.toString());
                  next.emt = v;
                  setSidc(next);
                }}
              >
                {echelonValues.map((v) => (
                  <option key={v.code} value={v.code}>
                    {v.text}
                  </option>
                ))}
              </select>
            </div>

            {/* Entity codes (manual input) */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Entity</Label>
                <Input
                  className="h-8 text-xs font-mono"
                  maxLength={2}
                  value={sidc.entity}
                  onChange={(e) => updateField("entity", e.target.value.padEnd(2, "0").slice(0, 2))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Entity Type</Label>
                <Input
                  className="h-8 text-xs font-mono"
                  maxLength={2}
                  value={sidc.entityType}
                  onChange={(e) => updateField("entityType", e.target.value.padEnd(2, "0").slice(0, 2))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Sub-Type</Label>
                <Input
                  className="h-8 text-xs font-mono"
                  maxLength={2}
                  value={sidc.entitySubType}
                  onChange={(e) => updateField("entitySubType", e.target.value.padEnd(2, "0").slice(0, 2))}
                />
              </div>
            </div>
          </TabsContent>

          {/* ---- Quick Select Tab ---- */}
          <TabsContent value="quick" className="mt-3">
            <div className="grid grid-cols-5 gap-2">
              {quickPresets.map((preset) => {
                const presetSidc = new Sidc(sidcString);
                presetSidc.entity = preset.entity;
                presetSidc.entityType = preset.entityType;
                presetSidc.entitySubType = preset.entitySubType;
                const ps = presetSidc.toString();

                return (
                  <button
                    key={preset.label}
                    className="flex flex-col items-center gap-1 p-2 rounded-lg border hover:bg-muted/60 transition-colors"
                    onClick={() => {
                      const next = new Sidc(sidcString);
                      next.entity = preset.entity;
                      next.entityType = preset.entityType;
                      next.entitySubType = preset.entitySubType;
                      setSidc(next);
                    }}
                  >
                    <MilSymbol sidc={ps} size={32} />
                    <span className="text-[10px] text-center leading-tight">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </TabsContent>

          {/* ---- Custom Symbols Tab ---- */}
          <TabsContent value="custom" className="mt-3">
            <CustomSymbolsTab
              currentSid={sidc.standardIdentity}
              onSelect={(customSidc) => {
                onSelect(customSidc);
                onOpenChange(false);
              }}
            />
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>Select</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Custom Symbols Tab — searches user's TopographicSymbol library via tRPC
// ---------------------------------------------------------------------------

function CustomSymbolsTab({
  currentSid,
  onSelect,
}: {
  currentSid: string;
  onSelect: (sidc: string) => void;
}) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const { info, update } = useScenarioStore();

  const { data, isLoading } = api.topographicSymbol.list.useQuery({
    search: debouncedSearch ? { q: debouncedSearch } : undefined,
    pagination: { skip: 0, take: 30 },
  });

  const symbols = data?.items ?? [];

  const handleSelect = (sym: typeof symbols[number]) => {
    const src = sym.attachment?.url || sym.thumbnail?.url || "";
    if (!src) return;

    // Build custom SIDC
    const baseSidc = new Sidc("10031000000000000000");
    baseSidc.standardIdentity = currentSid;
    const customSidc = `${CUSTOM_SYMBOL_PREFIX}${baseSidc.toString()}:${sym.id}`;

    // Auto-add to scenario settings if not already present
    const settings = (info as any)?.settings || {};
    const customs: CustomSymbol[] = settings.customSymbols || [];
    if (!customs.find((c: CustomSymbol) => c.id === sym.id)) {
      update((s) => {
        const sc = s.info as any;
        if (!sc.settings) sc.settings = {};
        if (!sc.settings.customSymbols) sc.settings.customSymbols = [];
        sc.settings.customSymbols.push({
          id: sym.id,
          name: sym.name,
          src,
          anchor: [0.5, 0.5],
          sidc: customSidc,
        });
      });
    }

    onSelect(customSidc);
  };

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="flex items-center gap-1.5">
        <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <Input
          className="h-8 text-xs"
          placeholder="Search your symbol library..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Results grid */}
      <div className="max-h-60 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            <span className="text-xs">Loading...</span>
          </div>
        ) : symbols.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            {debouncedSearch
              ? "No custom symbols found"
              : "Your symbol library is empty. Add symbols at the /symbols page."}
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {symbols.map((sym) => {
              const thumbUrl = sym.thumbnail?.url || sym.attachment?.url;
              return (
                <button
                  key={sym.id}
                  className="flex flex-col items-center gap-1 p-2 rounded-lg border hover:bg-muted/60 transition-colors"
                  onClick={() => handleSelect(sym)}
                  title={sym.name}
                >
                  {thumbUrl ? (
                    <div className="w-10 h-10 flex items-center justify-center">
                      <Image
                        src={thumbUrl}
                        alt={sym.name}
                        width={40}
                        height={40}
                        className="max-w-full max-h-full object-contain"
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                      <Star className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                  <span className="text-[9px] text-center leading-tight truncate w-full">
                    {sym.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-[10px] text-muted-foreground">
        {data?.total ?? 0} symbols in your library. Click one to assign it to this unit.
      </p>
    </div>
  );
}
