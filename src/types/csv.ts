export interface CsvFile {
  id: string;
  name: string;
  updatedAt: string;
  saved: boolean;
  headers: string[];
  rows: string[][];
}

export type ViewMode = 'grid' | 'raw';

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  colIndex: number | null;
  direction: SortDirection;
}
