import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import TypingEditor from "./TypingEditor";
import ResultCard from "./components/ResultCard";
import TargetView from "./components/TargetView";
import {
  LANGS,
  LANG_LABELS,
  snippetsByLang,
  type Lang,
  type Snippet,
} from "./snippets";
import { BIG_JUMP, type ProcessEvents, type ScoreResult, type Stats } from "./scoring";
import { getBest, submitScore } from "./storage";
import { isSound, setSound } from "./sound";

const EMPTY_STATS: Stats = { matched: 0, total: 0, autoAccepts: 0 };

export default function App() {
  const [lang, setLang] = useState<Lang>("javascript");
  const list = useMemo(() => snippetsByLang(lang), [lang]);
  const [index, setIndex] = useState(0);
  const snippet: Snippet | undefined = list[index];

  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [buf, setBuf] = useState("");
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [attempt, setAttempt] = useState(0); // 에디터 강제 remount 키

  const [soundOn, setSoundOn] = useState(isSound());
  const [takPulse, setTakPulse] = useState(0); // "탁!" (단일 수락)
  const [burstPulse, setBurstPulse] = useState(0); // "촤라락!" (왕창 맞음)

  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [nowTs, setNowTs] = useState(0);
  const running = startedAt !== null && result === null;

  useEffect(() => setSound(soundOn), [soundOn]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNowTs(performance.now()), 100);
    return () => window.clearInterval(id);
  }, [running]);

  const resetRun = useCallback(() => {
    setStats({ ...EMPTY_STATS, total: snippet?.code.length ?? 0 });
    setBuf("");
    setResult(null);
    setIsNewBest(false);
    setStartedAt(null);
    setNowTs(0);
  }, [snippet?.code.length]);

  const pickLang = (l: Lang) => {
    setLang(l);
    setIndex(0);
    setAttempt((a) => a + 1);
    resetRun();
  };
  const retry = useCallback(() => {
    setAttempt((a) => a + 1);
    resetRun();
  }, [resetRun]);
  const next = useCallback(() => {
    setIndex((i) => (i + 1) % list.length);
    setAttempt((a) => a + 1);
    resetRun();
  }, [list.length, resetRun]);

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
      if (snippet) setIsNewBest(submitScore(snippet.id, r.score));
    },
    [snippet],
  );

  // 결과 화면 키보드 플로우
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
  const best = snippet ? getBest(snippet.id) : null;

  const elapsedSec = startedAt !== null ? Math.max(0, (nowTs - startedAt) / 1000) : 0;
  const liveCpm = elapsedSec > 0.3 ? Math.round(stats.matched / (elapsedSec / 60)) : 0;

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          ⌨️ 코딩 타자 <span className="accent">탁탁</span>
        </h1>
        <nav className="langs">
          {LANGS.map((l) => (
            <button
              key={l}
              className={l === lang ? "lang active" : "lang"}
              onClick={() => pickLang(l)}
            >
              {LANG_LABELS[l]}
            </button>
          ))}
          <button
            className="sound-toggle"
            title="소리 켜기/끄기"
            onClick={() => setSoundOn((s) => !s)}
          >
            {soundOn ? "🔊" : "🔇"}
          </button>
        </nav>
      </header>

      {snippet ? (
        <>
          <div className="meta">
            <span className="title">{snippet.title}</span>
            <span className="lang-tag">{LANG_LABELS[snippet.lang]}</span>
            <button className="restart" onClick={retry} title="처음부터 다시">
              ↻ 다시
            </button>
            {best !== null && <span className="best">베스트 {best}</span>}
          </div>

          {/* ── 라이브 HUD ── */}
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
              <div className="pane-label">보기 — 이 코드를 오른쪽에 그대로 입력</div>
              {burstPulse > 0 && <div key={burstPulse} className="target-shine" />}
              <TargetView code={snippet.code} buf={buf} />
            </section>

            <section className="pane input">
              <div className="pane-label">
                ⌨️ 입력 · 자동완성 ON · 수락 <kbd>Tab</kbd> · 포맷 <kbd>Ctrl/⌘+S</kbd>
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
        </>
      ) : (
        <p className="empty">이 언어엔 스니펫이 없습니다.</p>
      )}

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
