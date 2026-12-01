import React, { useEffect, useState } from 'react';
import { CsvFile } from '../types/csv';
import { toCsvString } from '../utils/csvParser';

interface RawCsvEditorProps {
  file: CsvFile;
  onApplyRaw: (rawText: string) => void;
}

export const RawCsvEditor: React.FC<RawCsvEditorProps> = ({ file, onApplyRaw }) => {
  const [rawText, setRawText] = useState(() => toCsvString(file));

  useEffect(() => {
    setRawText(toCsvString(file));
  }, [file.id, file.headers, file.rows]);

  return (
    <section className="flex-1 flex flex-col gap-gutter-md p-gutter-xl">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Edit raw RFC-4180 comma-separated text directly. Changes sync back to the spreadsheet grid.
        </p>
        <button
          type="button"
          onClick={() => onApplyRaw(rawText)}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            sync
          </span>
          <span>Apply to Grid</span>
        </button>
      </div>
      <textarea
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        rows={18}
        spellCheck={false}
        aria-label="Raw CSV editor"
        className="w-full flex-1 min-h-[380px] p-gutter-lg rounded border border-light-outline-variant bg-light-surface-container-lowest font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus-visible:ring-2 focus-visible:ring-light-primary focus:outline-none"
      />
    </section>
  );
};
