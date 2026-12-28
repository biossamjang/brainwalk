# 데이터 구조

IndexedDB `brainwalk`, 버전 1. 기획안 09장의 저장소에 현재 단계를 담는 `levels`를 더했다.

| 저장소 | 키 | 내용 |
|---|---|---|
| `dailyPlan` | `[userId, day]` | 그날의 게임 5개와 순서 |
| `sessions` | `id` | 하고 있는 판. 문제와 조작 상태를 통째로 저장해 이어하기에 쓴다 |
| `results` | `[sessionId, question]` | 문제별 첫 시도 결과 |
| `rewards` | `[userId, type, period, target]` | 보상 장부 |
| `travel` | `userId` | 여행 회차와 누적 거리 |
| `levels` | `[userId, gameId, gameMode]` | 게임과 모드별 단계, 최근 5문제, 연속 오답 수 |
| `settings` | `userId` | 글자 크기, 배경음악(`music`), 구령(`call`), 안내 읽기(`sound`), 시간 제한, 단계 고정. 0.4.0 전 기록에는 `music`·`call`이 없으며 켜진 것으로 본다 |

## 보상 키

| 보상 | type | period | target | 거리 |
|---|---|---|---|---:|
| 첫 접속 | `visit` | 날짜 | `app` | 1 |
| 게임 한 종 | `game` | 날짜 | 게임 ID | 1 |
| 다섯 종 완주 | `allFive` | 날짜 | `bonus` | 4 |
| 주 3·5·7일 | `weekDays` | 월요일 날짜 | `days3`·`days5`·`days7` | 0·10·0 |
| 주간 7종 | `weekVariety` | 월요일 날짜 | `games7` | 0 |
| 도시·휴게소 | `city`·`rest` | `round1` | `city_02`, `rest60` 등 | 0 |

## 트랜잭션

- **판 완료:** 판, 보상, 거리, 도착을 한 번에 저장한다. 하나라도 실패하면 모두 되돌린다.
- **문제 답:** 첫 시도 결과, 단계, 판을 한 번에 저장한다. 두 탭에서 같은 문제를 저장해도 난이도에는 한 번만 반영한다.
- **복원:** 지우기와 넣기를 한 번에 한다. 실패하면 기존 기록이 남는다.

도시 보상은 `REWARD_LIMIT_KM`(시제품 70km)까지만 준다. 이 값을 늘리면 쌓아 둔 거리의 보상이 다음 접속 때 지급된다.

## 백업 파일

`{ format, version, exportedAt, userId, data }` 형식의 JSON이다. 불러올 때 형식, 버전, 저장소별 필수 항목, 이용자 ID, 보상 합계와 누적 거리의 일치를 확인한다.

## 버전을 올릴 때

`storage/db.ts`의 `upgrade`에 새 블록을 추가하고, 이미 배포한 블록은 고치지 않는다. 옛 백업을 불러오는 변환과 시험도 함께 만든다.
