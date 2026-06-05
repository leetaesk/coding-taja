import { describe, it, expect } from "vitest";
import {
  correctPrefixLength,
  TypingState,
  gradeFor,
  computeScore,
  type ChangeInfo,
} from "./scoring";

const type = (text: string): ChangeInfo[] => [{ text, rangeLength: 0 }];

describe("correctPrefixLength", () => {
  it("일치 prefix 길이를 센다", () => {
    expect(correctPrefixLength("conX", "console")).toBe(3);
    expect(correctPrefixLength("console", "console")).toBe(7);
    expect(correctPrefixLength("", "abc")).toBe(0);
  });
});

describe("TypingState 정타/콤보", () => {
  it("정타는 콤보를 쌓고 오타가 없다", () => {
    const s = new TypingState();
    s.reset("ab");
    s.process("a", type("a"), false);
    s.process("ab", type("b"), false);
    const st = s.stats();
    expect(st.errorChars).toBe(0);
    expect(st.combo).toBe(2);
    expect(st.maxCombo).toBe(2);
  });

  it("오타는 errorChars +1 & 콤보 리셋", () => {
    const s = new TypingState();
    s.reset("ab");
    s.process("a", type("a"), false); // 콤보 1
    const e = s.process("aX", type("X"), false); // 오타
    expect(e.errored).toBe(true);
    expect(s.errorChars).toBe(1);
    expect(s.combo).toBe(0);
    expect(s.maxCombo).toBe(1);
  });
});

describe("자동 닫는 괄호는 오타가 아니다", () => {
  it("'(' 입력으로 '()'가 들어와도 오타 0", () => {
    const s = new TypingState();
    s.reset("(x)");
    // '(' 치면 자동완성으로 '()' 삽입
    const e1 = s.process("()", [{ text: "()", rangeLength: 0 }], false);
    expect(e1.errored).toBe(false);
    expect(e1.accepted).toBe(false); // 자동 닫는 괄호는 자동완성 수락이 아님
    // 안쪽에 'x' 입력 → 완성
    s.process("(x)", type("x"), false);
    expect(s.errorChars).toBe(0);
    expect(s.stats().correct).toBe(3);
  });
});

describe("자동완성 수락 감지", () => {
  it("여러 글자 순증은 accepted=true & autoAccepts 증가", () => {
    const s = new TypingState();
    s.reset("console");
    s.process("c", type("c"), false);
    s.process("co", type("o"), false);
    s.process("con", type("n"), false);
    // 'con' → 'console' 자동완성 수락 (range 'con'을 'console'로 치환)
    const e = s.process("console", [{ text: "console", rangeLength: 3 }], false);
    expect(e.accepted).toBe(true);
    expect(e.jump).toBe(4); // con → console = 4글자 한 번에
    expect(s.autoAccepts).toBe(1);
    expect(s.errorChars).toBe(0);
    expect(s.combo).toBe(7);
  });
});

describe("버스트(jump) 판정", () => {
  it("포맷(isFlush)도 한 번에 맞은 양을 jump로 알린다", () => {
    const s = new TypingState();
    s.reset("const x = 1;");
    s.process("const", [{ text: "const", rangeLength: 0 }], false); // p=5
    // Ctrl+S 포맷으로 전체가 목표와 일치 → 한 번에 점프
    const e = s.process("const x = 1;", [{ text: "const x = 1;", rangeLength: 5 }], true);
    expect(e.jump).toBe(7); // 5 → 12
    expect(e.errored).toBe(false);
    expect(s.errorChars).toBe(0);
  });
});

describe("포맷(setValue, isFlush)은 채점에 영향 없음", () => {
  it("isFlush 변경은 오타/콤보를 만들지 않고 기준만 재설정", () => {
    const s = new TypingState();
    s.reset("a = 1;");
    const e = s.process("a=1;", [{ text: "a=1;", rangeLength: 0 }], true);
    expect(e.errored).toBe(false);
    expect(s.errorChars).toBe(0);
  });
});

describe("등급/점수", () => {
  it("gradeFor 임계값", () => {
    expect(gradeFor(300, 0.99)).toBe("S");
    expect(gradeFor(180, 0.95)).toBe("A");
    expect(gradeFor(120, 0.9)).toBe("B");
    expect(gradeFor(80, 0.7)).toBe("C");
    expect(gradeFor(40, 0.5)).toBe("D");
  });

  it("computeScore 기본 계산", () => {
    const r = computeScore(100, 0, 60000, 10, 2);
    expect(r.speed).toBe(100);
    expect(r.accuracy).toBe(1);
    expect(r.score).toBe(100);
    expect(r.elapsedSec).toBe(60);
  });

  it("0분 나눗셈 방지(최소 3초 클램프)", () => {
    const r = computeScore(100, 0, 0, 0, 0);
    expect(Number.isFinite(r.speed)).toBe(true);
    expect(r.speed).toBe(2000); // 100 / 0.05분
  });
});
