import React, { useEffect, useRef, useState } from 'react';
import { CsvFile } from '../types/csv';
import { downloadCsvFile, toCsvString } from '../utils/csvParser';

interface DialogShellProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy: string;
  ariaDescribedBy?: string;
  role?: 'dialog' | 'alertdialog';
  maxWidthClass?: string;
  children: React.ReactNode;
}

const DialogShell: React.FC<DialogShellProps> = ({
  open,
  onClose,
  ariaLabelledBy,
  ariaDescribedBy,
  role = 'dialog',
  maxWidthClass = 'max-w-md',
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      role={role}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className={`m-auto w-[calc(100%-2rem)] ${maxWidthClass} rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant shadow-lg p-0`}
    >
      {children}
    </dialog>
  );
};

interface NewCsvModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (filename: string, headers: string[]) => void;
}

export const NewCsvModal: React.FC<NewCsvModalProps> = ({ open, onClose, onCreate }) => {
  const [filename, setFilename] = useState('');
  const [columns, setColumns] = useState('id, name, category, amount, status');

  useEffect(() => {
    if (open) {
      setFilename('');
      setColumns('id, name, category, amount, status');
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let cleanName = filename.trim() || 'untitled.csv';
    if (!cleanName.toLowerCase().endsWith('.csv')) cleanName += '.csv';
    const headers = columns
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onCreate(cleanName, headers.length ? headers : ['col_1', 'col_2']);
  };

  return (
    <DialogShell open={open} onClose={onClose} ariaLabelledBy="modal-new-title" maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit}>
        <header className="flex items-start justify-between gap-gutter-md px-gutter-xl pt-gutter-xl pb-gutter-md border-b border-light-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <h2 id="modal-new-title" className="font-headline text-headline-md text-light-on-surface">
              Create New CSV
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Creates a new CSV file in your Python workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex flex-col gap-gutter-lg px-gutter-xl py-gutter-lg">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">File name</span>
            <input
              type="text"
              required
              autoFocus
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="quarterly_report.csv"
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Column headers (comma-separated)
            </span>
            <input
              type="text"
              required
              value={columns}
              onChange={(e) => setColumns(e.target.value)}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </label>
        </div>

        <footer className="flex items-center justify-end gap-gutter-sm px-gutter-xl py-gutter-lg bg-light-surface-container-low border-t border-light-outline-variant rounded-b-md">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer"
          >
            Create CSV File
          </button>
        </footer>
      </form>
    </DialogShell>
  );
};

interface ImportCsvModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (filename: string, rawText: string) => void;
}

export const ImportCsvModal: React.FC<ImportCsvModalProps> = ({ open, onClose, onImport }) => {
  const [filename, setFilename] = useState('');
  const [rawText, setRawText] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (open) {
      setFilename('');
      setRawText('');
      setIsDragging(false);
    }
  }, [open]);

  const readSelectedFile = (file: File) => {
    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setRawText(typeof ev.target?.result === 'string' ? ev.target.result : '');
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let cleanName = filename.trim() || 'imported_data.csv';
    if (!cleanName.toLowerCase().endsWith('.csv')) cleanName += '.csv';
    const content = rawText.trim() || 'col_1,col_2\nvalue_1,value_2';
    onImport(cleanName, content);
  };

  return (
    <DialogShell open={open} onClose={onClose} ariaLabelledBy="modal-import-title" maxWidthClass="max-w-lg">
      <form onSubmit={handleSubmit}>
        <header className="flex items-start justify-between gap-gutter-md px-gutter-xl pt-gutter-xl pb-gutter-md border-b border-light-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <h2 id="modal-import-title" className="font-headline text-headline-md text-light-on-surface">
              Import CSV File
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Select a .csv file from disk or paste comma-separated data below.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex flex-col gap-gutter-lg px-gutter-xl py-gutter-lg">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) readSelectedFile(file);
            }}
            className={`flex flex-col items-center justify-center gap-gutter-sm p-gutter-xl rounded border-2 border-dashed cursor-pointer transition-colors duration-state-change ${
              isDragging
                ? 'border-light-primary bg-light-secondary-container/30'
                : 'border-light-outline-variant bg-light-surface-container-low hover:border-light-primary'
            }`}
          >
            <span className="material-symbols-outlined text-headline-lg text-light-primary" aria-hidden="true">
              upload_file
            </span>
            <span className="font-label text-label-lg text-light-on-surface">
              Choose a .csv file to open &amp; import
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              UTF-8 comma-separated values
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) readSelectedFile(file);
              }}
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Imported filename
            </span>
            <input
              type="text"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="imported_data.csv"
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-surface">
              Or paste CSV text
            </span>
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={'name,role,department\nElena Rostova,Data Engineer,Platform\nMarcus Vance,Analyst,Finance'}
              className="w-full px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </label>
        </div>

        <footer className="flex items-center justify-end gap-gutter-sm px-gutter-xl py-gutter-lg bg-light-surface-container-low border-t border-light-outline-variant rounded-b-md">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer"
          >
            Import &amp; Open
          </button>
        </footer>
      </form>
    </DialogShell>
  );
};

