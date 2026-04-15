# Frontend 인수인계 문서 (Vue + Vite)

이 문서는 `SoC Dynamic Power Dashboard` 프론트엔드 코드를 **다음 담당자가 빠르게 이해하고 바로 수정**할 수 있도록 만든 안내서입니다.

## 1) 이 프로젝트가 하는 일

이 화면은 아래 기능을 제공합니다.

- 타임라인 블록(VDD/CLK/IP_SCN)을 시각적으로 보여줌
- 마우스 위치에 따라 빨간 세로선 이동
- 클릭 시점 기준으로 동적전력/누설전력 계산
- 오른쪽 Properties에서 블록 속성 수정
- 추가 마법사로 IP/CLK/VDD/SCN 블록 추가
- 하단 Report 표 집계 표시

핵심 목표는 "시점(point) 기준 전력 계산"과 "블록 편집 UI"입니다.

## 2) 실행 방법

```bash
cd /Users/sonjiwon/Desktop/itda/frontend
npm install
npm run dev
```

빌드 확인:

```bash
npm run build
```

## 3) 폴더 구조 (현재 기준)

```text
frontend/
├─ src/
│  ├─ App.vue                         # 화면 조립(컨테이너) + 추가 마법사 모달
│  ├─ main.js
│  ├─ style.css                       # 전역 기본 스타일
│  ├─ styles/
│  │  └─ dashboard.css                # 대시보드 공통 스타일
│  ├─ components/
│  │  ├─ DashboardHeader.vue          # 상단 헤더
│  │  ├─ TopResultsPanel.vue          # 상단 계산 요약 카드
│  │  ├─ TimelineChart.vue            # 타임라인/빨간선/블록 렌더
│  │  ├─ RightPropertiesPanel.vue     # 우측 편집 패널
│  │  └─ ReportSection.vue            # 하단 리포트 표
│  ├─ composables/
│  │  └─ usePowerDashboard.js         # 상태/이벤트/계산 조합 오케스트레이터
│  ├─ constants/
│  │  └─ powerDashboardSeeds.js       # 프리셋/초기 시드 데이터
│  └─ features/
│     └─ powerDashboard/
│        ├─ format.js                 # 공통 숫자/문자 정규화 유틸
│        ├─ timelineFactory.js        # row/segment 생성 + 초기 타임라인
│        ├─ timelineLogic.js          # 리사이즈, 겹침 방지, 블록 정규화
│        ├─ calculationEngine.js      # 전력 계산/리포트 집계
│        └─ wizardHelpers.js          # 추가 마법사 보조 함수
```

## 4) 코드 흐름 (아주 쉽게)

1. `App.vue`가 각 화면 컴포넌트를 배치합니다.
2. `App.vue`는 `usePowerDashboard()`를 호출해 상태/함수를 받습니다.
3. 컴포넌트는 props로 데이터 받고, 이벤트를 emit 합니다.
4. 이벤트는 다시 `usePowerDashboard`로 들어와 상태를 바꿉니다.
5. 상태가 바뀌면 `computed` 계산값(`calculation`, `reportRows`)이 자동 갱신됩니다.

즉, **UI 컴포넌트는 보여주기 + 이벤트 전달**, **실제 로직은 composable/feature 모듈**에 있습니다.

## 5) 중요 상태(핵심 변수)

`usePowerDashboard.js` 안에서 특히 중요한 상태입니다.

- `timelineRows`: 화면에 보이는 블록 데이터 전체
- `selectedContext`: 현재 선택한 블록(row + segment)
- `selectedPercent`: 클릭 시점(%)
- `cursorPercent`: 마우스 위치(%)
- `calculation`: 선택 시점 계산 결과
- `ipSpecTable`, `pdSpecTable`: 계산용 입력 테이블

## 6) 전력 계산 위치

계산 로직은 여기로 모아놨습니다.

- `src/features/powerDashboard/calculationEngine.js`

주요 함수:

- `calculateAtPoint(...)`: 시점 기준 계산(동적/누설/총전력)
- `calculateSelectedBlockVoltageMv(...)`: 선택 블록의 mV 계산
- `buildReportRows(...)`: 하단 보고서 테이블 집계

추후 계산식이 바뀌면 이 파일부터 수정하면 됩니다.

## 7) 블록 드래그/리사이즈 위치

타임라인 블록의 길이 조절과 밀어내기 로직은 여기입니다.

- `src/features/powerDashboard/timelineLogic.js`

주요 함수:

- `applyResizeWithPush(...)`: 블록 겹침 없이 밀어내기/줄이기
- `normalizeSegmentRange(...)`: start/end 범위 보정
- `normalizeSupplyVoltage(...)`: VDD 값 보정

## 8) 자주 하는 수정 작업 가이드

### A. 새로운 SCN 프리셋 추가

1. `src/constants/powerDashboardSeeds.js`에서 `SCENARIO_PRESETS`에 항목 추가
2. 필요 시 `IP_SPEC_TABLE_SEED`에 해당 시나리오 스펙 추가

### B. 계산식 변경

1. `src/features/powerDashboard/calculationEngine.js` 수정
2. `npm run build`로 확인

### C. 블록 UI 모양 변경

1. `src/styles/dashboard.css`에서 `.segment`, `.resize-handle`, `.chart-wrap` 수정

### D. 우측 편집 항목 추가

1. `src/components/RightPropertiesPanel.vue`에 입력 UI 추가
2. `usePowerDashboard.js`에 상태/핸들러 연결

## 9) 인계자(주는 사람) 체크리스트

- [ ] `npm run build` 성공 상태로 전달
- [ ] 변경한 계산식/가정값 문서화
- [ ] 임시 Mock 데이터 여부 명확히 표시
- [ ] 큰 변경 후 `HANDOVER_KR.md` 최신화

## 10) 인수자(받는 사람) 시작 순서

1. `HANDOVER_KR.md` 먼저 읽기
2. `App.vue`로 화면 구성 확인
3. `usePowerDashboard.js`로 이벤트 흐름 확인
4. `calculationEngine.js`로 계산식 확인
5. 마지막으로 `timelineLogic.js`에서 리사이즈 규칙 확인

## 11) 트러블슈팅

### 빨간선이 안 움직일 때

- `TimelineChart.vue`의 `:ref="bindChartRef"` 확인
- `usePowerDashboard.js`의 `bindChartRef` 확인
- dev 서버 재시작

### 스타일 파일 못 찾을 때

- `App.vue`에서 `import './styles/dashboard.css'` 확인
- 파일 경로: `src/styles/dashboard.css` 존재 여부 확인

### 계산값이 이상할 때

- `ipSpecTable`, `pdSpecTable` 입력값 형식 점검
- `calculationEngine.js`에서 `conditionV`, `clockBaseMhz`, `powerMw` 매핑 확인

## 12) 마지막 메모

현재 구조는 "컴포넌트(표현)"와 "로직(계산/편집)"을 분리한 상태라, 유지보수 난이도가 이전보다 낮습니다.

- UI 문제: `components/`, `styles/`
- 계산 문제: `features/powerDashboard/calculationEngine.js`
- 블록 동작 문제: `features/powerDashboard/timelineLogic.js`

이 기준으로 접근하면 대부분 빠르게 해결됩니다.
