# ⌨️ 코딩 타자 탁탁

Monaco Editor 기반. **자동완성을 켜둔 채로** 목표 코드를 빠르고 정확하게 쳐서 점수 내는 게임.
자동완성을 "탁" 수락할 때마다 콤보가 점프하고 사운드가 터지는 손맛이 핵심.

## 실행

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # 타입체크 + 프로덕션 빌드
npm test          # 채점 로직 단위 테스트 (vitest)
```

## 플레이

1. 상단에서 언어 선택 (JS / TS / Python / Java / C++) · 🔊 사운드 토글
2. 좌측 "목표 코드"를 우측 에디터에 그대로 친다. 자동완성은 **Tab**으로 수락, 포맷은 **Ctrl/⌘+S**.
3. 정타하면 콤보가 쌓이고 왼쪽 목표 코드의 맞은 부분이 **파란색으로 채워진다**. 오타 시 콤보 리셋.
   - 단일 자동완성 수락 → **"탁!"** + 효과음. 자동완성/포맷으로 한 번에 왕창 맞으면 → **"촤라락!"** 빛 스윕 + 상승음.
4. 버퍼가 목표와 같아지면 클리어 → 등급(S/A/B/C/D)·점수·속도·정확도·최대콤보·자동완성 횟수 표시.
5. **Enter** 다시하기 · **N** 다음 · **Esc** 닫기. 베스트 점수는 localStorage 저장.

## 점수 / 등급

```
속도(CPM) = 목표 글자수 / 소요 분        (최소 3초로 클램프)
정확도    = 1 − 오타 / (목표 글자 + 오타)
점수      = round(속도 × 정확도)
등급      = 속도·정확도 조합 (S ≥ 240CPM·97% / A ≥ 160·93% / B ≥ 100·85% / C ≥ 60 / D)
```

## 구조

| 파일 | 역할 |
|---|---|
| `src/monaco-setup.ts` | worker/loader/진단 OFF 전역 설정 (main.tsx 최상단 import) |
| `src/snippets.ts` | 언어별 스니펫 + 자동완성 잘 터지는 반복-토큰 스니펫 + normalize |
| `src/scoring.ts` | `TypingState`(정타/오타/콤보/자동완성 감지) · 등급 · 점수 |
| `src/scoring.test.ts` | 채점 로직 단위 테스트 (vitest, 9 케이스) |
| `src/sound.ts` | WebAudio 합성 효과음 (탁/완료/오타/마일스톤) |
| `src/format.ts` | prettier standalone 포맷 (JS/TS) |
| `src/storage.ts` | 베스트 스코어 localStorage |
| `src/TypingEditor.tsx` | Monaco 입력 + 변경 이벤트 → TypingState → 사운드 |
| `src/components/ResultCard.tsx` | 결과/등급 연출 |
| `src/components/TargetView.tsx` | 한컴식 "보기" — 줄번호 + 현재 줄 강조 + 맞은 글자 파란 채움 + 자동 스크롤 |
| `src/App.tsx` | 세로 배치(위 보기/아래 입력) · 라이브 HUD · "탁/촤라락" 연출 · 키보드 플로우 |

## 설계 메모 — 기획서 대비 보강/디버깅

- **자동 닫는 괄호 + 자동 들여쓰기 + 자동완성 모두 ON** (`autoIndent: "full"`). `{`+Enter 시 한 탭
  들여쓴 줄 + 닫는 `}`가 IDE처럼 자동 생성된다. 표준 2칸 들여쓰기 스니펫은 그대로 목표와 맞고,
  구조가 복잡해 어긋나면 Ctrl/⌘+S 포맷으로 정렬.
- **오타 카운트가 자동 닫는 괄호에 강건** (`TypingState`): "사용자 입력으로 버퍼가 늘었는데 정타
  prefix가 전진하지 않으면" 1 오타. `(` → `()` 자동삽입은 prefix가 전진하므로 오타로 안 잡힘.
  → `scoring.test.ts` 의 "자동 닫는 괄호는 오타가 아니다" 케이스로 검증.
- **자동완성 수락 감지**: 한 번에 2글자 이상 순증 + 자동 닫는 괄호 쌍이 아니고 단어형이면 수락으로 판정 →
  콤보 점프·사운드·"탁!"·자동완성 카운트.
- **EOL 강제 LF** + 스니펫 `normalize()`, **Monaco worker 직접 연결**, **에러 표시 전부 OFF**.
- **포맷(Ctrl/⌘+S)** 은 `isFlush` 변경으로 들어와 채점에 영향 없이 기준만 재설정.

### 한계 (의도된 MVP 범위)

- **Java/C++/Python 자동완성은 약함**: Monaco 내장 언어서비스가 TS/JS뿐이라 나머지는 단어기반 제안만
  (문서에 이미 등장한 토큰만). prettier 포맷도 JS/TS만 지원.
- 카운트다운/리더보드/스니펫 직접 선택은 미구현 (후보 기능).
