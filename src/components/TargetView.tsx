interface Props {
  code: string;
  /** 현재 입력 버퍼 (칸 단위 매칭용) */
  buf: string;
}

interface Seg {
  text: string;
  ok: boolean;
}

/** 한 줄을 버퍼 같은 줄과 칸(열) 단위로 비교해, 맞은/틀린 구간으로 묶는다. */
function segmentsFor(targetLine: string, bufLine: string): Seg[] {
  const segs: Seg[] = [];
  for (let c = 0; c < targetLine.length; c++) {
    const ok = c < bufLine.length && bufLine[c] === targetLine[c];
    const last = segs[segs.length - 1];
    if (last && last.ok === ok) last.text += targetLine[c];
    else segs.push({ text: targetLine[c], ok });
  }
  return segs;
}

/**
 * 왼쪽 "보기" 코드. 맞은 글자는 칸 단위로 파란 배경 표시.
 * prefix가 아니라 줄·칸 단위라, 2번째 줄이 틀려도 3번째 줄이 맞으면 그 줄은 맞다고 나온다.
 */
export default function TargetView({ code, buf }: Props) {
  const tLines = code.split("\n");
  const bLines = buf.split("\n");

  return (
    <div className="target-view">
      {tLines.map((line, i) => {
        const segs = segmentsFor(line, bLines[i] ?? "");
        return (
          <div className="tline" key={i}>
            <span className="ln">{i + 1}</span>
            <code className="tcode">
              {segs.map((s, j) => (
                <span key={j} className={s.ok ? "cell-ok" : "cell"}>
                  {s.text}
                </span>
              ))}
            </code>
          </div>
        );
      })}
    </div>
  );
}
