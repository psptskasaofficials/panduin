import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { normalizeLatex, splitMathSegments } from '../../src/lib/mathText.mjs';

test('parses inline and display TeX delimiters without swallowing surrounding prose', () => {
  const parts = splitMathSegments('Rina memiliki pita $\\frac{1}{2}$ meter. $$x^2 + y^2 = z^2$$');
  assert.deepEqual(parts.map((part) => part.type), ['text', 'math', 'text', 'math']);
  assert.equal(parts[1].value, '\\frac{1}{2}');
  assert.equal(parts[1].display, false);
  assert.equal(parts[3].display, true);
});

test('supports parenthesized and bracketed TeX delimiters', () => {
  const parts = splitMathSegments('Nilai \\(\\sqrt{49}\\) dan \\[\\frac{3}{4}\\].');
  assert.deepEqual(parts.filter((part) => part.type === 'math').map((part) => part.display), [false, true]);
});

test('normalizes double-escaped TeX commands from imported question rows', () => {
  assert.equal(normalizeLatex(String.raw\`\\\\frac{1}{2}\`), String.raw\`\\frac{1}{2}\`);
  const parts = splitMathSegments(String.raw\`Rina mempunyai pita sepanjang $24\\\\text{ cm}$.\`);
  assert.equal(parts.find((part) => part.type === 'math').value, String.raw\`24\\text{ cm}\`);
});

test('recovers unfinished trailing TeX but does not treat currency as math', () => {
  const formula = splitMathSegments(String.raw\`Rina mempunyai pita sepanjang $24\\\\\`);
  assert.equal(formula.at(-1).type, 'math');
  assert.equal(formula.at(-1).value, '24');
  assert.deepEqual(splitMathSegments('Harga barang $24').map((part) => part.type), ['text']);
});

test('KaTeX renders common school mathematics and aligned equations', () => {
  const expressions = [
    String.raw\`24\\text{ cm}\`,
    String.raw\`\\frac{3}{4}\`,
    String.raw\`\\sqrt{49}\`,
    String.raw\`x^2 + y_1\`,
    String.raw\`\\begin{aligned}2x + 3 &= 7 \\\\ 2x &= 4\\end{aligned}\`,
  ];
  for (const expression of expressions) {
    const html = katex.renderToString(expression, { throwOnError: true, trust: false });
    assert.match(html, /class="katex/);
    assert.doesNotMatch(html, /\\\\(?:frac|sqrt|text|begin|end)/);
  }
});
