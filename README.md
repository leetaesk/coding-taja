# ⌨️ 코딩 타자 탁탁

Monaco Editor 기반. **자동완성/스니펫을 켜둔 채로** 목표 코드를 빠르게 재현하는 타자 게임.
코딩타자연습처럼 **'오타' 개념이 없다** — 오직 완성 %와 그 속도로 점수가 난다.
`!`+Tab으로 HTML 통째, `rafc`+Tab으로 컴포넌트 통째 — **스니펫 확장의 뽕맛**이 핵심.

## 실행

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # 타입체크 + 프로덕션 빌드
npm test          # 채점 로직 단위 테스트 (vitest)
```

## 플레이

- 상단 **파일 탭**(VSCode식)에서 예제 파일을 고른다. 파일명(확장자)이 언어와 스니펫을 결정한다.
- 좌측 "보기" 코드를 우측 에디터에 그대로 친다. 자동완성/스니펫 수락 **Tab**, 포맷 **Ctrl/⌘+S**.
- **오타 개념 없음.** 맞은 칸 / 전체 = 완성 %만 있고, 점수는 **오직 속도(CPM)**.
- 매칭은 **줄·칸 단위(한 글자씩)**. 2번째 줄이 틀려도 3번째 줄이 맞으면 그 줄은 맞다. 맞은 글자는
  왼쪽 보기에서 **파란 배경**으로 칸칸이 채워진다.
- **틀리는 소리 없음.** 자동완성 수락("탁") / 스니펫·포맷으로 한 번에 왕창("촤라락" + 빛 스윕) /
  완성(팡파레) 때만 소리.

## 자동완성 뽕맛 (스니펫)

| 트리거 | 파일 | 결과 |
|---|---|---|
| `!` + Tab | `index.html` | HTML5 보일러플레이트 통째 (title/본문만 채움) |
| `rafc` + Tab | `Button.tsx` | **파일명 기반** React 화살표 컴포넌트 (`const Button = …`) |
| `useState` + Tab | `useToggle.ts` | `const [state, setState] = useState()` |
| `clg` + Tab | js/ts | `console.log()` |
| `numbers.` | `arrays.js` | `map`/`filter`/`length` 멤버 자동완성 |
| `users.` / `user.` | `users.ts` | 타입 기반 멤버 자동완성 (`id`/`name`) |

> `rafc`의 컴포넌트명은 현재 파일명을 따라간다 (`Button.tsx` → `const Button`). 스니펫 확장 결과를
> 목표 코드와 정확히 일치하게 author해서, 확장하는 순간 칸단위 매칭이 한 번에 촤라락 채워진다.

## 점수 / 등급

```
완성 % = 맞은 칸 / 전체 칸
속도   = 전체 글자수 / 소요 분 (CPM, 최소 3초 클램프)
점수   = round(속도)
등급   = 속도만 (S ≥ 320 / A ≥ 230 / B ≥ 150 / C ≥ 80 / D)
```

## 구조

| 파일 | 역할 |
|---|---|
| `src/monaco-setup.ts` | worker/loader/진단 OFF + JSX 허용 + 스니펫 등록 |
| `src/completions.ts` | 커스텀 스니펫 자동완성 (`!`/`rafc`/`rfc`/`useState`/`clg`/`imr`), 파일명 추적 |
| `src/snippets.ts` | 예제 파일 정의(파일명→언어 추론) + normalize |
| `src/scoring.ts` | 칸단위 `countMatched` · `TypingState`(수락/버스트 감지) · 속도 점수/등급 |
| `src/scoring.test.ts` | 채점 로직 단위 테스트 (vitest) |
| `src/sound.ts` | WebAudio 효과음 (탁/촤라락/완료만) |
| `src/format.ts` | prettier standalone 포맷 (JS/TS) |
| `src/storage.ts` | 베스트 스코어 localStorage |
| `src/TypingEditor.tsx` | Monaco 입력 + 변경 → TypingState → 사운드/버퍼 보고 |
| `src/components/TargetView.tsx` | 왼쪽 "보기" — 칸 단위 파란 배경 매칭 |
| `src/components/ResultCard.tsx` | 결과/등급 연출 |
| `src/App.tsx` | 파일 탭 · 좌우 배치 · 라이브 HUD · "탁/촤라락" 연출 · 키보드 플로우 |

## 설계 메모

- 자동 닫는 괄호 + 자동 들여쓰기 + 자동완성 모두 ON (`autoIndent: "full"`). 진단(빨간 줄)만 OFF.
- 완성 판정 = `matched === total`(모든 칸 재현). 빈 줄 자동 들여쓰기 공백 같은 trailing 잡음에 안 막힘.
- 스니펫 확장은 커스텀 CompletionItemProvider로 직접 등록(Emmet 의존 없음). 확장 텍스트를 목표와
  일치시켜 매칭이 정확히 맞는다. 컴포넌트명은 `setActiveFile()`로 파일 탭과 동기화.

### 한계

- Python은 멤버 자동완성이 없어 단어기반 제안만. prettier 포맷도 JS/TS만.
- 카운트다운/리더보드/사용자 정의 파일은 미구현.
