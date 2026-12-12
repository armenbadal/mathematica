import katex from 'katex';
import 'katex/dist/katex.min.css';

const mathPattern = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;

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
    const before = text.slice(0, match.index);
    const after = text.slice(match.index + match[0].length);
    const isStandaloneDisplay =
      display && before.trim() === '' && after.trim() === '';
    const host = document.createElement(isStandaloneDisplay ? 'div' : 'span');
    host.className =
      display && isStandaloneDisplay ? 'math-display' : 'math-inline';

    try {
      katex.render(source.trim(), host, {
        displayMode: isStandaloneDisplay,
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
