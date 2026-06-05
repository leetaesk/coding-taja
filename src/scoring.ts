// ──────────────────────────────────────────────────────────────
// 채점 핵심. 입력 출처(타이핑/자동완성 수락) 무관하게 "버퍼 vs 목표"를 본다.
// ──────────────────────────────────────────────────────────────

/** buf 가 target 과 글자 단위로 일치하는 prefix 길이. */
export function correctPrefixLength(buf: string, target: string): number {
  const max = Math.min(buf.length, target.length);
  let i = 0;
  while (i < max && buf[i] === target[i]) i++;
  return i;
}

const AUTO_CLOSE_PAIRS = new Set(["()", "{}", "[]", "<>", '""', "''", "``"]);

export interface ChangeInfo {
  text: string;
  rangeLength: number;
}

export interface ProcessEvents {
  /** 이번 변경에서 정타로 전진한 글자 수 */
  advanced: number;
  /** 이번 변경에서 정타 prefix가 한 번에 전진한 글자 수(포맷 포함). 버스트 판정용. */
  jump: number;
  /** 오타가 발생했는가 */
  errored: boolean;
  /** 자동완성 수락이 감지됐는가 */
  accepted: boolean;
  /** 콤보가 10단위 마일스톤을 넘었는가 */
  milestone: boolean;
}

/** 이 글자 수 이상 한 번에 맞으면 "촤라락" 버스트. (자동완성/prettier 점프) */
export const BIG_JUMP = 3;

export interface Stats {
  correct: number;
  total: number;
  errorChars: number;
  combo: number;
  maxCombo: number;
  autoAccepts: number;
}

/**
 * 타이핑 세션 상태기.
 *
 * 오타 규칙(자동 닫는 괄호에 강건): "사용자 입력으로 버퍼가 늘었는데 정타 prefix가
 * 전진하지 않으면" 1 오타. `(` → `()` 자동삽입은 prefix가 `(` 만큼 전진하므로 오타 아님.
 * 잘못된 글자를 치면 prefix가 멈춘 채 버퍼만 늘어 1 오타로 잡힌다.
 *
 * 콤보: 정타 전진분만큼 +, 오타 시 0으로 리셋. 자동완성 수락은 한 번에 여러 글자가
 * 전진하므로 콤보가 큰 폭으로 점프 = "탁" 손맛.
 */
export class TypingState {
  target = "";
  private prevP = 0;
  private prevLen = 0;

  errorChars = 0;
  combo = 0;
  maxCombo = 0;
  autoAccepts = 0;

  reset(target: string) {
    this.target = target;
    this.prevP = 0;
    this.prevLen = 0;
    this.errorChars = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.autoAccepts = 0;
  }

  process(buf: string, changes: ChangeInfo[], isFlush: boolean): ProcessEvents {
    const p = correctPrefixLength(buf, this.target);
    const ev: ProcessEvents = {
      advanced: 0,
      jump: 0,
      errored: false,
      accepted: false,
      milestone: false,
    };

    if (isFlush) {
      // setValue(포맷/리셋): 채점 기준은 재설정하되, 한 번에 맞은 양은 jump로 알린다.
      ev.jump = Math.max(0, p - this.prevP);
      this.prevP = p;
      this.prevLen = buf.length;
      return ev;
    }

    const grew = buf.length > this.prevLen;
    const delta = p - this.prevP;

    if (delta > 0) {
      ev.advanced = delta;
      const before = this.combo;
      this.combo += delta;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      if (Math.floor(this.combo / 10) > Math.floor(before / 10)) ev.milestone = true;
    } else if (grew) {
      this.errorChars += 1;
      this.combo = 0;
      ev.errored = true;
    }

    // 자동완성 수락 감지: 한 번에 2글자 이상 순증 + 자동 닫는 괄호 쌍이 아님.
    for (const c of changes) {
      const added = c.text.length - c.rangeLength;
      if (added >= 2 && !AUTO_CLOSE_PAIRS.has(c.text) && /\w/.test(c.text)) {
        ev.accepted = true;
        this.autoAccepts += 1;
      }
    }

    ev.jump = ev.advanced;
    this.prevP = p;
    this.prevLen = buf.length;
    return ev;
  }

  stats(): Stats {
    return {
      correct: this.prevP,
      total: this.target.length,
      errorChars: this.errorChars,
      combo: this.combo,
      maxCombo: this.maxCombo,
      autoAccepts: this.autoAccepts,
    };
  }
}

export type Grade = "S" | "A" | "B" | "C" | "D";

export interface ScoreResult {
  speed: number; // CPM
  accuracy: number; // 0~1
  score: number;
  grade: Grade;
  elapsedSec: number;
  errorChars: number;
  maxCombo: number;
  autoAccepts: number;
}

export function gradeFor(cpm: number, accuracy: number): Grade {
  if (accuracy >= 0.97 && cpm >= 240) return "S";
  if (accuracy >= 0.93 && cpm >= 160) return "A";
  if (accuracy >= 0.85 && cpm >= 100) return "B";
  if (cpm >= 60) return "C";
  return "D";
}

export function computeScore(
  targetLength: number,
  errorChars: number,
  elapsedMs: number,
  maxCombo: number,
  autoAccepts: number,
): ScoreResult {
  const minutes = Math.max(elapsedMs / 60000, 0.05); // 0분 나눗셈 방지(최소 3초)
  const speed = targetLength / minutes;
  const accuracy = 1 - errorChars / (targetLength + errorChars);
  const score = Math.round(speed * accuracy);
  return {
    speed: Math.round(speed),
    accuracy,
    score,
    grade: gradeFor(speed, accuracy),
    elapsedSec: elapsedMs / 1000,
    errorChars,
    maxCombo,
    autoAccepts,
  };
}
