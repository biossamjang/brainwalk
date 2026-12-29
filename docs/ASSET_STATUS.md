# 이미지 상태

[이미지 명세](ASSET_SPEC.md) 기준 총 127개(필수 125개, 연결 대기 2개). 2026-12-29 솔리테어 아이콘 교체 및 솔리테어·색 물 나누기 배경 추가. 2026-12-29 색 물 나누기 아이콘 교체, 타일 매치 아이콘과 게임판 배경 2개 추가. 2026-12-28 기존 29개 교체 및 상품 6개 추가. 이후 상품 8개를 추가해 총 20종으로 확대. 외부 사진·글꼴은 사용하지 않았다. 풍경과 엽서는 창작 일러스트다.

| 묶음 | 개수 | 상태 | 만든 이·도구 | 사용 권한 |
|---|---:|---|---|---|
| `backgrounds/bg_home` | 1 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `characters/sandeul_*` | 3 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/game_01~05` | 5 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/game_06~07` | 2 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/game_08~09` | 2 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/game_13` | 1 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/game_10` | 1 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/game_14` | 1 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `backgrounds/bg_market`, `backgrounds/bg_mahjong` | 2 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/game_12` | 1 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `backgrounds/bg_cards`, `backgrounds/bg_water` | 2 | 제작 완료 · 연결 대기 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/game_11` | 1 | 제작 완료 | Claude, 도형 | 직접 제작 |
| `tiles/*` | 34 | 제작 완료 | Claude, 도형 | 전통 마작 문양을 직접 그림. 한자는 Noto Serif CJK(SIL OFL) |
| `icons/*.svg` | 5 | 제작 완료 | GPT, SVG | 직접 제작 |
| `items/*` | 20 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `cities/city_01~15` | 15 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `postcards/postcard_01~09, 11~15` | 14 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `postcards/postcard_10` | 1 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `postcards/rest_01~10` | 10 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `postcards/special_01~04` | 4 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |
| `icons/app_192·512` | 2 | 제작 완료 | GPT, ImageGen | 프로젝트용 생성 이미지 |

## 그릴 때 참고할 화면 정보

- `bg_home`은 화면 위쪽 약 230~330px에만 보인다. 1080×1920 중 **위에서 약 1/3**이 보이는 부분이고, 왼쪽 위에는 제목이, 아래쪽에는 여행 막대가 올라간다.
- 산들이는 오른쪽을 보게 그린다. 여행 막대 위를 왼쪽에서 오른쪽으로 걷는다.
- 메뉴 아이콘은 모양만 쓰고 색은 코드가 칠한다. 한 가지 색으로 그린다.
