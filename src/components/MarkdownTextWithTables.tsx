import React from "react";
import { MathText } from "./MathText";

type Block =
  | { type: "text"; value: string }
  | { type: "table"; headers: string[]; rows: string[][] };

const splitCells = (line: string): string[] => {
  const trimmed = line.trim().replace(/^\\|/, "").replace(/\\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim().replace(/\\\\\\|/g, "|"));
};

const isSeparator = (line: string): boolean => {
  const cells = splitCells(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
};

export function parseMarkdownTableBlocks(source: string): Block[] {
  const lines = source.replace(/\\r\\n?/g, "\\n").split("\\n");
  const blocks: Block[] = [];
  let textLines: string[] = [];
  const flushText = () => {
    if (textLines.length) blocks.push({ type: "text", value: textLines.join("\\n") });
    textLines = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    if (i + 1 < lines.length && lines[i].includes("|") && isSeparator(lines[i + 1])) {
      const headers = splitCells(lines[i]);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        const cells = splitCells(lines[i]);
        rows.push(Array.from({ length: headers.length }, (_, index) => cells[index] ?? ""));
        i += 1;
      }
      flushText();
      blocks.push({ type: "table", headers, rows });
      i -= 1;
    } else {
      textLines.push(lines[i]);
    }
  }
  flushText();
  return blocks;
}

export const MarkdownTextWithTables: React.FC<{ text: string; className?: string }> = ({ text, className = "" }) => {
  const blocks = parseMarkdownTableBlocks(text);
  const containsTable = blocks.some((block) => block.type === "table");
  if (!containsTable) {
    return <div className={className}><MathText text={text} /></div>;
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {blocks.map((block, index) => block.type === "text" ? (
        block.value.trim()
          ? <div key={index} className="whitespace-pre-wrap"><MathText text={block.value} /></div>
          : null
      ) : (
        <div key={index} className="overflow-x-auto rounded-lg border border-slate-300 bg-white">
          <table className="w-full min-w-max border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-100">
                {block.headers.map((header, cellIndex) => (
                  <th key={cellIndex} className="border border-slate-300 px-3 py-2 font-bold text-slate-800">
                    <MathText text={header} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className={rowIndex % 2 ? "bg-slate-50" : "bg-white"}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="border border-slate-200 px-3 py-2 text-slate-700">
                      <MathText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
};
