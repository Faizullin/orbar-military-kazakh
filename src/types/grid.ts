export interface ColumnProperties<TData = any> {
  field: keyof TData | string;
  id?: string;
  label?: string;
  width?: number;
  type?: "text" | "number" | "sidc" | "dots";
  menu?: any[]; // For now just any
  resizable?: boolean;
  sortable?: boolean;
  rowGroup?: boolean;
  hide?: boolean;
  groupOpen?: boolean;
}

export interface GridProps<TData> {
  data: TData[];
  columns: ColumnProperties<TData>[];
  select?: boolean;
  onAction?: (action: string, context: { data: TData; index: number }) => void;
}
