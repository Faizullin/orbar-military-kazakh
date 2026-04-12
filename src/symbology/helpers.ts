import { echelonValues, type SidValue, standardIdentityValues } from "@/symbology/values";
import type { SymbolItem } from "@/types/constants";
import { CUSTOM_SYMBOL_PREFIX, CUSTOM_SYMBOL_SLICE } from "@/config/constants";
import { CUSTOM_SYMBOL_SID_INDEX, SID_INDEX } from "@/symbology/sidc";

function setCharAt(str: string, index: number, chr: string) {
  if (index > str.length - 1) return str;
  return str.substring(0, index) + chr + str.substring(index + 1);
}

export const sidItems = standardIdentityValues.map(({ code, text }): SymbolItem => {
  return {
    code,
    text,
    sidc: "100" + code + 10 + "00" + "00" + "0000000000",
  };
});

export function getNextEchelonBelow(echelon: string): string {
  // brigade -> battalion (skip regiment)
  if (echelon === "18") return "16";
  const idx = echelonValues.findIndex((e) => e.code === echelon);
  if (idx > 0) return echelonValues[idx - 1].code;
  return echelon;
}

export function echelonItems(sid: SidValue) {
  return echelonValues.map(({ code, text }): SymbolItem => {
    return {
      code,
      text,
      sidc: "100" + sid + "10" + "00" + code + "0000000000",
    };
  });
}

/** Extract the standard 20-char SIDC from a custom symbol SIDC. */
export function getFullUnitSidc(sidc: string): string {
  if (sidc.startsWith(CUSTOM_SYMBOL_PREFIX)) {
    return sidc.slice(CUSTOM_SYMBOL_PREFIX.length, CUSTOM_SYMBOL_PREFIX.length + 20);
  }
  return sidc;
}

/** Extract the custom symbol ID from an extended SIDC, or null if not custom. */
export function getCustomSymbolId(sidc: string): string | null | undefined {
  if (sidc.startsWith(CUSTOM_SYMBOL_PREFIX)) {
    return sidc.slice(CUSTOM_SYMBOL_SLICE);
  }
}

/** Set the Standard Identity digit in an SIDC (handles both normal and custom prefixed). */
export function setSid(sidc: string, sidValue: string): string {
  if (sidc.startsWith(CUSTOM_SYMBOL_PREFIX)) {
    if (sidc[CUSTOM_SYMBOL_SID_INDEX] !== sidValue) {
      return setCharAt(sidc, CUSTOM_SYMBOL_SID_INDEX, sidValue);
    }
  } else {
    if (sidc[SID_INDEX] !== sidValue) {
      return setCharAt(sidc, SID_INDEX, sidValue);
    }
  }
  return sidc;
}
