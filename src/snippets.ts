export type Lang = "javascript" | "typescript" | "python" | "java" | "cpp";

export type Difficulty = "easy" | "medium" | "hard";

export interface Snippet {
  id: string;
  lang: Lang;
  difficulty: Difficulty;
  title: string;
  /** 목표 코드. 줄바꿈은 항상 \n. 채점 전에 normalize()로 한 번 더 정규화한다. */
  code: string;
}

/** \r\n / \r 를 \n 으로, 그리고 줄 끝 공백을 제거해 채점 기준을 안정화한다. */
export function normalize(code: string): string {
  return code
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n+$/g, "");
}

export const LANG_LABELS: Record<Lang, string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  java: "Java",
  cpp: "C++",
};

const raw: Snippet[] = [
  // ───────────── JavaScript ─────────────
  {
    id: "js-greet",
    lang: "javascript",
    difficulty: "easy",
    title: "인사 함수",
    code: `function greet(name) {
  console.log("Hello, " + name);
}`,
  },
  {
    id: "js-sum",
    lang: "javascript",
    difficulty: "easy",
    title: "배열 합계",
    code: `const sum = (arr) => arr.reduce((a, b) => a + b, 0);`,
  },
  {
    id: "js-fetch",
    lang: "javascript",
    difficulty: "medium",
    title: "비동기 fetch",
    code: `async function getUser(id) {
  const res = await fetch("/api/users/" + id);
  const user = await res.json();
  return user;
}`,
  },
  {
    id: "js-filter",
    lang: "javascript",
    difficulty: "medium",
    title: "짝수 필터",
    code: `const evens = numbers.filter((n) => n % 2 === 0);
console.log(evens.length);`,
  },
  {
    id: "js-class",
    lang: "javascript",
    difficulty: "hard",
    title: "카운터 클래스",
    code: `class Counter {
  constructor() {
    this.count = 0;
  }
  increment() {
    this.count += 1;
    return this.count;
  }
}`,
  },

  {
    id: "js-total",
    lang: "javascript",
    difficulty: "medium",
    title: "합계 계산 (반복 토큰)",
    code: `function calculateTotal(items) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.quantity;
  }
  return total;
}`,
  },
  {
    id: "js-debounce",
    lang: "javascript",
    difficulty: "hard",
    title: "디바운스",
    code: `function debounce(callback, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => callback(...args), delay);
  };
}`,
  },
  {
    id: "js-group",
    lang: "javascript",
    difficulty: "hard",
    title: "그룹핑 (반복 토큰)",
    code: `function groupBy(records, keyFn) {
  const groups = {};
  for (const record of records) {
    const key = keyFn(record);
    groups[key] = groups[key] || [];
    groups[key].push(record);
  }
  return groups;
}`,
  },

  // ───────────── TypeScript ─────────────
  {
    id: "ts-interface",
    lang: "typescript",
    difficulty: "easy",
    title: "User 인터페이스",
    code: `interface User {
  id: number;
  name: string;
  active: boolean;
}`,
  },
  {
    id: "ts-generic",
    lang: "typescript",
    difficulty: "medium",
    title: "제네릭 first",
    code: `function first<T>(arr: T[]): T | undefined {
  return arr[0];
}`,
  },
  {
    id: "ts-map",
    lang: "typescript",
    difficulty: "medium",
    title: "이름 매핑",
    code: `const names: string[] = users.map((u: User) => u.name);`,
  },
  {
    id: "ts-enum",
    lang: "typescript",
    difficulty: "hard",
    title: "상태 enum 처리",
    code: `enum Status {
  Active,
  Inactive,
}

function isActive(s: Status): boolean {
  return s === Status.Active;
}`,
  },

  {
    id: "ts-fetch",
    lang: "typescript",
    difficulty: "hard",
    title: "타입드 fetch (반복 토큰)",
    code: `async function fetchUser(userId: number): Promise<User> {
  const response = await fetch(\`/api/users/\${userId}\`);
  const result = await response.json();
  return result as User;
}`,
  },
  {
    id: "ts-result",
    lang: "typescript",
    difficulty: "medium",
    title: "Result 타입",
    code: `type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function unwrap<T>(result: Result<T>): T {
  if (result.ok) return result.value;
  throw new Error(result.error);
}`,
  },

  // ───────────── Python ─────────────
  {
    id: "py-greet",
    lang: "python",
    difficulty: "easy",
    title: "인사 함수",
    code: `def greet(name):
    print("Hello, " + name)`,
  },
  {
    id: "py-comp",
    lang: "python",
    difficulty: "medium",
    title: "리스트 컴프리헨션",
    code: `squares = [n * n for n in range(10) if n % 2 == 0]
print(squares)`,
  },
  {
    id: "py-class",
    lang: "python",
    difficulty: "hard",
    title: "Point 클래스",
    code: `class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def dist(self):
        return (self.x ** 2 + self.y ** 2) ** 0.5`,
  },

  // ───────────── Java ─────────────
  {
    id: "java-hello",
    lang: "java",
    difficulty: "easy",
    title: "Hello World",
    code: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World");
    }
}`,
  },
  {
    id: "java-loop",
    lang: "java",
    difficulty: "medium",
    title: "합계 루프",
    code: `int sum = 0;
for (int i = 0; i < nums.length; i++) {
    sum += nums[i];
}`,
  },

  // ───────────── C++ ─────────────
  {
    id: "cpp-hello",
    lang: "cpp",
    difficulty: "easy",
    title: "Hello World",
    code: `#include <iostream>

int main() {
    std::cout << "Hello, World" << std::endl;
    return 0;
}`,
  },
  {
    id: "cpp-vector",
    lang: "cpp",
    difficulty: "medium",
    title: "벡터 합계",
    code: `int sum = 0;
for (int x : nums) {
    sum += x;
}`,
  },
];

export const SNIPPETS: Snippet[] = raw.map((s) => ({
  ...s,
  code: normalize(s.code),
}));

export function snippetsByLang(lang: Lang): Snippet[] {
  return SNIPPETS.filter((s) => s.lang === lang);
}

export const LANGS = Object.keys(LANG_LABELS) as Lang[];
