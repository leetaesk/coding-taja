import { useEffect, useRef } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import {
  BIG_JUMP,
  TypingState,
  computeScore,
  correctPrefixLength,
  type ProcessEvents,
  type ScoreResult,
  type Stats,
} from "./scoring";
import { formatCode } from "./format";
import { sfx } from "./sound";
import type { Snippet } from "./snippets";

interface Props {
  snippet: Snippet;
  onStats: (s: Stats) => void;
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

  // 스니펫이 바뀌면(=remount 되지만 안전하게) 상태 초기화.
  useEffect(() => {
    stateRef.current.reset(snippet.code);
    startRef.current = null;
    doneRef.current = false;
    onStatsRef.current(stateRef.current.stats());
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
    onStatsRef.current(stateRef.current.stats());
    onEventRef.current(ev);

    const willComplete = buf === tgt;

    // ── 사운드 (완료 시엔 팡파레만) ──
    if (!willComplete) {
      if (ev.jump >= BIG_JUMP) sfx.burst();
      else if (ev.accepted) sfx.accept();
      else if (ev.errored) sfx.error();
      else if (ev.advanced === 1) sfx.tick();
      if (ev.milestone) sfx.milestone();
    }

    // ── 완료 판정 ──
    if (willComplete) {
      doneRef.current = true;
      const elapsed = performance.now() - (startRef.current ?? performance.now());
      const s = stateRef.current.stats();
      const result = computeScore(tgt.length, s.errorChars, elapsed, s.maxCombo, s.autoAccepts);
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
      if (v.length - correctPrefixLength(v, targetRef.current) > 20) {
        ed.trigger("anti-cheat", "undo", null);
      }
    });

    ed.onDidChangeModelContent(handleChange);
    ed.focus();
  };

  const options: editor.IStandaloneEditorConstructionOptions = {
    // ── 자동완성 ON ──
    quickSuggestions: { other: true, comments: false, strings: false },
    suggestOnTriggerCharacters: true,
    tabCompletion: "on",
    wordBasedSuggestions: "currentDocument",
    acceptSuggestionOnEnter: "off", // Enter는 줄바꿈, 수락은 Tab

    // ── 자동 닫는 괄호/따옴표 + 자동 들여쓰기 ON (IDE 기본 동작) ──
    // autoIndent: "full" → `{`+Enter 시 한 탭 들여쓴 줄 + 닫는 `}`를 아래 줄에 자동 생성.
    // 표준 2칸 들여쓰기 스니펫은 자동 들여쓰기 결과가 목표와 그대로 맞는다.
    // (구조가 복잡해 어긋나면 Ctrl/⌘+S 포맷으로 한 번에 정렬 → "촤라락")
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
      language={snippet.lang}
      defaultValue=""
      theme="vs-dark"
      onMount={handleMount}
      options={options}
    />
  );
}
