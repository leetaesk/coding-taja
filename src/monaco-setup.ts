// Monaco를 CDN이 아니라 번들된 패키지에서 쓰도록 고정하고,
// Vite용 web worker를 직접 연결한다.
// 이 파일은 React 트리가 그려지기 전에 한 번 import 되어야 한다 (main.tsx 최상단).
import * as monaco from "monaco-editor";
import { loader } from "@monaco-editor/react";
import { registerSnippets } from "./completions";

import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import cssWorker from "monaco-editor/esm/vs/language/css/css.worker?worker";
import htmlWorker from "monaco-editor/esm/vs/language/html/html.worker?worker";
import tsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(self as any).MonacoEnvironment = {
  getWorker(_workerId: string, label: string) {
    switch (label) {
      case "json":
        return new jsonWorker();
      case "css":
      case "scss":
      case "less":
        return new cssWorker();
      case "html":
      case "handlebars":
      case "razor":
        return new htmlWorker();
      case "typescript":
      case "javascript":
        return new tsWorker();
      default:
        return new editorWorker();
    }
  },
};

// @monaco-editor/react가 CDN에서 monaco를 받지 않고 위 번들을 쓰게 한다.
loader.config({ monaco });

// ── 에러 표시 전부 OFF (진단 엔진은 TS/JS·JSON·CSS에만 존재) ──
const tsOff = {
  noSemanticValidation: true,
  noSyntaxValidation: true,
  noSuggestionDiagnostics: true,
};
monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions(tsOff);
monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions(tsOff);
monaco.languages.json.jsonDefaults.setDiagnosticsOptions({ validate: false });
monaco.languages.css.cssDefaults.setOptions({ validate: false });

// .tsx/.jsx 를 위해 JSX 파싱 허용 (진단은 어차피 꺼져 있음).
monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
  jsx: monaco.languages.typescript.JsxEmit.React,
  target: monaco.languages.typescript.ScriptTarget.ESNext,
  allowNonTsExtensions: true,
});

// 커스텀 스니펫 자동완성(!, rafc, clg, useState ...) 등록.
registerSnippets();

export {};
