import { useEffect, useRef } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import {
  BIG_JUMP,
  TypingState,
  computeScore,
  countMatched,
  type ProcessEvents,
  type ScoreResult,
  type Stats,
} from "./scoring";
import { formatCode } from "./format";
import { sfx } from "./sound";
import type { Snippet } from "./snippets";

interface Props {
  snippet: Snippet;
  /** 변경마다 통계 + 현재 버퍼(왼쪽 보기 칸단위 매칭용)를 알린다. */
  onStats: (s: Stats, buf: string) => void;
  onEvent: (e: ProcessEvents) => void;
  onComplete: (r: ScoreResult) => void;
}

export default function TypingEditor({ snippet, onStats, onEvent, onComplete }: Props) {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const stateRef = useRef(new TypingState());
  const startRef = useRef<number | null>(null);
  const doneRef = useRef(false);

  const onStatsRef = useRef(onStats);
  const onEventRef = useRef(onEvent);
  const onCompleteRef = useRef(onComplete);
  onStatsRef.current = onStats;
  onEventRef.current = onEvent;
  onCompleteRef.current = onComplete;

  const targetRef = useRef(snippet.code);
  targetRef.current = snippet.code;
  const langRef = useRef(snippet.lang);
  langRef.current = snippet.lang;

  useEffect(() => {
    stateRef.current.reset(snippet.code);
    startRef.current = null;
    doneRef.current = false;
    onStatsRef.current(stateRef.current.stats(), "");
  }, [snippet.id, snippet.code]);

  const handleChange = (e: editor.IModelContentChangedEvent) => {
    const ed = editorRef.current;
    if (!ed || doneRef.current) return;

    const buf = ed.getValue();
    const tgt = targetRef.current;

    if (startRef.current === null && buf.length > 0) {
      startRef.current = performance.now();
    }

    const changes = e.changes.map((c) => ({ text: c.text, rangeLength: c.rangeLength }));
    const ev = stateRef.current.process(buf, changes, e.isFlush);
    const s = stateRef.current.stats();
    onStatsRef.current(s, buf);
    onEventRef.current(ev);

    // 완성 = 목표의 모든 칸 재현(100%). buf===target 보다 관대 — 빈 줄에 들어간 자동
    // 들여쓰기 공백 등 trailing 잡음 때문에 100%인데도 안 끝나던 버그를 막는다.
    const willComplete = s.total > 0 && s.matched === s.total;

    // ── 사운드: 자동완성/포맷으로 맞을 때(탁/촤라락), 완성 때(팡파레)만. 틀리는 소리 없음. ──
    if (!willComplete) {
      if (ev.jump >= BIG_JUMP) sfx.burst();
      else if (ev.accepted) sfx.accept();
    }

    if (willComplete) {
      doneRef.current = true;
      const elapsed = performance.now() - (startRef.current ?? performance.now());
      const result = computeScore(tgt.length, elapsed, s.autoAccepts);
      sfx.complete();
      onCompleteRef.current(result);
    }
  };

  const runFormat = async () => {
    const ed = editorRef.current;
    if (!ed) return;
    const out = await formatCode(ed.getValue(), langRef.current);
    if (out == null) return; // 미지원 언어 / 미완성 코드면 무시
    ed.setValue(out);
    const model = ed.getModel();
    if (model) ed.setPosition(model.getFullModelRange().getEndPosition());
    ed.focus();
  };

  const handleMount: OnMount = (ed, monaco) => {
    editorRef.current = ed;

    const model = ed.getModel();
    if (model) model.setEOL(monaco.editor.EndOfLineSequence.LF);

    // Ctrl/Cmd + S → prettier 포맷 (브라우저 기본 저장은 Monaco가 가로챔).
    ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      void runFormat();
    });

    // 전체 붙여넣기 치트 최소 방어.
    ed.onDidPaste(() => {
      const v = ed.getValue();
      if (v.length - countMatched(v, targetRef.current) > 20) {
        ed.trigger("anti-cheat", "undo", null);
      }
    });

    ed.onDidChangeModelContent(handleChange);
    ed.focus();
  };

  const options: editor.IStandaloneEditorConstructionOptions = {
    // ── 자동완성 ON (멤버 자동완성이 뜨도록 진단만 끄고 제안은 유지) ──
    quickSuggestions: { other: true, comments: false, strings: false },
    suggestOnTriggerCharacters: true,
    tabCompletion: "on",
    wordBasedSuggestions: "currentDocument",
    acceptSuggestionOnEnter: "off", // Enter는 줄바꿈, 수락은 Tab

    // ── 자동 닫는 괄호/따옴표 + 자동 들여쓰기 ON (IDE 기본) ──
    autoIndent: "full",
    formatOnType: false,
    formatOnPaste: false,
    detectIndentation: false,
    trimAutoWhitespace: false,

    // ── 에러 표시 OFF ──
    renderValidationDecorations: "off",
    lightbulb: { enabled: "off" as editor.ShowLightbulbIconMode },

    // ── 보기 ──
    automaticLayout: true,
    minimap: { enabled: false },
    fontSize: 16,
    lineNumbers: "on",
    scrollBeyondLastLine: false,
    tabSize: 2,
    insertSpaces: true,
    renderWhitespace: "none",
    fixedOverflowWidgets: true,
    cursorBlinking: "smooth",
    cursorSmoothCaretAnimation: "on",
    smoothScrolling: true,
    padding: { top: 10 },
  };

  return (
    <Editor
      key={snippet.id}
      // 파일 경로(확장자)를 줘야 Monaco가 .tsx → JSX, .html → HTML 로 인식해
      // 해당 언어 서비스/자동완성이 제대로 붙는다. (language prop 대신 path로 추론)
      path={snippet.file}
      defaultLanguage={snippet.lang}
      defaultValue=""
      theme="vs-dark"
      onMount={handleMount}
      options={options}
    />
  );
}