interface ExportCsvModalProps {
  open: boolean;
  file: CsvFile | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const ExportCsvModal: React.FC<ExportCsvModalProps> = ({
  open,
  file,
  onClose,
  onNotify,
}) => {
  const previewRef = useRef<HTMLTextAreaElement | null>(null);
  const csvOutput = file ? toCsvString(file) : '';

  const handleCopy = async () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(csvOutput);
        onNotify('CSV copied to clipboard');
        return;
      } catch {
        // Fallback below
      }
    }
    previewRef.current?.select();
    onNotify('Selected CSV output');
  };

  const handleDownload = () => {
    if (!file) return;
    downloadCsvFile(file.name, csvOutput);
    onNotify(`Downloaded ${file.name}`);
  };

  return (
    <DialogShell open={open} onClose={onClose} ariaLabelledBy="modal-export-title" maxWidthClass="max-w-lg">
      <header className="flex items-start justify-between gap-gutter-md px-gutter-xl pt-gutter-xl pb-gutter-md border-b border-light-outline-variant">
        <div className="flex flex-col gap-gutter-xs">
          <h2 id="modal-export-title" className="font-headline text-headline-md text-light-on-surface">
            Export CSV
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
            {file
              ? `${file.name} · ${file.rows.length} rows × ${file.headers.length} columns`
              : 'RFC-4180 formatted output ready to copy or save.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            close
          </span>
        </button>
      </header>

      <div className="flex flex-col gap-gutter-md px-gutter-xl py-gutter-lg">
        <textarea
          ref={previewRef}
          readOnly
          rows={10}
          value={csvOutput}
          aria-label="CSV export preview"
          className="w-full p-gutter-md rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
        />
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-gutter-sm px-gutter-xl py-gutter-lg bg-light-surface-container-low border-t border-light-outline-variant rounded-b-md">
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
        >
          Close
        </button>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            download
          </span>
          <span>Download .csv</span>
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            content_copy
          </span>
          <span>Copy CSV Output</span>
        </button>
      </footer>
    </DialogShell>
  );
};

interface DeleteFileModalProps {
  open: boolean;
  file: CsvFile | null;
  onClose: () => void;
  onConfirmDelete: () => void;
}

export const DeleteFileModal: React.FC<DeleteFileModalProps> = ({
  open,
  file,
  onClose,
  onConfirmDelete,
}) => {
  return (
    <DialogShell
      open={open}
      onClose={onClose}
      role="alertdialog"
      ariaLabelledBy="modal-delete-title"
      ariaDescribedBy="modal-delete-body"
      maxWidthClass="max-w-sm"
    >
      <header className="px-gutter-xl pt-gutter-xl pb-gutter-sm">
        <h2 id="modal-delete-title" className="font-headline text-headline-md text-light-on-surface">
          Delete CSV file?
        </h2>
      </header>
      <div id="modal-delete-body" className="px-gutter-xl pb-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Permanently delete{' '}
          <span className="font-mono text-mono-md text-light-on-surface">
            {file?.name ?? ''}
          </span>{' '}
          from the workspace? This cannot be undone.
        </p>
      </div>
      <footer className="flex items-center justify-end gap-gutter-sm px-gutter-xl py-gutter-lg bg-light-surface-container-low border-t border-light-outline-variant rounded-b-md">
        <button
          type="button"
          onClick={onClose}
          className="px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:bg-light-surface-container font-label text-label-lg cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirmDelete}
          className="px-gutter-lg py-gutter-sm rounded bg-light-error text-light-on-error hover:opacity-90 font-label text-label-lg cursor-pointer"
        >
          Delete File
        </button>
      </footer>
    </DialogShell>
  );
};
