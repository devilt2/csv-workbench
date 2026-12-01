import React from 'react';
import { CsvFile } from '../types/csv';

interface FileSidebarProps {
  files: CsvFile[];
  activeFileId: string | null;
  fileFilter: string;
  onFileFilterChange: (value: string) => void;
  onSelectFile: (id: string) => void;
  onRequestDeleteFile: (id: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const FileSidebar: React.FC<FileSidebarProps> = ({
  files,
  activeFileId,
  fileFilter,
  onFileFilterChange,
  onSelectFile,
  onRequestDeleteFile,
  mobileOpen,
  onCloseMobile,
}) => {
  const query = fileFilter.toLowerCase().trim();
  const filteredFiles = files.filter((f) => f.name.toLowerCase().includes(query));

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-col gap-gutter-md p-gutter-lg">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-sm text-light-on-surface">Workspace Files</h2>
          <span
            role="status"
            className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-high text-light-on-surface-variant tabular-nums"
          >
            <span className="font-mono text-mono-sm">
              {files.length} {files.length === 1 ? 'file' : 'files'}
            </span>
          </span>
        </div>

        <label className="relative flex items-center w-full">
          <span className="sr-only font-label text-label-lg">Filter CSV files</span>
          <span
            className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 pointer-events-none"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={fileFilter}
            onChange={(e) => onFileFilterChange(e.target.value)}
            placeholder="Find a CSV file..."
            className="w-full pl-9 pr-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change"
          />
        </label>

        <nav aria-label="CSV files list" className="flex flex-col gap-gutter-xs">
          {filteredFiles.length === 0 ? (
            <p className="px-gutter-md py-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant">
              {files.length === 0 ? 'No CSV files in workspace' : 'No files match your filter'}
            </p>
          ) : (
            filteredFiles.map((file) => {
              const isActive = file.id === activeFileId;
              return (
                <div
                  key={file.id}
                  className={`group flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded border transition-colors duration-state-change ${
                    isActive
                      ? 'bg-light-surface-container-lowest border-light-primary text-light-on-surface'
                      : 'bg-transparent border-transparent hover:bg-light-surface-container text-light-on-surface-variant'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectFile(file.id);
                      onCloseMobile();
                    }}
                    className="flex items-center gap-gutter-sm min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span
                      className={`material-symbols-outlined text-title-md shrink-0 ${
                        isActive ? 'text-light-primary' : 'text-light-on-surface-variant'
                      }`}
                      aria-hidden="true"
                    >
                      description
                    </span>
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="font-mono text-mono-sm truncate text-light-on-surface">
                        {file.name}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                        {file.rows.length} {file.rows.length === 1 ? 'row' : 'rows'} ·{' '}
                        {file.saved ? file.updatedAt : 'Unsaved'}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${file.name}`}
                    onClick={() => onRequestDeleteFile(file.id)}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container transition-colors duration-state-change cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              );
            })
          )}
        </nav>
      </div>

      <div className="p-gutter-lg border-t border-light-outline-variant bg-light-surface-container">
        <div className="flex items-center gap-gutter-sm text-light-on-surface-variant">
          <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
            folder_open
          </span>
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Python Working Directory
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface truncate">
              ./data/csv_workspace/
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="CSV Workspace Files"
        className="hidden md:flex md:col-span-4 lg:col-span-3 flex-col justify-between bg-light-surface-container-low border-r border-light-outline-variant min-h-[calc(100vh-61px)]"
      >
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            aria-hidden="true"
            onClick={onCloseMobile}
          />
          <aside
            aria-label="CSV Workspace Files"
            className="relative z-50 flex flex-col w-72 max-w-[85vw] h-full bg-light-surface-container-low border-r border-light-outline-variant shadow-lg overflow-y-auto"
          >
            <div className="flex items-center justify-between px-gutter-lg pt-gutter-lg pb-gutter-xs">
              <span className="font-headline text-title-md text-light-on-surface">
                PySheet CSV
              </span>
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={onCloseMobile}
                className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex-1">{sidebarContent}</div>
          </aside>
        </div>
      )}
    </>
  );
};
