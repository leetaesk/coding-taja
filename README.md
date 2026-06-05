# ⌨️ 코딩 타자 탁탁

Monaco Editor 기반. **자동완성을 켜둔 채로** 목표 코드를 빠르게 재현하는 타자 게임.
코딩타자연습처럼 **'오타' 개념이 없다** — 오직 완성 %와 그 속도로만 점수가 난다.
자동완성·prettier로 한 번에 촤라락 맞을 때 효과음/콤보가 들어가는 손맛이 핵심.

## 실행

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # 타입체크 + 프로덕션 빌드
npm test          # 채점 로직 단위 테스트 (vitest)
```

## 규칙 / 플레이

- 좌측 "보기" 코드를 우측 Monaco 에디터에 그대로 친다. 자동완성 수락 **Tab**, 포맷 **Ctrl/⌘+S**.
- **오타라는 개념이 없다.** 맞은 칸 수 / 전체 = 완성 %만 존재하고, 점수는 **오직 속도(CPM)** 로 결정.
- 매칭은 prefix가 아니라 **줄·칸 단위(한 글자씩)**. 2번째 줄이 틀려도 3번째 줄이 맞으면 그 줄은 맞다고
  표시된다. 맞은 글자는 왼쪽 보기에서 **파란 배경**으로 칸 단위로 채워진다.
- **틀리는 소리·키 타닥 소리는 없다.** 자동완성 수락("탁") / 자동완성·포맷으로 한 번에 왕창 맞음
  ("촤라락" + 빛 스윕) / 코드 완성(팡파레) 때만 소리가 난다.
- 완성하면 등급(S/A/B/C/D, 속도 기준)·점수·속도·시간·자동완성 횟수. **Enter** 다시 · **N** 다음.

## 점수 / 등급

```
완성 % = 맞은 칸 / 전체 칸
속도   = 전체 글자수 / 소요 분 (CPM, 최소 3초로 클램프)
점수   = round(속도)
등급   = 속도만 (S ≥ 320 / A ≥ 230 / B ≥ 150 / C ≥ 80 / D)
```

## 예제

언어별 **긴글연습 1개씩(~8줄)**. JS/TS는 변수를 타입 추론되게 선언해서 **멤버 자동완성이 실제로
뜨도록** 했다 — 예: `const numbers = [5, 3, 8]` → `numbers.` 에서 `length`/`map`/`filter` 제안,
`const users: User[]` → `users.map((user) => user.name)` 에서 `user.` 가 `id`/`name` 제안.
(any가 되면 `arr.length` 자동완성이 안 떠서 의도적으로 타입이 잡히게 구성)

## 구조

| 파일 | 역할 |
|---|---|
| `src/monaco-setup.ts` | worker/loader/진단 OFF 전역 설정 |
| `src/snippets.ts` | 언어별 긴글 스니펫(타입 추론되게 선언) + normalize |
| `src/scoring.ts` | 칸단위 `countMatched` · `TypingState`(수락/버스트 감지) · 속도 점수/등급 |
| `src/scoring.test.ts` | 채점 로직 단위 테스트 (vitest) |
| `src/sound.ts` | WebAudio 효과음 (탁/촤라락/완료만) |
| `src/format.ts` | prettier standalone 포맷 (JS/TS) |
| `src/storage.ts` | 베스트 스코어 localStorage |
| `src/TypingEditor.tsx` | Monaco 입력 + 변경 → TypingState → 사운드/버퍼 보고 |
| `src/components/TargetView.tsx` | 왼쪽 "보기" — 칸 단위 파란 배경 매칭 표시 |
| `src/components/ResultCard.tsx` | 결과/등급 연출 |
| `src/App.tsx` | 좌우 배치 · 라이브 HUD · "탁/촤라락" 연출 · 키보드 플로우 |

## 설계 메모

- **자동 닫는 괄호 + 자동 들여쓰기 + 자동완성 모두 ON** (`autoIndent: "full"`). 진단(빨간 줄)만 OFF.
- **EOL 강제 LF** + 스니펫 `normalize()` 로 `buf === target` 완성 판정이 깨지지 않게.
- 자동완성 수락 감지: 한 번에 2글자 이상 단어 순증. 버스트 판정: 맞은 칸이 한 변경에 `BIG_JUMP` 이상 증가
  (자동완성/포맷 모두 포함).

### 한계

- **Java/C++/Python은 멤버 자동완성이 약함**: Monaco 내장 언어서비스가 TS/JS뿐이라 단어기반 제안만.
  prettier 포맷도 JS/TS만 지원.
- 카운트다운/리더보드/스니펫 직접 선택은 미구현.
