# 프로그램 구조

규칙과 화면을 나눈다. `engine/`과 `games/*.ts`는 화면 없이 시험할 수 있는 순수 함수다.

| 위치 | 하는 일 |
|---|---|
| `src/types/` | 공통 타입 |
| `src/engine/` | 한국 날짜, 난이도, 하루 다섯 게임, 여행 거리 |
| `src/games/*.ts` | 게임별 문제 만들기와 채점 |
| `src/games/views/` | 게임별 조작 화면 |
| `src/games/registry.ts` | 게임을 공통 화면에 연결하는 약속(`GameDef`) |
| `src/storage/` | IndexedDB, 보상 지급, 백업과 복원 |
| `src/services/` | 저장소와 화면을 잇는 상태(Zustand), 이미지 경로, 음성, 배경음악 |
| `src/pages/`, `src/components/` | 화면 |
| `src/styles/tokens.css` | DESIGN_SYSTEM 1장의 값 |

## 한 문제의 흐름

`play` → 정답이면 `solved`. 첫 오답이면 `hint`에서 다시 해 보거나 풀이를 본다. 두 번째 오답이면 `solution`. 카드는 끝까지 찾으므로 항상 `solved`로 끝나고, 뒤집은 횟수로 첫 시도 결과를 정한다.

힌트, 풀이, 일시정지, 승급 제안, 저장은 `pages/Play.tsx`와 `services/store.ts`가 모두 맡는다. 게임 화면은 채점 결과만 `submit`으로 알린다.

## 게임을 추가하는 방법

1. `src/games/`에 `make`와 채점 함수를 만들고 시험을 쓴다.
2. `src/games/views/`에 화면과 `GameDef`를 만든다.
3. `registry.ts`의 `DEFS`에 넣고, 일일 게임이면 `player.ts`가 쓰는 목록을 `DAILY_MIN` 등으로 바꾼다.

## 지킬 것

- 보상은 `storage/progress.ts`에서만 지급한다.
- 저장이 끝나기 전에는 결과 화면으로 가지 않는다. 실패하면 ‘저장하지 못했어요’와 다시 시도가 나온다.
- 이미지 경로는 `services/assets.ts`에만 둔다. 바꾸면 ASSET_SPEC.md도 함께 고친다.
- 이미지가 없어도 모든 버튼과 문제를 쓸 수 있어야 한다.
- 새 버전은 홈에서 이용자가 고를 때만 적용한다.
- 그림은 `assets/`, 코드 묶음은 `app/`에 나온다. 그림은 이름이 그대로여도 내용이 바뀌면 새로 받는다. `vite.config.ts`의 `dontCacheBustURLsMatching`을 지우면 옛 그림이 계속 남는다.

## 소리

- 배경음악은 음원 파일이 아니라 `engine/tunes.ts`에 직접 쓴 악보다. 앱이 기기에서 한 바퀴를 소리로 만들어 되풀이한다. 그래서 내려받을 파일이 없고 오프라인에서도 나온다.
- 곡은 셋이다. `walk`는 홈과 여행 지도, `think`는 외우고 생각하는 게임, `play`는 청기백기에 쓴다. 바꾸려면 악보만 고친다.
- 효과음은 `services/sfx.ts`가 그 자리에서 만든다. ‘효과음’ 설정으로 끈다.
- 구령과 안내는 기기에 있는 한국어 음성으로 읽는다. 읽는 동안 음악을 줄인다. 음성이 없는 기기에서는 글만 나온다.
- 브라우저 규칙 때문에 소리는 화면을 한 번 누른 뒤부터 난다. 다른 앱으로 가면 음악을 멈춘다.
