import { SymbolsListView } from "./_components/symbols-list-view";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Symbols Library",
  description: "Browse and manage standard military symbology and custom topographic assets.",
};

export default function SymbolsPage() {
  return <SymbolsListView />;
}
