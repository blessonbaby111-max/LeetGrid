# CSV Import Documentation

## 1. Supported CSV Formats

The CSV importer ([csvImport.js](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/utils/csvImport.js)) accepts `.csv` / `text/csv` files with UTF-8 (including optional UTF-8 BOM), Windows (`\r\n`), Unix (`\n`), or Mac (`\r`) line endings, and blank lines.

### Supported Column Layouts
- **Column 1 (Required)**: LeetCode username (`neal_wu`) or profile URL (`https://leetcode.com/u/neal_wu` or `https://leetcode.com/u/neal_wu/`)
- **Column 2 (Optional)**: Student display title (truncated to 50 characters, matching backend `validateUsers()`)
- **Extra Columns (3+)**: Ignored safely, with a badge notice in the preview table.

### Quoted Fields & Special Characters
- Fields containing commas, quotes, or spaces are parsed per RFC 4180:
  ```csv
  username,display_name
  "https://leetcode.com/u/alice_01","Doe, Alice"
  "neal_wu","Neal ""Legend"" Wu"
  lee215
  ```
- When applied to the textarea or group editor, `Doe, Alice` becomes `alice_01,Doe, Alice`, which backend `validateUsers()` splits using `explode(",", $user, 2)` so the comma inside the display title is preserved intact.

---

## 2. Import Workflow & Preview

1. Faculty clicks **Import from CSV** (on [Home.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Home/Home.jsx) when creating a group, or inside the **Edit Group** panel on [Dashboard.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/pages/Dashboard/Dashboard.jsx)).
2. `FileReader` reads the file locally in the browser and passes text to `buildCsvPreview()`.
3. [CsvImportPreview.jsx](file:///c:/Users/bless/Desktop/leetcode-monitor/leetcode-monitor/frontend/src/components/CsvImportPreview/CsvImportPreview.jsx) displays:
   - Total valid vs invalid entry counts and the `50`-student limit indicator.
   - An interactive **"Skip first row as CSV header"** checkbox whenever row 1 matches common header names (`username`, `leetcode_url`, `profile_url`, etc.) — allowing faculty to include row 1 if it was actually a student handle.
   - A scrollable row-by-row table showing Row #, parsed Username, Display Title, and Valid/Error status.
4. Faculty reviews and clicks **Load Valid Entries** (or **Append Valid** / **Replace List** when entries already exist).
5. Manual textarea editing continues to support all existing line formats (`username`, `username,title`, `https://leetcode.com/u/username`, `https://leetcode.com/u/username,title`).

---

## 3. Validation Rules & Error Handling

- **Username Extraction & Regex**: Extracts `<handle>` from `leetcode.com/u/<handle>/` if present; validates against `/^[A-Za-z0-9_-]{3,20}$/`.
- **Error Conditions Displayed**:
  - Empty Column 1 → `"Missing LeetCode username or profile URL."`
  - Invalid username characters/length → `"Invalid LeetCode username \"...\". Must be 3-20 characters (letters, numbers, _, -)."`
  - Unclosed quote in CSV → Warning banner alerting faculty to inspect parsed rows.
  - Exceeding `50` valid entries (or `existingCount + validCount > 50` when appending) → Disables the affected apply action with a clear limit message.
- **No Duplicate Detection**: Preserved per project rules; duplicate usernames in a CSV are neither blocked nor silently discarded.
