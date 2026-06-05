import { useEffect, useRef } from "react";

interface Props {
  code: string;
  /** 지금까지 정타로 맞은 글자 수(정타 prefix 길이) */
  correct: number;
}

/**
 * 한컴타자연습식 "보기" 줄. 목표 코드를 줄 단위로 보여주고,
 *  - 맞은 글자는 파란색으로 채우고
 *  - 지금 치고 있는 줄을 강조 + 자동 스크롤한다.
 */
export default function TargetView({ code, correct }: Props) {
  const lines = code.split("\n");

  // 각 줄의 시작 오프셋(개행 포함) 계산
  let offset = 0;
  const rows = lines.map((line) => {
    const start = offset;
    offset += line.length + 1; // +1 = 개행
    return { line, start };
  });

  // 현재 줄 = 정타 경계(correct)가 걸쳐 있는 줄
  let active = rows.length - 1;
  for (let i = 0; i < rows.length; i++) {
    const end = rows[i].start + rows[i].line.length;
    if (correct <= end) {
      active = i;
      break;
    }
  }

  const activeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <div className="target-view">
      {rows.map(({ line, start }, i) => {
        const doneInLine = Math.max(0, Math.min(correct - start, line.length));
        const matched = line.slice(0, doneInLine);
        const rest = line.slice(doneInLine);
        const isActive = i === active;
        return (
          <div
            key={i}
            ref={isActive ? activeRef : undefined}
            className={`tline${isActive ? " active" : ""}`}
          >
            <span className="ln">{i + 1}</span>
            <code className="tcode">
              <span className="done">{matched}</span>
              <span className="rest">{rest}</span>
            </code>
          </div>
        );
      })}
    </div>
  );
}
