const KEY = "ctg-best-scores";

type BestMap = Record<string, number>;

function read(): BestMap {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as BestMap) : {};
  } catch {
    return {};
  }
}

export function getBest(snippetId: string): number | null {
  const v = read()[snippetId];
  return typeof v === "number" ? v : null;
}

/** 새 점수가 기록을 갱신했으면 true 를 반환하고 저장한다. */
export function submitScore(snippetId: string, score: number): boolean {
  const map = read();
  const prev = map[snippetId];
  if (prev === undefined || score > prev) {
    map[snippetId] = score;
    try {
      localStorage.setItem(KEY, JSON.stringify(map));
    } catch {
      /* 저장 실패는 무시 (개인용) */
    }
    return prev !== undefined; // 이전 기록이 있었고 깬 경우에만 "신기록" 강조
  }
  return false;
}
