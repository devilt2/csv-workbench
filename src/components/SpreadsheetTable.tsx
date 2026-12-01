import React, { useEffect, useRef, useState } from 'react';
import { CsvFile, SortState } from '../types/csv';

interface SpreadsheetTableProps {
  file: CsvFile;
  rowFilter: string;
  selectedRows: Set<number>;
  sortState: SortState;
  onSortColumn: (colIndex: number) => void;
  onToggleRow: (rowIndex: number, checked: boolean) => void;
  onToggleAllVisible: (rowIndices: number[], checked: boolean) => void;
  onUpdateCell: (rowIndex: number, colIndex: number, value: string) => void;
  onClearFilter: () => void;
}

interface EditingCell {
  rowIndex: number;
  colIndex: number;
}

export const SpreadsheetTable: React.FC<SpreadsheetTableProps> = ({
  file,
  rowFilter,
  selectedRows,
  sortState,
  onSortColumn,
  onToggleRow,
  onToggleAllVisible,
  onUpdateCell,
  onClearFilter,
}) => {
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const cancelledRef = useRef(false);

  const query = rowFilter.toLowerCase().trim();
  const indexedRows = file.rows
    .map((row, idx) => ({ row, idx }))
    .filter(
      (item) =>
        !query || item.row.some((cell) => String(cell).toLowerCase().includes(query))
    );

  const allVisibleSelected =
    indexedRows.length > 0 && indexedRows.every((item) => selectedRows.has(item.idx));

  useEffect(() => {
    setEditingCell(null);
  }, [file.id]);

  useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingCell]);

  const startEditing = (rowIndex: number, colIndex: number, currentValue: string) => {
    cancelledRef.current = false;
    setEditingCell({ rowIndex, colIndex });
    setDraftValue(currentValue);
  };

  const commitEdit = (rowIndex: number, colIndex: number, originalValue: string) => {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setEditingCell(null);
      return;
    }
    if (draftValue !== originalValue) {
      onUpdateCell(rowIndex, colIndex, draftValue);
    }
    setEditingCell(null);
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    colIndex: number,
    originalValue: string,
    visibleIdx: number
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit(rowIndex, colIndex, originalValue);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelledRef.current = true;
      setEditingCell(null);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      commitEdit(rowIndex, colIndex, originalValue);
      const colCount = file.headers.length;
      if (colCount === 0 || indexedRows.length === 0) return;

      let nextVisibleIdx = visibleIdx;
      let nextColIdx = e.shiftKey ? colIndex - 1 : colIndex + 1;

      if (nextColIdx >= colCount) {
        nextColIdx = 0;
        nextVisibleIdx = visibleIdx + 1;
      } else if (nextColIdx < 0) {
        nextColIdx = colCount - 1;
        nextVisibleIdx = visibleIdx - 1;
      }

      if (nextVisibleIdx >= 0 && nextVisibleIdx < indexedRows.length) {
        const nextRow = indexedRows[nextVisibleIdx];
        const nextVal = nextRow.row[nextColIdx] ?? '';
        startEditing(nextRow.idx, nextColIdx, nextVal);
      }
    }
  };

  return (
    <section className="flex-1 p-gutter-xl overflow-auto">
      <div className="w-full overflow-x-auto rounded border border-light-outline-variant bg-light-surface-container-lowest">
        <table className="w-full border-collapse text-left">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              <th
                scope="col"
                className="w-10 px-gutter-md py-gutter-sm border-r border-light-outline-variant text-center"
              >
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={(e) =>
                    onToggleAllVisible(
                      indexedRows.map((i) => i.idx),
                      e.target.checked
                    )
                  }
                  aria-label="Select all rows"
                  className="rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary cursor-pointer"
                />
              </th>
              <th
                scope="col"
                className="w-12 px-gutter-md py-gutter-sm border-r border-light-outline-variant text-center"
              >
                <span className="font-mono text-mono-sm text-light-on-surface-variant">#</span>
              </th>
              {file.headers.map((header, colIdx) => {
                const isSorted = sortState.colIndex === colIdx;
                const sortIcon = isSorted
                  ? sortState.direction === 'asc'
                    ? 'arrow_upward'
                    : 'arrow_downward'
                  : 'unfold_more';

                return (
                  <th
                    key={`${header}-${colIdx}`}
                    scope="col"
                    aria-sort={
                      isSorted
                        ? sortState.direction === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                    onClick={() => onSortColumn(colIdx)}
                    className="px-gutter-md py-gutter-sm border-r last:border-r-0 border-light-outline-variant cursor-pointer hover:bg-light-surface-container transition-colors duration-state-change select-none"
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-mono text-mono-sm font-medium text-light-on-surface whitespace-nowrap">
                        {header}
                      </span>
                      <span
                        className={`material-symbols-outlined text-title-md shrink-0 ${
                          isSorted ? 'text-light-primary' : 'text-light-on-surface-variant'
                        }`}
                        aria-hidden="true"
                      >
                        {sortIcon}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-light-outline-variant">
            {indexedRows.map(({ row, idx }, visibleIdx) => {
              const isChecked = selectedRows.has(idx);
              return (
                <tr
                  key={idx}
                  aria-selected={isChecked || undefined}
                  className={`transition-colors duration-state-change ${
                    isChecked
                      ? 'bg-light-secondary-container/40'
                      : 'hover:bg-light-surface-container-low'
                  }`}
                >
                  <td className="px-gutter-md py-gutter-sm border-r border-light-outline-variant text-center">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => onToggleRow(idx, e.target.checked)}
                      aria-label={`Select row ${idx + 1}`}
                      className="rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary cursor-pointer"
                    />
                  </td>

                  <td className="px-gutter-md py-gutter-sm border-r border-light-outline-variant bg-light-surface-container-low text-center tabular-nums">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {idx + 1}
                    </span>
                  </td>

                  {file.headers.map((_, colIdx) => {
                    const val = row[colIdx] ?? '';
                    const isEditing =
                      editingCell?.rowIndex === idx && editingCell?.colIndex === colIdx;
                    const isNumeric = val !== '' && !isNaN(Number(val));

                    return (
                      <td
                        key={colIdx}
                        onClick={() => {
                          if (!isEditing) startEditing(idx, colIdx, val);
                        }}
                        className="px-gutter-md py-gutter-sm border-r last:border-r-0 border-light-outline-variant cursor-text hover:bg-light-surface-container min-w-[120px]"
                      >
                        {isEditing ? (
                          <input
                            ref={inputRef}
                            type="text"
                            value={draftValue}
                            onChange={(e) => setDraftValue(e.target.value)}
                            onBlur={() => commitEdit(idx, colIdx, val)}
                            onKeyDown={(e) =>
                              handleCellKeyDown(e, idx, colIdx, val, visibleIdx)
                            }
                            aria-label={`Edit ${file.headers[colIdx]} row ${idx + 1}`}
                            className="w-full px-gutter-xs py-gutter-xs rounded-sm border border-light-primary bg-light-surface-container-lowest font-mono text-mono-md text-light-on-surface focus:outline-none"
                          />
                        ) : (
                          <span
                            className={`block font-mono text-mono-md text-light-on-surface ${
                              isNumeric ? 'tabular-nums' : ''
                            }`}
                          >
                            {val || '\u00A0'}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {indexedRows.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-gutter-md py-section text-center">
          <span
            className="material-symbols-outlined text-display-lg text-light-on-surface-variant"
            aria-hidden="true"
          >
            search_off
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-title text-title-md text-light-on-surface">
              {file.rows.length === 0 ? 'No rows in this CSV file' : 'No matching rows'}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {file.rows.length === 0
                ? 'Click Add Row in the toolbar above to insert a record.'
                : 'Clear your filter query to view all records in this CSV file.'}
            </p>
          </div>
          {query && (
            <button
              type="button"
              onClick={onClearFilter}
              className="px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
            >
              Clear Filter
            </button>
          )}
        </div>
      )}

      <p className="mt-gutter-md font-body text-body-sm text-light-on-surface-variant">
        Click any cell to edit inline. Press{' '}
        <span className="font-mono text-mono-sm px-gutter-xs bg-light-surface-container rounded-sm">
          Enter
        </span>{' '}
        to commit or{' '}
        <span className="font-mono text-mono-sm px-gutter-xs bg-light-surface-container rounded-sm">
          Esc
        </span>{' '}
        to cancel.
      </p>
    </section>
  );
};
