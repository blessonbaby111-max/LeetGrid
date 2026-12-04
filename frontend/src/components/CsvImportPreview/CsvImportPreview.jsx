import React from "react";

export default function CsvImportPreview({
  fileName,
  preview,
  existingCount = 0,
  maxUsers = 50,
  onToggleSkipHeader,
  onApply,
  onCancel,
}) {
  if (!preview) {
    return null;
  }

  const validCount = preview.validEntries.length;
  const invalidCount = preview.invalidEntries.length;
  const remainingCapacity = Math.max(0, maxUsers - existingCount);
  const exceedsReplaceLimit = validCount > maxUsers;
  const exceedsAppendLimit = existingCount > 0 && validCount > remainingCapacity;

  return (
    <div className="card bg-dark border-secondary mt-3 mb-3">
      <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <i className="fa-solid fa-file-csv text-info me-2"></i>
          <strong>CSV Import Preview</strong>
          {fileName ? <span className="text-secondary ms-2 small">({fileName})</span> : null}
        </div>
        <div className="d-flex flex-wrap gap-2 small">
          <span className="badge text-bg-success">{validCount} valid</span>
          {invalidCount > 0 ? (
            <span className="badge text-bg-danger">{invalidCount} invalid</span>
          ) : null}
          <span className="badge text-bg-secondary">Limit: {maxUsers}</span>
        </div>
      </div>

      <div className="card-body">
        {preview.unclosedQuote ? (
          <div className="alert alert-warning py-2 small">
            <i className="fa-solid fa-triangle-exclamation me-1"></i>
            Detected an unclosed quotation mark in the CSV file. Review the parsed rows carefully.
          </div>
        ) : null}

        {preview.headerDetected ? (
          <div className="form-check mb-3 small">
            <input
              className="form-check-input"
              type="checkbox"
              id="csvSkipHeaderToggle"
              checked={preview.skipHeader}
              onChange={(e) => onToggleSkipHeader(e.target.checked)}
            />
            <label className="form-check-label text-light" htmlFor="csvSkipHeaderToggle">
              Skip first row as CSV header ({preview.headerRow?.join(", ")})
            </label>
          </div>
        ) : null}

        {preview.entries.length === 0 ? (
          <div className="text-warning small">
            No student rows were found in this CSV file.
          </div>
        ) : (
          <div className="table-responsive" style={{ maxHeight: "240px", overflowY: "auto" }}>
            <table className="table table-dark table-sm table-hover align-middle mb-0 small">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Username</th>
                  <th>Display Title</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {preview.entries.map((entry) => (
                  <tr key={`${entry.rowNumber}-${entry.rawHandle}`}>
                    <td className="text-secondary">{entry.rowNumber}</td>
                    <td>
                      <code>{entry.username || entry.rawHandle || "—"}</code>
                    </td>
                    <td>{entry.title || <span className="text-secondary">—</span>}</td>
                    <td>
                      {entry.valid ? (
                        <span className="badge text-bg-success">
                          Valid{entry.extraColumnsIgnored ? " (extra cols ignored)" : ""}
                        </span>
                      ) : (
                        <span className="text-danger">{entry.error}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {exceedsReplaceLimit ? (
          <div className="alert alert-danger py-2 small mt-3 mb-0">
            This CSV contains {validCount} valid students, exceeding the maximum of {maxUsers} per monitoring group.
          </div>
        ) : null}

        {!exceedsReplaceLimit && exceedsAppendLimit ? (
          <div className="alert alert-warning py-2 small mt-3 mb-0">
            Appending {validCount} students to your existing {existingCount} would exceed the {maxUsers}-student limit (only {remainingCapacity} slots left). You can still replace the list or trim entries manually after loading.
          </div>
        ) : null}

        <div className="d-flex flex-wrap justify-content-end gap-2 mt-3">
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onCancel}>
            Cancel
          </button>
          {existingCount > 0 ? (
            <>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                disabled={validCount === 0 || exceedsAppendLimit}
                onClick={() => onApply(preview.validEntries, "append")}
              >
                Append {validCount} Valid
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={validCount === 0 || exceedsReplaceLimit}
                onClick={() => onApply(preview.validEntries, "replace")}
              >
                Replace List with {validCount} Valid
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={validCount === 0 || exceedsReplaceLimit}
              onClick={() => onApply(preview.validEntries, "replace")}
            >
              Load {validCount} Valid Entries
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
