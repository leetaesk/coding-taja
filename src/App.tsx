import { useCallback, useEffect, useState, type ReactNode } from "react";
import TypingEditor from "./TypingEditor";
import ResultCard from "./components/ResultCard";
import TargetView from "./components/TargetView";
import { SNIPPETS, baseName, type Snippet } from "./snippets";
import { BIG_JUMP, type ProcessEvents, type ScoreResult, type Stats } from "./scoring";
import { getBest, submitScore } from "./storage";
import { isSound, setSound } from "./sound";
import { setActiveFile } from "./completions";

const EMPTY_STATS: Stats = { matched: 0, total: 0, autoAccepts: 0 };

const EXT_COLOR: Record<string, string> = {
  js: "#e8d44d",
  jsx: "#e8d44d",
  ts: "#3178c6",
  tsx: "#36a3ff",
  html: "#e34c26",
  css: "#9a6fdf",
  py: "#4b8bbe",
  java: "#b07219",
  cpp: "#f34b7d",
};
function extColor(file: string): string {
  return EXT_COLOR[file.split(".").pop()?.toLowerCase() ?? ""] ?? "#9aa0a6";
}

export default function App() {
  const [index, setIndex] = useState(0);
  const snippet: Snippet = SNIPPETS[index];

  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [buf, setBuf] = useState("");
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [soundOn, setSoundOn] = useState(isSound());
  const [takPulse, setTakPulse] = useState(0);
  const [burstPulse, setBurstPulse] = useState(0);

  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [nowTs, setNowTs] = useState(0);
  const running = startedAt !== null && result === null;

  useEffect(() => setSound(soundOn), [soundOn]);

  // 현재 파일 추적 → rafc 등 파일명 기반 스니펫에 반영
  useEffect(() => setActiveFile(baseName(snippet.file)), [snippet.file]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNowTs(performance.now()), 100);
    return () => window.clearInterval(id);
  }, [running]);

  const resetRun = useCallback(() => {
    setStats({ ...EMPTY_STATS, total: snippet.code.length });
    setBuf("");
    setResult(null);
    setIsNewBest(false);
    setStartedAt(null);
    setNowTs(0);
  }, [snippet.code.length]);

  const pickFile = (i: number) => {
    setIndex(i);
    setAttempt((a) => a + 1);
    resetRun();
  };
  const retry = useCallback(() => {
    setAttempt((a) => a + 1);
    resetRun();
  }, [resetRun]);
  const next = useCallback(() => {
    setIndex((i) => (i + 1) % SNIPPETS.length);
    setAttempt((a) => a + 1);
    resetRun();
  }, [resetRun]);

  const handleStats = useCallback(
    (s: Stats, b: string) => {
      setStats(s);
      setBuf(b);
      if (startedAt === null && b.length > 0) setStartedAt(performance.now());
    },
    [startedAt],
  );

  const handleEvent = useCallback((e: ProcessEvents) => {
    if (e.jump >= BIG_JUMP) setBurstPulse((k) => k + 1);
    else if (e.accepted) setTakPulse((k) => k + 1);
  }, []);

  const handleComplete = useCallback(
    (r: ScoreResult) => {
      setResult(r);
      setIsNewBest(submitScore(snippet.id, r.score));
    },
    [snippet.id],
  );

  useEffect(() => {
    if (!result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        retry();
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        next();
      } else if (e.key === "Escape") {
        retry();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, retry, next]);

  const pct = stats.total > 0 ? (stats.matched / stats.total) * 100 : 0;
  const best = getBest(snippet.id);

  const elapsedSec = startedAt !== null ? Math.max(0, (nowTs - startedAt) / 1000) : 0;
  const liveCpm = elapsedSec > 0.3 ? Math.round(stats.matched / (elapsedSec / 60)) : 0;

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          ⌨️ 코딩 타자 <span className="accent">탁탁</span>
        </h1>
        <button
          className="sound-toggle"
          title="소리 켜기/끄기"
          onClick={() => setSoundOn((s) => !s)}
        >
          {soundOn ? "🔊" : "🔇"}
        </button>
      </header>

      {/* VSCode 식 파일 탭 */}
      <div className="tabbar">
        {SNIPPETS.map((s, i) => (
          <button
            key={s.id}
            className={i === index ? "tab active" : "tab"}
            onClick={() => pickFile(i)}
          >
            <span className="dot" style={{ background: extColor(s.file) }} />
            {s.file}
          </button>
        ))}
      </div>

      <div className="meta">
        <span className="hint">💡 {snippet.hint}</span>
        <button className="restart" onClick={retry} title="처음부터 다시">
          ↻ 다시
        </button>
        {best !== null && <span className="best">베스트 {best}</span>}
      </div>

      <div className="hud">
        <div className="progress">
          <div className="progress-bar" style={{ width: `${pct}%` }} />
          <span className="progress-text">완성 {Math.round(pct)}%</span>
        </div>
        <div className="gauges">
          <Gauge label="속도" value={`${liveCpm}`} unit="CPM" />
          <Gauge label="시간" value={elapsedSec.toFixed(1)} unit="s" />
          <Gauge
            label="⚡자동완성"
            value={
              <span key={stats.autoAccepts} className="combo-val">
                {stats.autoAccepts}
              </span>
            }
          />
        </div>
      </div>

      <main className="panes">
        <section className="pane target">
          <div className="pane-label">보기 — 오른쪽에 그대로 입력</div>
          {burstPulse > 0 && <div key={burstPulse} className="target-shine" />}
          <TargetView code={snippet.code} buf={buf} />
        </section>

        <section className="pane input">
          <div className="pane-label filetab">
            <span className="dot" style={{ background: extColor(snippet.file) }} />
            {snippet.file}
            <span className="filetab-sub">
              자동완성 ON · 수락 <kbd>Tab</kbd> · 포맷 <kbd>Ctrl/⌘+S</kbd>
            </span>
          </div>
          <div className="editor-host">
            {takPulse > 0 && (
              <span key={takPulse} className="tak-pop">
                탁!
              </span>
            )}
            {burstPulse > 0 && (
              <div key={burstPulse} className="burst">
                촤라락!
              </div>
            )}
            <TypingEditor
              key={`${snippet.id}-${attempt}`}
              snippet={snippet}
              onStats={handleStats}
              onEvent={handleEvent}
              onComplete={handleComplete}
            />
          </div>
        </section>
      </main>

      {result && (
        <ResultCard
          result={result}
          isNewBest={isNewBest}
          onRetry={retry}
          onNext={next}
        />
      )}
    </div>
  );
}

function Gauge({
  label,
  value,
  unit,
}: {
  label: string;
  value: ReactNode;
  unit?: string;
}) {
  return (
    <div className="gauge">
      <div className="gauge-label">{label}</div>
      <div className="gauge-value">
        {value}
        {unit && <span className="gauge-unit">{unit}</span>}
      </div>
    </div>
  );
}
