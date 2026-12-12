import katex from 'katex';
import 'katex/dist/katex.min.css';

const mathPattern = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$|(\d+)\s*\/\s*(\d+)/g;

export function setMathText(element: HTMLElement, text: string): void {
  element.replaceChildren();
  appendMathText(element, text);
}

export function appendMathText(parent: HTMLElement, text: string): void {
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  mathPattern.lastIndex = 0;
  while ((match = mathPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.append(document.createTextNode(text.slice(lastIndex, match.index)));
    }

    const display = match[1] !== undefined;
    const source = display ? match[1] : match[2];
    const plainNumerator = match[3];
    const plainDenominator = match[4];
    if (plainNumerator !== undefined && plainDenominator !== undefined) {
      const host = document.createElement('span');
      host.className = 'math-inline';
      katex.render(`\\frac{${plainNumerator}}{${plainDenominator}}`, host, {
        throwOnError: false,
        strict: 'ignore',
      });
      parent.append(host);
      lastIndex = match.index + match[0].length;
      continue;
    }
    const host = document.createElement(display ? 'div' : 'span');
    host.className = display ? 'math-display' : 'math-inline';

    try {
      katex.render(source.trim(), host, {
        displayMode: display,
        throwOnError: false,
        strict: 'ignore',
      });
    } catch {
      host.textContent = source;
    }

    parent.append(host);
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parent.append(document.createTextNode(text.slice(lastIndex)));
  }

  if (lastIndex === 0 && text.length === 0) {
    parent.append(document.createTextNode(''));
  }
}
