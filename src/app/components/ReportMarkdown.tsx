import { Fragment, type ReactNode } from "react";

// Renders the Markdown subset the server reports use (ops_reports in the backend):
// headings, pipe tables, paragraphs, and inline `code`, **bold** and _italic_.
// Builds React elements only; no HTML from the report is injected.

function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`)/).flatMap((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 1) {
      return [<code key={i} className="rounded bg-gray-100 dark:bg-gray-800 px-1 py-0.5 text-[0.85em]">{part.slice(1, -1)}</code>];
    }
    return part.split(/(\*\*[^*]+\*\*|(?<![A-Za-z0-9])_[^_]+_(?![A-Za-z0-9]))/).map((piece, j) => {
      if (piece.startsWith("**") && piece.endsWith("**") && piece.length > 4) return <strong key={`${i}-${j}`}>{piece.slice(2, -2)}</strong>;
      if (piece.startsWith("_") && piece.endsWith("_") && piece.length > 2) return <em key={`${i}-${j}`}>{piece.slice(1, -1)}</em>;
      return <Fragment key={`${i}-${j}`}>{piece}</Fragment>;
    });
  });
}

function cells(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(cell => cell.trim());
}

function Table({ lines }: { lines: string[] }) {
  const [head, separator, ...body] = lines;
  const right = separator && /^\|?\s*:?-+/.test(separator) ? cells(separator).map(cell => cell.endsWith(":")) : [];
  const rows = separator && /^[\s|:-]+$/.test(separator) ? body : lines.slice(1);
  const align = (i: number) => (right[i] ? "text-right tabular-nums" : "text-left");
  return <div className="my-3 overflow-x-auto">
    <table className="w-full text-xs border-collapse">
      <thead><tr>{cells(head).map((cell, i) => <th key={i} className={`border-b border-gray-300 dark:border-gray-700 px-2 py-1.5 font-semibold whitespace-nowrap ${align(i)}`}>{inline(cell)}</th>)}</tr></thead>
      <tbody>{rows.map((row, r) => <tr key={r} className="border-b border-gray-100 dark:border-gray-800">
        {cells(row).map((cell, i) => <td key={i} className={`px-2 py-1 ${i === 0 ? "whitespace-nowrap" : ""} ${align(i)}`}>{inline(cell)}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}

export default function ReportMarkdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line);
    if (heading) {
      const size = ["text-xl", "text-lg mt-6", "text-base mt-4", "text-sm mt-3"][heading[1].length - 1];
      blocks.push(<p key={i} role="heading" aria-level={heading[1].length} className={`font-semibold ${size}`}>{inline(heading[2])}</p>);
      i++;
      continue;
    }
    if (line.trimStart().startsWith("|")) {
      const start = i;
      while (i < lines.length && lines[i].trimStart().startsWith("|")) i++;
      blocks.push(<Table key={start} lines={lines.slice(start, i)} />);
      continue;
    }
    const start = i;
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\s*\|)/.test(lines[i])) i++;
    // Report lines are meant as lines, so keep their breaks.
    const body = lines.slice(start, i).map((text, n) => {
      const italic = /^_.*_$/.test(text.trim()) && text.trim().length > 2;
      return <Fragment key={n}>{n > 0 && <br />}{italic ? <em>{inline(text.trim().slice(1, -1))}</em> : inline(text)}</Fragment>;
    });
    blocks.push(<p key={start} className="my-2 text-sm text-gray-700 dark:text-gray-300">{body}</p>);
  }
  return <div className="space-y-1">{blocks}</div>;
}
