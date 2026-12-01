import React from 'react';

interface TopBarProps {
  onToggleMobileSidebar: () => void;
  onOpenNewCsv: () => void;
  onOpenImportCsv: () => void;
  onOpenExportCsv: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  onToggleMobileSidebar,
  onOpenNewCsv,
  onOpenImportCsv,
  onOpenExportCsv,
}) => {
  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-gutter-md px-gutter-xl py-gutter-md bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="flex items-center gap-gutter-md shrink-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Toggle file sidebar"
          className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
            menu
          </span>
        </button>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <div className="flex items-center justify-center w-9 h-9 rounded bg-light-primary text-light-on-primary shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              table_view
            </span>
          </div>
          <span className="font-headline text-headline-md text-light-on-surface whitespace-nowrap">
            PySheet CSV
          </span>
          <span className="hidden sm:inline-flex items-center px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container text-light-on-surface-variant">
            <span className="font-mono text-mono-sm whitespace-nowrap">Python 3.12 · csv</span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <button
          type="button"
          onClick={onOpenNewCsv}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">New CSV</span>
        </button>

        <button
          type="button"
          onClick={onOpenImportCsv}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            upload_file
          </span>
          <span className="font-label text-label-lg">Import CSV</span>
        </button>

        <button
          type="button"
          onClick={onOpenExportCsv}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            download
          </span>
          <span className="font-label text-label-lg">Export CSV</span>
        </button>
      </div>
    </header>
  );
};
