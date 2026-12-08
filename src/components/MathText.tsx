import React from 'react';

interface MathTextProps {
  text?: string | null;
  className?: string;
}

const LATEX_SYMBOLS: Array<[RegExp, string]> = [
  [/\\dfrac\b/g, '\\frac'],
  [/\\text\{([^}]*)\}/g, '$1'],
  [/\\mathrm\{([^}]*)\}/g, '$1'],
  [/\\operatorname\{([^}]*)\}/g, '$1'],
  [/\\mathbf\{([^}]*)\}/g, '$1'],
  [/\\boxed\{([^}]*)\}/g, '$1'],
  [/\\left\b|\\right\b/g, ''],
  [/\\displaystyle\b|\\textstyle\b/g, ''],
  [/\\color\{[^}]*\}\{([^}]*)\}/g, '$1'],
  [/\\cdots\b/g, '⋯'],
  [/\\ldots\b/g, '…'],
  [/\\%/g, '%'],
  [/\\ /g, ' '],
  [/\\times\b/g, '×'],
  [/\\div\b/g, '÷'],
  [/\\pm\b/g, '±'],
  [/\\mp\b/g, '∓'],
  [/\\cdot\b/g, '·'],
  [/\\leq\b|\\le\b/g, '≤'],
  [/\\geq\b|\\ge\b/g, '≥'],
  [/\\neq\b|\\ne\b/g, '≠'],
  [/\\approx\b/g, '≈'],
  [/\\equiv\b/g, '≡'],
  [/\\pi\b/g, 'π'],
  [/\\alpha\b/g, 'α'],
  [/\\beta\b/g, 'β'],
  [/\\gamma\b/g, 'γ'],
  [/\\theta\b/g, 'θ'],
  [/\\degree\b|\^\\circ/g, '°'],
  [/\\circ\b/g, '°'],
  [/\\angle\b/g, '∠'],
  [/\\therefore\b/g, '∴'],
  [/\\because\b/g, '∵'],
  [/\\triangle\b/g, '△'],
  [/\\degree\b|\\circ\b/g, '°'],
  [/\\perp\b/g, '⊥'],
  [/\\parallel\b/g, '∥'],
  [/\\cup\b/g, '∪'],
  [/\\cap\b/g, '∩'],
  [/\\notin\b/g, '∉'],
  [/\\in\b/g, '∈'],
  [/\\subset\b/g, '⊂'],
  [/\\subseteq\b/g, '⊆'],
  [/\\infty\b/g, '∞'],
  [/\\sum\b/g, '∑'],
  [/\\Rightarrow\b/g, '⇒'],
  [/\\rightarrow\b|\\to\b/g, '→'],
  [/\\leftrightarrow\b/g, '↔'],
  [/\\quad/g, '  '],
  [/\\,/g, ' '],
];

function extractBraceGroup(src: string, startIdx: number): { content: string; endIdx: number } | null {
  if (src[startIdx] !== '{') return null;
  let depth = 0;
  for (let i = startIdx; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: src.slice(startIdx + 1, i), endIdx: i + 1 };
      }
    }
  }
  return null;
}

