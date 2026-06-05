import type { ScoreResult } from "../scoring";

interface Props {
  result: ScoreResult;
  isNewBest: boolean;
  onRetry: () => void;
  onNext: () => void;
}

export default function ResultCard({ result, isNewBest, onRetry, onNext }: Props) {
  return (
    <div className="overlay" onClick={onRetry}>
      <div className="result" onClick={(e) => e.stopPropagation()}>
        <div className={`grade grade-${result.grade}`}>{result.grade}</div>
        {isNewBest && <div className="newbest">🏆 신기록!</div>}

        <div className="score-row">
          <span className="score-big">{result.score}</span>
          <span className="score-label">점</span>
        </div>

        <ul className="stats">
          <li>
            <span>속도</span>
            <b>{result.speed} CPM</b>
          </li>
          <li>
            <span>정확도</span>
            <b>{(result.accuracy * 100).toFixed(1)}%</b>
          </li>
          <li>
            <span>시간</span>
            <b>{result.elapsedSec.toFixed(1)}s</b>
          </li>
          <li>
            <span>오타</span>
            <b>{result.errorChars}</b>
          </li>
          <li>
            <span>최대 콤보</span>
            <b>{result.maxCombo}</b>
          </li>
          <li>
            <span>⚡ 자동완성</span>
            <b>{result.autoAccepts}회</b>
          </li>
        </ul>

        <div className="result-actions">
          <button className="primary" onClick={onRetry}>
            다시하기 <kbd>Enter</kbd>
          </button>
          <button onClick={onNext}>
            다음 <kbd>N</kbd>
          </button>
        </div>
      </div>
    </div>
  );
}
