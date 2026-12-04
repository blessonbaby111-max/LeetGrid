const USERNAME_REGEX = /^[A-Za-z0-9_-]{3,20}$/;
const LEETCODE_URL_REGEX = /leetcode\.com\/u\/([^/]+)\/?/;

/**
 * Parse RFC 4180 CSV text into rows of string cells.
 * Supports CRLF/LF/CR line endings, quoted fields, escaped quotes (""), and commas inside quotes.
 */
export function parseCsvText(rawText) {
  const text = String(rawText || "").replace(/^\uFEFF/, "");
  const rows = [];
  let currentRow = [];
  let currentField = "";
  let inQuotes = false;
  let unclosedQuote = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
      continue;
    }

    if (char === '"') {
      if (currentField.trim() === "") {
        currentField = "";
        inQuotes = true;
      } else {
        currentField += char;
      }
    } else if (char === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (char === "\r" || char === "\n") {
      if (char === "\r" && nextChar === "\n") {
        i++;
      }
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim() !== "")) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += char;
    }
  }

  if (inQuotes) {
    unclosedQuote = true;
  }

  currentRow.push(currentField);
  if (currentRow.some((cell) => cell.trim() !== "")) {
    rows.push(currentRow);
  }

  return { rows, unclosedQuote };
}

/**
 * Extract a LeetCode username from either a raw handle or a leetcode.com/u/<username> URL.
 */
export function extractLeetCodeHandle(value) {
  const trimmed = String(value || "").trim();
  const match = trimmed.match(LEETCODE_URL_REGEX);
  return match ? match[1].trim() : trimmed;
}

/**
 * Detect whether the first CSV row looks like an unambiguous column header.
 */
export function looksLikeHeaderRow(row) {
  if (!Array.isArray(row) || row.length === 0) {
    return false;
  }
  const col1 = String(row[0] || "").trim();
  if (!col1 || LEETCODE_URL_REGEX.test(col1)) {
    return false;
  }
  const headerKeywords = /^(username|leetcode[\s_-]?(username|user|url|profile|id|handle)?|profile[\s_-]?(url|link)?|student[\s_-]?(id|handle|username)?|account|user)$/i;
  if (!headerKeywords.test(col1)) {
    return false;
  }
  if (row.length === 1) {
    return /^(username|leetcode[\s_-]?(username|url|profile)|profile[\s_-]?url)$/i.test(col1);
  }
  const col2 = String(row[1] || "").trim();
  return col2 === "" || /^(name|title|display[\s_-]?name|student[\s_-]?name|full[\s_-]?name|custom[\s_-]?name)$/i.test(col2);
}

/**
 * Parse and validate CSV rows into preview items compatible with backend validateUsers().
 */
export function buildCsvPreview(rawText, skipHeaderOverride = null) {
  const { rows, unclosedQuote } = parseCsvText(rawText);
  const headerDetected = looksLikeHeaderRow(rows[0]);
  const skipHeader = skipHeaderOverride !== null ? skipHeaderOverride : headerDetected;

  const entries = [];
  rows.forEach((row, index) => {
    if (index === 0 && skipHeader) {
      return;
    }

    const rawHandle = String(row[0] || "").trim();
    const rawTitle = row.length > 1 ? String(row[1] || "").trim() : "";
    const normalizedTitle = rawTitle.slice(0, 50);
    const extracted = extractLeetCodeHandle(rawHandle);

    let valid = true;
    let error = "";

    if (rawHandle === "") {
      valid = false;
      error = "Missing LeetCode username or profile URL.";
    } else if (!USERNAME_REGEX.test(extracted)) {
      valid = false;
      error = `Invalid LeetCode username "${extracted}". Must be 3-20 characters (letters, numbers, _, -).`;
    }

    const formattedLine = normalizedTitle ? `${extracted},${normalizedTitle}` : extracted;

    entries.push({
      rowNumber: index + 1,
      rawHandle,
      username: extracted,
      title: normalizedTitle,
      extraColumnsIgnored: row.length > 2,
      valid,
      error,
      formattedLine,
    });
  });

  return {
    totalRawRows: rows.length,
    headerDetected,
    skipHeader,
    headerRow: headerDetected ? rows[0] : null,
    unclosedQuote,
    entries,
    validEntries: entries.filter((e) => e.valid),
    invalidEntries: entries.filter((e) => !e.valid),
  };
}

/**
 * Helper to normalize a single manual/stored [username, title] pair to textarea line format.
 */
export function formatStudentLine(username, title = "") {
  const cleanUser = extractLeetCodeHandle(username);
  const cleanTitle = String(title || "").trim().slice(0, 50);
  return cleanTitle ? `${cleanUser},${cleanTitle}` : cleanUser;
}