function replaceLatexSymbols(raw: string): string {
  let out = raw
    .replace(/\\\\/g, '\\')
    .replace(/\\begin\{(?:aligned|align\*?|array)\}(?:\{[^}]*\})?/g, '')
    .replace(/\\end\{(?:aligned|align\*?|array)\}/g, '')
    .replace(/&/g, '');
  for (const [pattern, replacement] of LATEX_SYMBOLS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function renderMathExpression(expr: string, keyPrefix: string): React.ReactNode[] {
  const clean = replaceLatexSymbols(expr);
  const nodes: React.ReactNode[] = [];
  let i = 0;
  let textBuf = '';

  const flushText = () => {
    if (textBuf) {
      nodes.push(<React.Fragment key={`${keyPrefix}-t-${nodes.length}`}>{textBuf}</React.Fragment>);
      textBuf = '';
    }
  };

  while (i < clean.length) {
    if (clean.startsWith('\\frac', i)) {
      let j = i + 5;
      while (j < clean.length && clean[j] === ' ') j++;
      const numGrp = extractBraceGroup(clean, j);
      if (numGrp) {
        let k = numGrp.endIdx;
        while (k < clean.length && clean[k] === ' ') k++;
        const denGrp = extractBraceGroup(clean, k);
        if (denGrp) {
          flushText();
          nodes.push(
            <span
              key={`${keyPrefix}-f-${nodes.length}`}
              className="inline-flex flex-col items-center align-middle mx-0.5 px-0.5 text-[0.86em] leading-tight"
            >
              <span className="border-b border-current px-1 pb-0.5">
                {renderMathExpression(numGrp.content, `${keyPrefix}-n-${nodes.length}`)}
              </span>
              <span className="px-1 pt-0.5">
                {renderMathExpression(denGrp.content, `${keyPrefix}-d-${nodes.length}`)}
              </span>
            </span>
          );
          i = denGrp.endIdx;
          continue;
        }
      }
    }

    if (clean.startsWith('\\sqrt', i)) {
      let j = i + 5;
      let rootDegree: string | null = null;
      if (clean[j] === '[') {
        const closeBracket = clean.indexOf(']', j + 1);
        if (closeBracket !== -1) {
          rootDegree = clean.slice(j + 1, closeBracket);
          j = closeBracket + 1;
        }
      }
      while (j < clean.length && clean[j] === ' ') j++;
      const radGrp = extractBraceGroup(clean, j);
      if (radGrp) {
        flushText();
        nodes.push(
          <span key={`${keyPrefix}-r-${nodes.length}`} className="inline-flex items-baseline mx-0.5">
            {rootDegree && <sup className="text-[0.65em] mr-0.5">{rootDegree}</sup>}
            <span className="font-bold">√</span>
            <span className="border-t border-current px-0.5">
              {renderMathExpression(radGrp.content, `${keyPrefix}-rad-${nodes.length}`)}
            </span>
          </span>
        );
        i = radGrp.endIdx;
        continue;
      }
    }

    if (clean[i] === '^' && i + 1 < clean.length) {
      const grp = extractBraceGroup(clean, i + 1);
      if (grp) {
        flushText();
        nodes.push(
          <sup key={`${keyPrefix}-sup-${nodes.length}`} className="text-[0.75em] leading-none">
            {renderMathExpression(grp.content, `${keyPrefix}-s-${nodes.length}`)}
          </sup>
        );
        i = grp.endIdx;
        continue;
      }
      const nextChar = clean[i + 1];
      if (/[A-Za-z0-9n+-]/.test(nextChar)) {
        flushText();
        nodes.push(
          <sup key={`${keyPrefix}-supc-${nodes.length}`} className="text-[0.75em] leading-none">
            {nextChar}
          </sup>
        );
        i += 2;
        continue;
      }
    }

    if (clean[i] === '_' && i + 1 < clean.length) {
      const grp = extractBraceGroup(clean, i + 1);
      if (grp) {
        flushText();
        nodes.push(
          <sub key={`${keyPrefix}-sub-${nodes.length}`} className="text-[0.75em] leading-none">
            {renderMathExpression(grp.content, `${keyPrefix}-sb-${nodes.length}`)}
          </sub>
        );
        i = grp.endIdx;
        continue;
      }
      const nextChar = clean[i + 1];
      if (/[A-Za-z0-9]/.test(nextChar)) {
        flushText();
        nodes.push(
          <sub key={`${keyPrefix}-subc-${nodes.length}`} className="text-[0.75em] leading-none">
            {nextChar}
          </sub>
        );
        i += 2;
        continue;
      }
    }

    textBuf += clean[i];
    i++;
  }

  flushText();
  return nodes;
}

/**
 * Merender teks biasa bersama notasi matematika inline `$...$` (pecahan, akar, pangkat, indeks, dan simbol Yunani/geometri).
 * Tidak menafsirkan penulisan nominal uang tunggal.
 */
export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  if (!text) return null;
  const str = String(text);
  const parts: React.ReactNode[] = [];
  const pattern = /\$([^$]+)\$|\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
  let cursor = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(str)) !== null) {
    if (match.index > cursor) {
      parts.push(<React.Fragment key={\`plain-\${cursor}\`}>{str.slice(cursor, match.index)}</React.Fragment>);
    }
    const expression = match[1] ?? match[2] ?? match[3] ?? '';
    parts.push(
      <span key={\`math-\${match.index}\`} className="font-serif tracking-wide">
        {renderMathExpression(expression, \`m-\${match.index}\`)}
      </span>
    );
    cursor = match.index + match[0].length;
  }
  if (cursor < str.length) {
    parts.push(<React.Fragment key={\`tail-\${cursor}\`}>{str.slice(cursor)}</React.Fragment>);
  }

  if (parts.length === 0) {
    const hasRawMath = /\\(?:frac|dfrac|sqrt|times|div|cdot|text|mathrm|leq|geq|neq|pi|theta|begin|end)\b|[A-Za-z0-9]\s*[\^_]\s*[{A-Za-z0-9]/.test(str);
    if (!hasRawMath) return className ? <span className={className}>{str}</span> : <>{str}</>;
    parts.push(
      <span key="raw-math" className="font-serif tracking-wide">
        {renderMathExpression(str, 'raw')}
      </span>
    );
  }
  return className ? <span className={className}>{parts}</span> : <>{parts}</>;
};
