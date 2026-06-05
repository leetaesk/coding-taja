export type Lang = "javascript" | "typescript" | "python" | "java" | "cpp";

export interface Snippet {
  id: string;
  lang: Lang;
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

// 언어별 긴글연습 1개씩.
// JS/TS는 변수를 "타입이 추론되도록" 선언해서, numbers.length / users.map 같은
// 멤버 자동완성이 실제로 뜨게 했다(any가 되지 않게).
const raw: Snippet[] = [
  {
    id: "js-arrays",
    lang: "javascript",
    title: "배열 다루기",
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
    lang: "typescript",
    title: "유저 목록",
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
    lang: "python",
    title: "피보나치",
    code: `def fibonacci(count):
    result = []
    a, b = 0, 1
    for _ in range(count):
        result.append(a)
        a, b = b, a + b
    return result

print(fibonacci(10))`,
  },
  {
    id: "java-sum",
    lang: "java",
    title: "배열 합계",
    code: `public class Main {
    public static void main(String[] args) {
        int[] numbers = {5, 3, 8, 1, 9};
        int total = 0;
        for (int number : numbers) {
            total += number;
        }
        System.out.println("sum = " + total);
    }
}`,
  },
  {
    id: "cpp-sum",
    lang: "cpp",
    title: "벡터 합계",
    code: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> numbers = {5, 3, 8, 1, 9};
    int total = 0;
    for (int number : numbers) {
        total += number;
    }
    std::cout << "sum = " << total << std::endl;
    return 0;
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
