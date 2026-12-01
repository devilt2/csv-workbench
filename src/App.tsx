/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileSidebar } from './components/FileSidebar';
import {
  DeleteFileModal,
  ExportCsvModal,
  ImportCsvModal,
  NewCsvModal,
} from './components/Modals';
import { RawCsvEditor } from './components/RawCsvEditor';
import { SpreadsheetTable } from './components/SpreadsheetTable';
import { TopBar } from './components/TopBar';
import { CsvFile, SortState, ViewMode } from './types/csv';
import { INITIAL_FILES, parseCsvString } from './utils/csvParser';

const STORAGE_FILES_KEY = 'pysheet_csv_files_v1';
const STORAGE_ACTIVE_KEY = 'pysheet_active_file_v1';

function loadInitialFiles(): CsvFile[] {
  try {
    const raw = localStorage.getItem(STORAGE_FILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return INITIAL_FILES.map((f) => ({
    ...f,
    headers: [...f.headers],
    rows: f.rows.map((r) => [...r]),
  }));
}

export default function App() {
  const [files, setFiles] = useState<CsvFile[]>(loadInitialFiles);
  const [activeFileId, setActiveFileId] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (stored !== null) {
        const parsed = JSON.parse(stored);
        return typeof parsed === 'string' || parsed === null ? parsed : INITIAL_FILES[0].id;
      }
    } catch {
      // Ignore storage read errors
    }
    return INITIAL_FILES[0].id;
  });

  const [fileFilter, setFileFilter] = useState('');
  const [rowFilter, setRowFilter] = useState('');
  const [selectedRows, setSelectedRows] = useState<Set<number>>(() => new Set());
  const [sortState, setSortState] = useState<SortState>({ colIndex: null, direction: 'asc' });
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) ?? null,
    [files, activeFileId]
  );

  const pendingDeleteFile = useMemo(
    () => files.find((f) => f.id === pendingDeleteId) ?? null,
    [files, pendingDeleteId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(files));
    } catch {
      // Ignore quota errors
    }
  }, [files]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, JSON.stringify(activeFileId));
    } catch {
      // Ignore quota errors
    }
  }, [activeFileId]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleSaveFile = useCallback(() => {
    if (!activeFile) return;
    setFiles((prev) =>
      prev.map((f) =>
        f.id === activeFile.id ? { ...f, saved: true, updatedAt: 'Just now' } : f
      )
    );
    showToast(`Saved ${activeFile.name}`);
  }, [activeFile, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveFile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveFile]);

  const handleSelectFile = (id: string) => {
    setActiveFileId(id);
    setSelectedRows(new Set());
    setSortState({ colIndex: null, direction: 'asc' });
    setRowFilter('');
  };

  const handleSortColumn = (colIndex: number) => {
    if (!activeFile) return;
    const nextDirection =
      sortState.colIndex === colIndex && sortState.direction === 'asc' ? 'desc' : 'asc';

    setSortState({ colIndex, direction: nextDirection });
    setSelectedRows(new Set());

    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== activeFile.id) return f;
        const sortedRows = [...f.rows].sort((a, b) => {
          const va = (a[colIndex] ?? '').toString();
          const vb = (b[colIndex] ?? '').toString();
          const na = Number(va);
          const nb = Number(vb);
          if (!isNaN(na) && !isNaN(nb) && va !== '' && vb !== '') {
            return nextDirection === 'asc' ? na - nb : nb - na;
          }
          return nextDirection === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
        });
        return { ...f, rows: sortedRows };
      })
    );
  };

  const handleToggleRow = (rowIndex: number, checked: boolean) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (checked) next.add(rowIndex);
      else next.delete(rowIndex);
      return next;
    });
  };

  const handleToggleAllVisible = (rowIndices: number[], checked: boolean) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (checked) {
        rowIndices.forEach((idx) => next.add(idx));
      } else {
        rowIndices.forEach((idx) => next.delete(idx));
      }
      return next;
    });
  };

  const handleUpdateCell = (rowIndex: number, colIndex: number, value: string) => {
    if (!activeFile) return;
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== activeFile.id) return f;
        const nextRows = f.rows.map((r, idx) => {
          if (idx !== rowIndex) return r;
          const copy = [...r];
          copy[colIndex] = value;
          return copy;
        });
        return { ...f, rows: nextRows, saved: false, updatedAt: 'Just now' };
      })
    );
  };

  const handleAddRow = () => {
    if (!activeFile) return;
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== activeFile.id) return f;
        return {
          ...f,
          rows: [...f.rows, f.headers.map(() => '')],
          saved: false,
          updatedAt: 'Just now',
        };
      })
    );
    showToast('Added new row');
  };

  const handleAddColumn = () => {
    if (!activeFile) return;
    const colName = `column_${activeFile.headers.length + 1}`;
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== activeFile.id) return f;
        return {
          ...f,
          headers: [...f.headers, colName],
          rows: f.rows.map((r) => [...r, '']),
          saved: false,
          updatedAt: 'Just now',
        };
      })
    );
    showToast(`Added column "${colName}"`);
  };

  const handleDeleteSelectedRows = () => {
    if (!activeFile || selectedRows.size === 0) return;
    const count = selectedRows.size;
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== activeFile.id) return f;
        return {
          ...f,
          rows: f.rows.filter((_, idx) => !selectedRows.has(idx)),
          saved: false,
          updatedAt: 'Just now',
        };
      })
    );
    setSelectedRows(new Set());
    showToast(`Deleted ${count} ${count === 1 ? 'row' : 'rows'}`);
  };

  const handleApplyRaw = (rawText: string) => {
    if (!activeFile) return;
    const parsed = parseCsvString(rawText);
    setFiles((prev) =>
      prev.map((f) =>
        f.id === activeFile.id
          ? {
              ...f,
              headers: parsed.headers,
              rows: parsed.rows,
              saved: false,
              updatedAt: 'Just now',
            }
          : f
      )
    );
    setSelectedRows(new Set());
    setSortState({ colIndex: null, direction: 'asc' });
    setViewMode('grid');
    showToast(`Updated ${activeFile.name} from raw CSV`);
  };

  const handleCreateCsv = (name: string, headers: string[]) => {
    const newFile: CsvFile = {
      id: `csv_${Date.now()}`,
      name,
      updatedAt: 'Just now',
      saved: true,
      headers,
      rows: [headers.map(() => '')],
    };
    setFiles((prev) => [newFile, ...prev]);
    setActiveFileId(newFile.id);
    setSelectedRows(new Set());
    setSortState({ colIndex: null, direction: 'asc' });
    setRowFilter('');
    setViewMode('grid');
    setNewModalOpen(false);
    showToast(`Created ${name}`);
  };

  const handleImportCsv = (name: string, rawText: string) => {
    const parsed = parseCsvString(rawText);
    const importedFile: CsvFile = {
      id: `csv_${Date.now()}`,
      name,
      updatedAt: 'Just now',
      saved: true,
      headers: parsed.headers,
      rows: parsed.rows,
    };
    setFiles((prev) => [importedFile, ...prev]);
    setActiveFileId(importedFile.id);
    setSelectedRows(new Set());
    setSortState({ colIndex: null, direction: 'asc' });
    setRowFilter('');
    setViewMode('grid');
    setImportModalOpen(false);
    showToast(`Imported ${name} (${parsed.rows.length} rows)`);
  };

  const handleOpenExport = () => {
    if (!activeFile) {
      showToast('Open a CSV file first to export');
      return;
    }
    setExportModalOpen(true);
  };

  const handleConfirmDeleteFile = () => {
    if (!pendingDeleteId) return;
    const target = files.find((f) => f.id === pendingDeleteId);
    const remaining = files.filter((f) => f.id !== pendingDeleteId);
    setFiles(remaining);
    if (activeFileId === pendingDeleteId) {
      setActiveFileId(remaining.length > 0 ? remaining[0].id : null);
      setSelectedRows(new Set());
      setSortState({ colIndex: null, direction: 'asc' });
      setRowFilter('');
    }
    setPendingDeleteId(null);
    if (target) showToast(`Deleted ${target.name}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <TopBar
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
        onOpenNewCsv={() => setNewModalOpen(true)}
        onOpenImportCsv={() => setImportModalOpen(true)}
        onOpenExportCsv={handleOpenExport}
      />

      <div className="flex-1 grid grid-cols-1 md:grid-cols-12">
        <FileSidebar
          files={files}
          activeFileId={activeFileId}
          fileFilter={fileFilter}
          onFileFilterChange={setFileFilter}
          onSelectFile={handleSelectFile}
          onRequestDeleteFile={(id) => setPendingDeleteId(id)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="col-span-1 md:col-span-8 lg:col-span-9 flex flex-col bg-light-surface pb-24">
          {activeFile ? (
            <>
              {/* Active File Header Bar */}
              <section className="flex flex-wrap items-center justify-between gap-gutter-md px-gutter-xl py-gutter-lg bg-light-surface-container-lowest border-b border-light-outline-variant">
                <div className="flex flex-wrap items-center gap-gutter-md">
                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-headline-md text-light-primary"
                      aria-hidden="true"
                    >
                      description
                    </span>
                    <h1 className="font-mono text-headline-md font-semibold text-light-on-surface">
                      {activeFile.name}
                    </h1>
                  </div>

                  {activeFile.saved ? (
                    <span
                      role="status"
                      className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-success-container text-on-success-container"
                    >
                      <span className="font-label text-label-sm">Saved</span>
                    </span>
                  ) : (
                    <span
                      role="status"
                      className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-sm bg-warning-container text-on-warning-container"
                    >
                      <span className="font-label text-label-sm">Unsaved edits</span>
                    </span>
                  )}

                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {activeFile.rows.length} {activeFile.rows.length === 1 ? 'row' : 'rows'} ×{' '}
                    {activeFile.headers.length}{' '}
                    {activeFile.headers.length === 1 ? 'col' : 'cols'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {/* View Mode Toggle: Grid vs Raw CSV */}
                  <div
                    className="inline-flex rounded bg-light-surface-container p-gutter-xs border border-light-outline-variant"
                    role="tablist"
                    aria-label="Editor view mode"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === 'grid'}
                      onClick={() => setViewMode('grid')}
                      className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm font-label text-label-lg cursor-pointer transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                        viewMode === 'grid'
                          ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        grid_on
                      </span>
                      <span>Grid</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === 'raw'}
                      onClick={() => setViewMode('raw')}
                      className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-sm font-label text-label-lg cursor-pointer transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                        viewMode === 'raw'
                          ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        code
                      </span>
                      <span>Raw CSV</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveFile}
                    className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      save
                    </span>
                    <span className="font-label text-label-lg">Save File</span>
                  </button>
                </div>
              </section>

              {viewMode === 'grid' ? (
                <>
                  {/* Editing Toolbar */}
                  <section className="flex flex-wrap items-center justify-between gap-gutter-md px-gutter-xl py-gutter-md bg-light-surface-container-low border-b border-light-outline-variant">
                    <div className="flex flex-wrap items-center gap-gutter-sm flex-1">
                      <label className="relative flex items-center w-full sm:w-72">
                        <span className="sr-only font-label text-label-lg">Filter rows</span>
                        <span
                          className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 pointer-events-none"
                          aria-hidden="true"
                        >
                          filter_list
                        </span>
                        <input
                          type="search"
                          value={rowFilter}
                          onChange={(e) => setRowFilter(e.target.value)}
                          placeholder="Filter rows across columns..."
                          className="w-full pl-9 pr-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={handleAddRow}
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          playlist_add
                        </span>
                        <span className="font-label text-label-lg">Add Row</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAddColumn}
                        className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          view_column
                        </span>
                        <span className="font-label text-label-lg">Add Column</span>
                      </button>

                      <button
                        type="button"
                        disabled={selectedRows.size === 0}
                        onClick={handleDeleteSelectedRows}
                        className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                          selectedRows.size > 0
                            ? 'bg-light-error text-light-on-error hover:opacity-90 cursor-pointer'
                            : 'bg-light-surface-container-high text-light-on-surface-variant cursor-not-allowed'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          delete_sweep
                        </span>
                        <span className="font-label text-label-lg tabular-nums">
                          {selectedRows.size > 0
                            ? `Delete (${selectedRows.size})`
                            : 'Delete Selected'}
                        </span>
                      </button>
                    </div>
                  </section>

                  <SpreadsheetTable
                    file={activeFile}
                    rowFilter={rowFilter}
                    selectedRows={selectedRows}
                    sortState={sortState}
                    onSortColumn={handleSortColumn}
                    onToggleRow={handleToggleRow}
                    onToggleAllVisible={handleToggleAllVisible}
                    onUpdateCell={handleUpdateCell}
                    onClearFilter={() => setRowFilter('')}
                  />
                </>
              ) : (
                <RawCsvEditor file={activeFile} onApplyRaw={handleApplyRaw} />
              )}
            </>
          ) : (
            /* Empty Workspace State */
            <section className="flex-1 flex flex-col items-center justify-center gap-gutter-lg p-section text-center">
              <div className="flex items-center justify-center w-14 h-14 rounded-md bg-light-surface-container text-light-on-surface-variant">
                <span className="material-symbols-outlined text-display-lg" aria-hidden="true">
                  draft
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs max-w-md">
                <h1 className="font-headline text-headline-md text-light-on-surface">
                  No CSV file open
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Create a blank CSV file with custom columns or import an existing .csv file from
                  your computer.
                </p>
              </div>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setNewModalOpen(true)}
                  className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
                >
                  Create New CSV
                </button>
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="px-gutter-lg py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg cursor-pointer transition-colors duration-state-change"
                >
                  Import CSV
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Modals */}
      <NewCsvModal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        onCreate={handleCreateCsv}
      />

      <ImportCsvModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImportCsv}
      />

      <ExportCsvModal
        open={exportModalOpen}
        file={activeFile}
        onClose={() => setExportModalOpen(false)}
        onNotify={showToast}
      />

      <DeleteFileModal
        open={pendingDeleteId !== null}
        file={pendingDeleteFile}
        onClose={() => setPendingDeleteId(null)}
        onConfirmDelete={handleConfirmDeleteFile}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-gutter-sm px-gutter-lg py-gutter-md rounded bg-light-inverse-surface text-light-inverse-on-surface shadow-lg"
        >
          <span
            className="material-symbols-outlined text-title-md text-light-inverse-primary"
            aria-hidden="true"
          >
            check_circle
          </span>
          <span className="font-body text-body-sm">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
