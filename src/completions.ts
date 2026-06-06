import * as monaco from "monaco-editor";

// 현재 편집 중인 파일 베이스명(rafc 컴포넌트명 등에 사용). App이 스니펫 바뀔 때 갱신.
let activeBase = "Component";
export function setActiveFile(base: string) {
  activeBase = base || "Component";
}

const AsSnippet = monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet;
const SnippetKind = monaco.languages.CompletionItemKind.Snippet;

interface SnipDef {
  label: string;
  detail: string;
  /** activeBase(C)를 받아 snippet insertText 생성 */
  body: (C: string) => string;
}

const JS_TS_SNIPPETS: SnipDef[] = [
  {
    label: "rafc",
    detail: "React arrow function component (파일명 기반)",
    body: (C) =>
      `import React from "react";\n\n` +
      `const ${C} = () => {\n` +
      `  return \${1:<div>${C}</div>};\n` +
      `};\n\n` +
      `export default ${C};`,
  },
  {
    label: "rfc",
    detail: "React function component (파일명 기반)",
    body: (C) =>
      `import React from "react";\n\n` +
      `function ${C}() {\n` +
      `  return \${1:<div>${C}</div>};\n` +
      `}\n\n` +
      `export default ${C};`,
  },
  {
    label: "useState",
    detail: "useState 훅",
    body: () => `const [\${1:state}, set\${2:State}] = useState(\${3});`,
  },
  {
    label: "clg",
    detail: "console.log",
    body: () => `console.log(\${1});`,
  },
  {
    label: "imr",
    detail: 'import React from "react";',
    body: () => `import React from "react";`,
  },
];

const HTML_SNIPPETS: SnipDef[] = [
  {
    label: "!",
    detail: "HTML5 보일러플레이트",
    body: () =>
      `<!DOCTYPE html>\n` +
      `<html lang="en">\n` +
      `<head>\n` +
      `  <meta charset="UTF-8" />\n` +
      `  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n` +
      `  <title>\${1:Document}</title>\n` +
      `</head>\n` +
      `<body>\n` +
      `  \${2}\n` +
      `</body>\n` +
      `</html>`,
  },
];

function wordRange(model: monaco.editor.ITextModel, position: monaco.Position) {
  const word = model.getWordUntilPosition(position);
  return new monaco.Range(
    position.lineNumber,
    word.startColumn,
    position.lineNumber,
    word.endColumn,
  );
}

/** "!" 같은 비단어 트리거는 단어 범위가 안 잡히므로 직전 "!" 문자를 포함해 치환 범위를 잡는다. */
function bangRange(model: monaco.editor.ITextModel, position: monaco.Position) {
  const line = model.getLineContent(position.lineNumber);
  const before = line.slice(0, position.column - 1);
  if (before.endsWith("!")) {
    return new monaco.Range(
      position.lineNumber,
      position.column - 1,
      position.lineNumber,
      position.column,
    );
  }
  return wordRange(model, position);
}

let registered = false;

export function registerSnippets() {
  if (registered) return;
  registered = true;

  for (const language of ["javascript", "typescript"]) {
    monaco.languages.registerCompletionItemProvider(language, {
      provideCompletionItems(model, position) {
        const range = wordRange(model, position);
        const C = activeBase;
        return {
          suggestions: JS_TS_SNIPPETS.map((s) => ({
            label: s.label,
            kind: SnippetKind,
            detail: s.detail,
            insertText: s.body(C),
            insertTextRules: AsSnippet,
            range,
          })),
        };
      },
    });
  }

  monaco.languages.registerCompletionItemProvider("html", {
    triggerCharacters: ["!"],
    provideCompletionItems(model, position) {
      const range = bangRange(model, position);
      return {
        suggestions: HTML_SNIPPETS.map((s) => ({
          label: s.label,
          kind: SnippetKind,
          detail: s.detail,
          insertText: s.body(""),
          insertTextRules: AsSnippet,
          filterText: "!",
          sortText: "0",
          range,
        })),
      };
    },
  });
}
