export type Lang =
  | "javascript"
  | "typescript"
  | "python"
  | "java"
  | "cpp"
  | "html"
  | "css";

export interface Snippet {
  id: string;
  /** 표시 파일명 (예: "Button.tsx") — 언어 추론 + rafc 컴포넌트명에 사용 */
  file: string;
  lang: Lang;
  /** 자동완성 팁 (예: "rafc + Tab") */
  hint: string;
  code: string;
}

/** \r\n / \r → \n, 줄 끝 공백 제거. 채점 기준 안정화. */
export function normalize(code: string): string {
  return code
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n+$/g, "");
}

const EXT_LANG: Record<string, Lang> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  java: "java",
  cpp: "cpp",
  cc: "cpp",
  html: "html",
  css: "css",
};

export function langOf(file: string): Lang {
  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  return EXT_LANG[ext] ?? "javascript";
}

/** 파일명 → 컴포넌트/식별자 베이스 (rafc 등에서 사용) */
export function baseName(file: string): string {
  const base = file.replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_]/g, "");
  return base || "Component";
}

type Raw = Omit<Snippet, "lang" | "code"> & { code: string };

const raw: Raw[] = [
  {
    id: "html-boilerplate",
    file: "index.html",
    hint: "! + Tab 으로 HTML5 통째 ✨",
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>탁탁</title>
</head>
<body>
  <h1>Hello, World</h1>
</body>
</html>`,
  },
  {
    id: "react-button",
    file: "Button.tsx",
    hint: "rafc + Tab → 컴포넌트 통째 ✨",
    code: `import React from "react";

const Button = () => {
  return <button className="btn">Click</button>;
};

export default Button;`,
  },
  {
    id: "react-hook",
    file: "useToggle.ts",
    hint: "useState + Tab",
    code: `import { useState } from "react";

function useToggle(initial: boolean) {
  const [value, setValue] = useState(initial);
  const toggle = () => setValue((prev) => !prev);
  return [value, toggle] as const;
}

export default useToggle;`,
  },
  {
    id: "js-arrays",
    file: "arrays.js",
    hint: "numbers. → map/filter/length · clg",
    code: `const numbers = [5, 3, 8, 1, 9, 2, 7];
const doubled = numbers.map((n) => n * 2);
const evens = doubled.filter((n) => n % 2 === 0);
let total = 0;
for (const value of evens) {
  total += value;
}
console.log("sum:", total);
console.log("count:", evens.length);`,
  },
  {
    id: "ts-users",
    file: "users.ts",
    hint: "users. / user. 멤버 자동완성",
    code: `interface User {
  id: number;
  name: string;
}

const users: User[] = [];
users.push({ id: 1, name: "Ada" });
users.push({ id: 2, name: "Linus" });
const names = users.map((user) => user.name);
console.log(names.join(", "));`,
  },
  {
    id: "py-fib",
    file: "fib.py",
    hint: "반복 토큰 단어 자동완성",
    code: `def fibonacci(count):
    result = []
    a, b = 0, 1
    for _ in range(count):
        result.append(a)
        a, b = b, a + b
    return result

print(fibonacci(10))`,
  },
];

export const SNIPPETS: Snippet[] = raw.map((s) => ({
  ...s,
  lang: langOf(s.file),
  code: normalize(s.code),
}));
