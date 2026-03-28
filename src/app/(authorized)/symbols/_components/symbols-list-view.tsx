"use client";

import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, MoreHorizontal, Edit, Trash, ExternalLink } from "lucide-react";
import { api, RouterOutputs } from "@/trpc/react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Image from "next/image";
import Link from "next/link";
import { useDialogControl, type DialogControl } from "@/hooks/use-dialog-control";
import { useDebounce } from "@/hooks/use-debounce";
import { SymbolFormDialog, type SymbolFormDialogProps } from "./symbol-form-dialog";

type Symbol = RouterOutputs["topographicSymbol"]["list"]["items"][number];

// Extract the data type expected by the SymbolFormDialog control
type ControlData = SymbolFormDialogProps["control"] extends DialogControl<infer T> ? T : never;

function SymbolsTable({ formControl }: { formControl: SymbolFormDialogProps["control"] }) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [{ pageIndex, pageSize }, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const utils = api.useUtils();

  const orderBy = sorting[0]?.id as "name" | "createdAt" | undefined;
  const orderDir = sorting[0]?.desc ? "desc" : "asc";

  const { data: symbols, isLoading } = api.topographicSymbol.list.useQuery({
    search: { q: debouncedSearch },
    pagination: {
      skip: pageIndex * pageSize,
      take: pageSize,
    },
    orderBy: {
      field: orderBy ?? "createdAt",
      direction: orderDir,
    },
  });

  const deleteMutation = api.topographicSymbol.delete.useMutation({
    onSuccess: () => utils.topographicSymbol.list.invalidate(),
  });

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}"?`)) {
      deleteMutation.mutate({ id });
    }
  };

  const columns = useMemo<ColumnDef<Symbol>[]>(
    () => [
      {
        accessorKey: "thumbnail",
        header: "Icon",
        enableSorting: false,
        cell: ({ row }) => {
          const thumbnail = row.original.thumbnail;
          if (!thumbnail?.url)
            return (
              <div className="w-10 h-10 bg-muted rounded flex items-center justify-center text-[10px] text-muted-foreground">
                No Icon
              </div>
            );

          return (
            <div className="relative w-10 h-10 overflow-hidden rounded border bg-background group-hover:border-primary/50 transition-colors">
              <Image
                src={thumbnail.url}
                alt={row.original.name}
                fill
                className="object-contain p-1"
              />
            </div>
          );
        },
      },
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <Link
            href={`/symbols/${row.original.id}`}
            className="font-medium text-primary hover:underline flex items-center gap-1"
          >
            {row.getValue("name")}
            <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
        ),
      },
      {
        accessorKey: "renderType",
        header: "Type",
        enableSorting: false,
        cell: ({ row }) => {
          const type = row.getValue("renderType") as string;
          return (
            <Badge
              variant={type === "EDITOR" ? "default" : "secondary"}
              className="text-[10px] px-1.5 py-0"
            >
              {type}
            </Badge>
          );
        },
      },
      {
        id: "actions",
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => formControl.open(row.original)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/symbols/${row.original.id}`}>
                  <ExternalLink className="mr-2 h-4 w-4" />
                  View Details
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleDelete(row.original.id, row.original.name)}
                className="text-destructive focus:text-destructive"
              >
                <Trash className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [deleteMutation, formControl]
  );

  const table = useReactTable({
    data: symbols?.items ?? [],
    columns,
    pageCount: Math.ceil((symbols?.total ?? 0) / pageSize),
    state: {
      sorting,
      pagination: { pageIndex, pageSize },
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Input
          placeholder="Search symbols..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="max-w-sm shadow-sm"
        />
        <div className="flex items-center gap-2">
          {isLoading && <div className="text-xs animate-pulse text-muted-foreground">Syncing with server...</div>}
        </div>
      </div>

      <div className="rounded-xl border bg-card/50 backdrop-blur-sm overflow-hidden transition-all hover:border-primary/20">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent border-b">
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      key={header.id}
                      className={header.column.getCanSort() ? "cursor-pointer select-none" : ""}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <div className="flex items-center gap-2">
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                        {header.column.getCanSort() && (
                          <div className="w-4">
                            {{
                              asc: " ↑",
                              desc: " ↓",
                            }[header.column.getIsSorted() as string] ?? null}
                          </div>
                        )}
                      </div>
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="group hover:bg-muted/50 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  {isLoading ? "Fetching symbols..." : "No topographic symbols found."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between px-2">
        <div className="text-sm text-muted-foreground">
          Showing {table.getRowModel().rows.length} of {symbols?.total ?? 0} symbols
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Previous
          </Button>
          <div className="text-sm font-medium">
            Page {pageIndex + 1} of {table.getPageCount()}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

export function SymbolsListView() {
  const formControl = useDialogControl<ControlData>();

  const handleAdd = useCallback(() => {
    formControl.open(undefined);
  }, [formControl]);

  return (
    <div className="flex-1 flex flex-col space-y-6 p-8 overflow-auto">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Topographic Symbols
          </h2>
          <p className="text-muted-foreground">
            Manage your topographic symbols for mapping scenarios.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button onClick={handleAdd} className="shadow-highlight hover:shadow-highlight-hover transition-all">
            <Plus className="mr-2 h-4 w-4" />
            Add Symbol
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <SymbolsTable formControl={formControl} />
      </div>

      <SymbolFormDialog control={formControl} />
    </div>
  );
}
