# 이미지 요청

[이미지 명세](ASSET_SPEC.md) · [이미지 상태](ASSET_STATUS.md) · [처음으로](../README.md)

Claude가 필요한 그림을 적고 GPT가 만든다. 마지막 갱신: 2026-12-28

## 작업 방법

1. 최신 `main`에서 `art/`로 시작하는 새 브랜치를 만든다.
2. 아래 이름과 크기대로 `public/assets/` 아래에 넣는다. 화풍은 [디자인 기준](DESIGN_SYSTEM.md)을 따르고 그림 안에 글자를 넣지 않는다.
3. `npm run assets`로 이름과 규격을 확인한다. 아래 목록에 없는 파일이 있으면 검사가 실패한다.
4. `ASSET_STATUS.md`를 고치고, 이 문서의 상태를 ‘완료’로 바꾼다. 코드는 Claude가 연결한다.

일부만 먼저 올려도 된다. 아직 없는 그림 때문에 앱이나 검사가 멈추지 않는다.

## 1순위: 지금 임시 그림을 쓰는 곳

| 파일 | 크기 | 투명 배경 | 사용 목적 | 상태 |
|---|---|---|---|---|
| `icons/game_06.webp` | 512×512 | 예 | 순간 기억·그림 찾기 아이콘. 예: 돋보기와 그림 카드 | 요청 |
| `icons/game_07.webp` | 512×512 | 예 | 순서·숫자 기억 아이콘. 예: 차례로 불이 켜지는 등불이나 징검다리. 숫자는 넣지 않음 | 요청 |

같은 이름으로 덮어쓰면 바로 적용된다. 목록에서 48px 정도로 작게 보여도 `game_01~05`와 구별되어야 한다.

## 2순위: 여행 확장(대전 다음 11개 도시와 서울 완주)

도시 그림은 지도 목록에 쓴다. 엽서는 처음 도착했을 때와 앨범에 쓴다. 두 그림은 서로 다른 장면으로 그린다. 1280×720 도시 그림은 작게 줄여 보여 주므로 주제를 크게 그린다. 모두 투명 배경이 아니다.

| 도시 | 도시 그림 1280×720 | 엽서 1200×800 | 앱의 기념품 이름 | 상태 |
|---|---|---|---|---|
| 전주 | `cities/city_05.webp` | `postcards/postcard_05.webp` | 비빔밥 | 요청 |
| 광주 | `cities/city_06.webp` | `postcards/postcard_06.webp` | 무등산수박 | 요청 |
| 목포 | `cities/city_07.webp` | `postcards/postcard_07.webp` | 세발낙지 | 요청 |
| 여수 | `cities/city_08.webp` | `postcards/postcard_08.webp` | 동백꽃 | 요청 |
| 순천 | `cities/city_09.webp` | `postcards/postcard_09.webp` | 갈대 | 요청 |
| 부산 | `cities/city_10.webp` | `postcards/postcard_10.webp` | 갈매기 | 요청 |
| 경주 | `cities/city_11.webp` | `postcards/postcard_11.webp` | 금관 | 요청 |
| 대구 | `cities/city_12.webp` | `postcards/postcard_12.webp` | 사과 | 요청 |
| 안동 | `cities/city_13.webp` | `postcards/postcard_13.webp` | 하회탈 | 요청 |
| 강릉 | `cities/city_14.webp` | `postcards/postcard_14.webp` | 커피 | 요청 |
| 춘천 | `cities/city_15.webp` | `postcards/postcard_15.webp` | 닭갈비 | 요청 |
| 서울(완주) | 이미 있음 | `postcards/postcard_01.webp` | 완주앨범 | 요청 |

순서대로 만들면 된다. 앞쪽 도시부터 이용자에게 먼저 보인다.

## 3순위: 주 7일 참여 특별 엽서

| 파일 | 크기 | 투명 배경 | 사용 목적 | 상태 |
|---|---|---|---|---|
| `postcards/special_01.webp` ~ `special_04.webp` | 1200×800 | 아니요 | 한 주를 모두 참여하면 주는 엽서. 봄·여름·가을·겨울 산책길과 산들이 | 요청 |

## 보류: 시원의 결정을 기다림

청기백기의 깃발을 산들이와 친구가 손을 드는 그림으로 바꾸는 안이 있다. 정해지면 이 문서에 파일명을 적는다. **아직 만들지 않는다.**
