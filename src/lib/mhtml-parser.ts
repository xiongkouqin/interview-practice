/**
 * MHTML Parser - parses .mhtml files saved by browsers.
 * MHTML is a multipart/related MIME document containing web page resources.
 */
import { decode as decodeQuotedPrintable } from "quoted-printable";

export interface MhtmlPart {
  contentType: string;
  contentLocation: string;
  contentEncoding: string;
  content: string; // decoded text content
}

/**
 * Parse an MHTML buffer into its constituent parts.
 */
export function parseMhtml(buffer: Buffer): MhtmlPart[] {
  const raw = buffer.toString("utf-8");
  const boundary = extractBoundary(raw);
  if (!boundary) {
    throw new Error("Could not find MIME boundary in MHTML file");
  }

  const parts = splitByBoundary(raw, boundary);
  return parts.map(parsePart).filter(Boolean) as MhtmlPart[];
}

/**
 * Extract the multipart boundary from the Content-Type header.
 */
function extractBoundary(raw: string): string | null {
  // Match boundary in headers (case-insensitive)
  const match = raw.match(/boundary\s*=\s*"?([^"\r\n;]+)"?/i);
  if (match) return match[1].trim();
  return null;
}

/**
 * Split the MHTML content by the multipart boundary.
 */
function splitByBoundary(raw: string, boundary: string): string[] {
  const delimiter = `--${boundary}`;
  const parts: string[] = [];
  let start = raw.indexOf(delimiter);
  if (start === -1) return parts;

  while (start !== -1) {
    const contentStart = raw.indexOf("\n", start) + 1;
    const nextDelimiter = raw.indexOf(delimiter, contentStart);
    const end = nextDelimiter !== -1 ? nextDelimiter : raw.length;
    parts.push(raw.slice(contentStart, end));
    start = nextDelimiter;
  }

  return parts;
}

/**
 * Parse a single MIME part, extracting headers and decoding content.
 */
function parsePart(rawPart: string): MhtmlPart | null {
  const headerEnd = rawPart.indexOf("\n\n");
  if (headerEnd === -1) return null;

  const headers = rawPart.slice(0, headerEnd);
  const body = rawPart.slice(headerEnd + 2);

  const contentType = extractHeader(headers, "content-type") || "";
  const contentLocation = extractHeader(headers, "content-location") || "";
  const contentEncoding =
    extractHeader(headers, "content-transfer-encoding") || "identity";

  let content: string;
  if (contentEncoding.toLowerCase().includes("quoted-printable")) {
    content = decodeQuotedPrintable(body);
  } else if (contentEncoding.toLowerCase().includes("base64")) {
    try {
      content = Buffer.from(body.trim(), "base64").toString("utf-8");
    } catch {
      content = body;
    }
  } else {
    content = body;
  }

  return { contentType, contentLocation, contentEncoding, content };
}

/**
 * Extract a header value from headers block (case-insensitive).
 */
function extractHeader(headers: string, name: string): string | null {
  const regex = new RegExp(`^${name}\\s*:\\s*(.+)$`, "im");
  const match = headers.match(regex);
  if (!match) return null;
  // Unfold continuation lines (lines starting with whitespace)
  return match[1].replace(/\s+/g, " ").trim();
}

/**
 * Find the HTML part from parsed MHTML parts.
 */
export function findHtmlPart(parts: MhtmlPart[]): MhtmlPart | null {
  return (
    parts.find(
      (p) =>
        p.contentType.toLowerCase().includes("text/html") && p.content.length > 100
    ) || null
  );
}
