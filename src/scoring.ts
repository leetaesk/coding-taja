// ──────────────────────────────────────────────────────────────
// 채점 핵심.
//  - '오타' 개념 없음. 오직 "맞은 칸 수 / 전체"(완성 %)만 존재.
//  - 점수는 오직 속도(CPM)로 결정.
//  - 매칭은 prefix가 아니라 줄·칸 단위. 2번째 줄이 틀려도 3번째 줄이 맞으면 그 줄은 맞다.
// ──────────────────────────────────────────────────────────────

/** buf 와 target 을 줄 단위로, 각 줄을 칸(열) 단위로 비교해 맞은 칸 수를 센다. (개행 포함) */
export function countMatched(buf: string, target: string): number {
  const b = buf.split("\n");
  const t = target.split("\n");
  let matched = 0;
  for (let i = 0; i < t.length; i++) {
    const tl = t[i];
    const bl = b[i] ?? "";
    const n = Math.min(tl.length, bl.length);
    for (let c = 0; c < n; c++) {
      if (bl[c] === tl[c]) matched++;
    }
    // 줄 사이 개행: 목표에 다음 줄이 있고 입력에도 다음 줄이 생겼으면 맞은 것으로.
    if (i < t.length - 1 && b.length > i + 1) matched++;
  }
  return matched;
}

const AUTO_CLOSE_PAIRS = new Set(["()", "{}", "[]", "<>", '""', "''", "``"]);

/** 이 칸 수 이상 한 번에 맞으면 "촤라락" 버스트. (자동완성/prettier 점프) */
export const BIG_JUMP = 3;

export interface ChangeInfo {
  text: string;
  rangeLength: number;
}

export interface ProcessEvents {
  /** 자동완성 수락이 감지됐는가 (단어 여러 글자 한 번에) */
  accepted: boolean;
  /** 이번 변경에서 맞은 칸이 한 번에 늘어난 양. 버스트 판정용. */
  jump: number;
}

export interface Stats {
  matched: number;
  total: number;
  autoAccepts: number;
}

/**
 * 타이핑 세션 상태기. 변경마다 맞은 칸 수를 갱신하고,
 * 자동완성/포맷으로 한 번에 많이 맞으면 jump(버스트)와 accepted(탁)를 알린다.
 */
export class TypingState {
  target = "";
  private prevMatched = 0;
  autoAccepts = 0;

  reset(target: string) {
    this.target = target;
    this.prevMatched = 0;
    this.autoAccepts = 0;
  }

  process(buf: string, changes: ChangeInfo[], isFlush: boolean): ProcessEvents {
    const matched = countMatched(buf, this.target);
    const ev: ProcessEvents = { accepted: false, jump: Math.max(0, matched - this.prevMatched) };

    if (!isFlush) {
      for (const c of changes) {
        const added = c.text.length - c.rangeLength;
        if (added >= 2 && !AUTO_CLOSE_PAIRS.has(c.text) && /\w/.test(c.text)) {
          ev.accepted = true;
          this.autoAccepts += 1;
        }
      }
    }

    this.prevMatched = matched;
    return ev;
  }

  stats(): Stats {
    return {
      matched: this.prevMatched,
      total: this.target.length,
      autoAccepts: this.autoAccepts,
    };
  }
}

export type Grade = "S" | "A" | "B" | "C" | "D";

export interface ScoreResult {
  speed: number; // CPM
  score: number;
  grade: Grade;
  elapsedSec: number;
  autoAccepts: number;
}

/** 점수는 오직 속도(CPM)로 결정. */
export function gradeFor(cpm: number): Grade {
  if (cpm >= 320) return "S";
  if (cpm >= 230) return "A";
  if (cpm >= 150) return "B";
  if (cpm >= 80) return "C";
  return "D";
}

export function computeScore(
  targetLength: number,
  elapsedMs: number,
  autoAccepts: number,
): ScoreResult {
  const minutes = Math.max(elapsedMs / 60000, 0.05); // 0분 나눗셈 방지(최소 3초)
  const speed = targetLength / minutes;
  return {
    speed: Math.round(speed),
    score: Math.round(speed),
    grade: gradeFor(speed),
    elapsedSec: elapsedMs / 1000,
    autoAccepts,
  };
}
