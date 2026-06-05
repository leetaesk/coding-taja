import { describe, it, expect } from "vitest";
import {
  countMatched,
  TypingState,
  gradeFor,
  computeScore,
  type ChangeInfo,
} from "./scoring";

const type = (text: string): ChangeInfo[] => [{ text, rangeLength: 0 }];

describe("countMatched — 줄·칸 단위 매칭", () => {
  it("같은 줄을 칸 단위로 센다", () => {
    expect(countMatched("con", "console")).toBe(3);
    expect(countMatched("cXn", "con")).toBe(2); // 가운데만 틀려도 양옆은 맞음
  });

  it("2번째 줄이 틀려도 3번째 줄이 맞으면 그 줄은 맞다", () => {
    const target = "aaa\nbbb\nccc";
    const buf = "aaa\nXXX\nccc";
    // aaa(3) + 개행 + (bbb 0개 매칭) + 개행 + ccc(3) = 3 + 1 + 0 + 1 + 3 = 8
    expect(countMatched(buf, target)).toBe(8);
  });

  it("완전히 같으면 전체 길이(개행 포함)", () => {
    const target = "ab\ncd";
    expect(countMatched(target, target)).toBe(target.length); // 5
  });

  it("빈 줄에 자동 들여쓰기 공백이 들어가도 모든 칸 재현 시 100% (완성 판정 버그 회귀)", () => {
    const target = "ab\n\ncd"; // 가운데 빈 줄
    const buf = "ab\n  \ncd"; // 빈 줄에 공백 2칸 (autoIndent)
    // 빈 줄은 비교할 칸이 0이라 공백은 매칭에 영향 없음 → matched === total
    expect(countMatched(buf, target)).toBe(target.length);
  });
});

describe("TypingState — 자동완성/버스트 감지, 오타 개념 없음", () => {
  it("정타는 jump=1, 소리 트리거 없음(accepted=false)", () => {
    const s = new TypingState();
    s.reset("ab");
    const e = s.process("a", type("a"), false);
    expect(e.accepted).toBe(false);
    expect(e.jump).toBe(1);
  });

  it("틀린 글자를 쳐도 오타 카운트나 음수 jump 없음", () => {
    const s = new TypingState();
    s.reset("ab");
    const e = s.process("X", type("X"), false); // 안 맞음
    expect(e.accepted).toBe(false);
    expect(e.jump).toBe(0);
    expect(s.stats().matched).toBe(0);
  });

  it("자동완성 수락은 accepted=true & jump 큼", () => {
    const s = new TypingState();
    s.reset("console");
    s.process("c", type("c"), false);
    s.process("co", type("o"), false);
    s.process("con", type("n"), false);
    const e = s.process("console", [{ text: "console", rangeLength: 3 }], false);
    expect(e.accepted).toBe(true);
    expect(e.jump).toBe(4); // con(3) → console(7)
    expect(s.autoAccepts).toBe(1);
  });

  it("포맷(isFlush)도 한 번에 맞은 양을 jump로 알린다(수락 카운트는 안 함)", () => {
    const s = new TypingState();
    s.reset("const x = 1;");
    // 한 글자씩 'const' 입력 (실제 타이핑)
    "const".split("").forEach((ch, i) => s.process("const".slice(0, i + 1), type(ch), false));
    const e = s.process("const x = 1;", [{ text: "const x = 1;", rangeLength: 5 }], true);
    expect(e.jump).toBe(7); // 5 → 12
    expect(e.accepted).toBe(false);
    expect(s.autoAccepts).toBe(0);
  });
});

describe("점수 — 오직 속도(CPM)", () => {
  it("gradeFor 임계값(속도만)", () => {
    expect(gradeFor(360)).toBe("S");
    expect(gradeFor(250)).toBe("A");
    expect(gradeFor(160)).toBe("B");
    expect(gradeFor(100)).toBe("C");
    expect(gradeFor(40)).toBe("D");
  });

  it("computeScore = round(속도), 정확도 무관", () => {
    const r = computeScore(200, 60000, 3); // 200글자 1분
    expect(r.speed).toBe(200);
    expect(r.score).toBe(200);
    expect(r.elapsedSec).toBe(60);
    expect(r.autoAccepts).toBe(3);
  });

  it("0분 나눗셈 방지(최소 3초)", () => {
    const r = computeScore(100, 0, 0);
    expect(r.speed).toBe(2000); // 100 / 0.05분
  });
});
