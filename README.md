# 단추 케이스 스튜디오

휴대폰 케이스에 단추를 붙여 꾸며 보는 웹 디자이너입니다. 케이스의 재질·무늬·색과 패치워크 조각을 고르고, 단추를 끌어다 배치한 뒤 PNG로 저장할 수 있습니다. 작업 내용은 브라우저 localStorage에 자동으로 저장됩니다.

## 실행

```bash
npm install
npm run dev      # http://localhost:3000
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 (포트 3000) |
| `npm run build` | `dist/`로 배포용 빌드 |
| `npm run preview` | 빌드 결과 미리보기 |
| `npm run lint` | oxlint 검사 |
| `npx tsc --noEmit` | 타입 검사 |

React 19, Vite 8, TypeScript 7을 쓰며, 그 밖의 런타임 의존성은 없습니다.

## 사용법

- **탭:** 케이스 · 단추 · 단추 샘플 · 디자인 샘플. 지금 열린 탭을 다시 누르면 설정 시트가 접힙니다.
- **단추 추가:** 미리보기 왼쪽 위 ＋ 버튼이나 단추 탭의 "＋ 새 단추"로 기본 단추를 추가하고, 단추 샘플 탭에서 골라 추가할 수도 있습니다. 단추 탭은 선택한 단추를 편집합니다.
- **미리보기:** 단추를 끌어 옮기고 손잡이로 크기를 바꿉니다. 빈 곳을 끌면 화면이 이동하고, 휠이나 두 손가락으로 확대합니다.
- **설정 시트(세로 화면):** 손잡이를 끌다 놓으면 접힘·중간·펼침 중 가까운 높이로 맞춰지고, 손잡이를 누르면 다음 높이로 바뀝니다. 단추를 끌거나 확대하는 동안에는 시트가 잠시 숨습니다.
- **패치워크 직접 자르기:** 케이스 위에 선을 그어 조각을 나누고, 조각을 탭해 천과 색을 바꿉니다.
- **단축키:**

| 키 | 동작 |
| --- | --- |
| Ctrl/Cmd + Z | 되돌리기 |
| Ctrl/Cmd + C / X / V | 단추 복사 / 잘라내기 / 붙여넣기 |
| Ctrl/Cmd + D | 단추 복제 |
| 방향키 (Shift) | 선택한 단추 이동 (크게 이동) |
| Delete / Backspace | 선택한 단추 삭제 |
| Esc | 선택 해제 |

## 구조

아래 층은 위 층을 모르고, import는 위에서 아래로만 합니다.

```
core → domain → render → store → canvas → ui → App
```

### 루트

```
버튼리/
├─ index.html        Vite 진입 HTML (#root)
├─ vite.config.ts    React 플러그인, 개발 서버 포트 3000
├─ tsconfig.json     TypeScript 설정
├─ package.json
└─ src/
```

### src/

```
src/
├─ main.tsx              React 루트 마운트
├─ App.tsx               최상위 레이아웃: Stage, Sheet, 탭, 토스트, 색 고르기 창
├─ index.css, App.css    전역 스타일
│
├─ core/                 앱을 모르는 순수 유틸
│  ├─ types.ts           공용 타입 (StudioState, Btn, Patchwork, ProductModel …)
│  ├─ color.ts           hex·rgb·hsv 변환, 섞기, 밝게/어둡게
│  ├─ path.ts            둥근 사각형, 카메라 구멍 경로
│  └─ random.ts          시드 난수(mulberry), 짧은 id
│
├─ domain/               DOM 없이 데이터와 계산만
│  ├─ models.ts          휴대폰 기종 목록과 치수, 직접 입력 크기 처리
│  ├─ catalog.ts         케이스·단추 재질, 무늬, 색 견본, 단추 프리셋
│  ├─ patchwork.ts       패치워크 팔레트, 배치 방식, 천 종류, 기본값
│  ├─ patchworkGeometry.ts  조각 다각형 계산, 조각 찾기, 이음선 맞추기, 단추 자동 배치
│  └─ designs.ts         시안 목록과 시안을 상태로 바꾸는 함수
│
├─ render/               캔버스에 그리기. 상태는 인자로 받음
│  ├─ scene.ts           미리보기 한 장면 전체(케이스, 단추, 선택 표시, 자르기 선)
│  ├─ case.ts            케이스 본체: 재질, 무늬, 스티치, 패치워크
│  ├─ camera.ts          카메라 섬
│  ├─ button.ts          단추 하나 (모양, 재질, 구멍, 실)
│  ├─ pattern.ts         단추·케이스 무늬
│  ├─ patchFill.ts       패치워크 조각 하나 채우기 (천 질감, 사진)
│  ├─ noise.ts           질감용 노이즈·블러
│  ├─ images.ts          사진 천 이미지 캐시
│  └─ redraw.ts          이미지 로드 등으로 다시 그려야 할 때 알리는 신호
│
├─ store/                상태와 상태 변경
│  ├─ studio.ts          문서 상태 S, 세션 상태 ui, 구독(useStudio), 되돌리기, 저장, 토스트
│  └─ actions.ts         상태를 바꾸는 함수 전부 (단추·패치·시안 적용·PNG 저장 …)
│
├─ canvas/               미리보기 캔버스 연결
│  ├─ viewport.ts        줌·이동, 화면 크기 맞춤, 그리기 예약(requestRender/renderNow)
│  └─ pointer.ts         끌기, 크기 조절, 두 손가락 확대, 자르기 입력
│
└─ ui/                   React 컴포넌트
   ├─ Stage.tsx          미리보기 영역: 캔버스, 도구 막대, 줌 바, 단추 FAB
   ├─ PatchEditCard.tsx  조각을 누르면 미리보기 아래에 뜨는 편집 카드(천, 바탕색·무늬색). 자르기 모드에서는 자르기 도구 막대도 표시
   ├─ Sheet.tsx          설정 시트와 크기 조절 막대(Splitter)
   ├─ Segments.tsx       시트 안 세그먼트 탭
   ├─ CasePane.tsx       케이스 탭: 패치워크, 무늬, 재질, 색, 기종
   ├─ ButtonPane.tsx     단추 탭: 모양, 재질, 무늬, 실, 위치
   ├─ Galleries.tsx      디자인 샘플 탭, 단추 샘플 탭
   ├─ ColorPicker.tsx    색 고르기 창 (채도·밝기, 색상, 색 코드, 최근 색)
   ├─ colorPickerState.ts  색 고르기 창 열기/닫기 상태
   ├─ controls.tsx       공용 입력: Chips, ColorButton, Swatches, Thumb, NumberField, Icon
   ├─ thumbs.ts          썸네일 그리기 함수
   ├─ useShortcuts.ts    키보드 단축키
   └─ useStoredFlag.ts   localStorage에 저장되는 켜짐/꺼짐 값
```

- **상태 흐름:** UI와 포인터 입력은 `store/actions.ts`의 함수만 부릅니다. 액션이 상태를 바꾸고 `notify()`를 호출하면, 컴포넌트는 `useStudio()`(`useSyncExternalStore`)로 다시 그려지고 캔버스는 다음 프레임에 다시 그려집니다.
- **localStorage 키:**
  - 문서: `button-case-studio-v1`
  - 화면 설정: `bcs-sheet-level`, `bcs-sheet-w`, `bcs-tools-open`, `bcs-zoombar-hidden`
  - 최근 색: `bcs-recent-colors`
- **타입 검사 제외:** `render/`의 픽셀 계산 파일 일부는 `// @ts-nocheck`입니다. 대신 밖으로 내보내는 함수에는 타입을 붙여 두었습니다.
