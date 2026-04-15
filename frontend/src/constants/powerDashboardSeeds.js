// 타임라인 좌표 계산과 초기 VDD 값에 사용하는 공통 기본값
export const DEFAULT_VDD_V = 1.0
export const AXIS_OFFSET_PX = 120
export const MIN_SEGMENT_WIDTH = 0.5

// 우측 편집 패널에서 CLK/SCN 타입을 바꿀 때 적용되는 프리셋 라이브러리
export const CLOCK_PRESETS = {
  ACLK: { alpha: 0.82, capPf: 140, freqMhz: 600, load: 0.58 },
  PCLK: { alpha: 0.76, capPf: 185, freqMhz: 800, load: 0.72 }
}

export const SCENARIO_PRESETS = {
  SCN_1: { alpha: 0.48, capPf: 210, freqMhz: 520, load: 0.42 },
  SCN_2: { alpha: 0.66, capPf: 265, freqMhz: 720, load: 0.78 },
  SCN_3: { alpha: 0.71, capPf: 325, freqMhz: 840, load: 0.84 }
}

// \"IP 스펙 입력\" 목업 테이블 초기 데이터
export const IP_SPEC_TABLE_SEED = [
  { ip: 'IP_A', scenario: 'SCN1', conditionV: 1.05, clockType: 'ACLK', clockBaseMhz: 2000, powerMw: 4500 },
  { ip: 'IP_A', scenario: 'SCN1', conditionV: 1.05, clockType: 'PCLK', clockBaseMhz: 300, powerMw: 30 },
  { ip: 'IP_A', scenario: 'SCN2', conditionV: 0.76, clockType: 'ACLK', clockBaseMhz: 1500, powerMw: 1000 },
  { ip: 'IP_A', scenario: 'SCN2', conditionV: 0.76, clockType: 'PCLK', clockBaseMhz: 150, powerMw: 20 },
  { ip: 'IP_A', scenario: 'SCN3', conditionV: 0.55, clockType: 'ACLK', clockBaseMhz: 100, powerMw: 5 },
  { ip: 'IP_A', scenario: 'SCN3', conditionV: 0.55, clockType: 'PCLK', clockBaseMhz: 10, powerMw: 1 },
  { ip: 'IP_B', scenario: 'SCN1', conditionV: 0.76, clockType: 'ACLK', clockBaseMhz: 1800, powerMw: 7000 },
  { ip: 'IP_B', scenario: 'SCN1', conditionV: 0.76, clockType: 'PCLK', clockBaseMhz: 200, powerMw: 30 },
  { ip: 'IP_B', scenario: 'SCN2', conditionV: 0.71, clockType: 'ACLK', clockBaseMhz: 1500, powerMw: 1500 },
  { ip: 'IP_B', scenario: 'SCN2', conditionV: 0.71, clockType: 'PCLK', clockBaseMhz: 150, powerMw: 20 },
  { ip: 'IP_B', scenario: 'SCN3', conditionV: 0.55, clockType: 'ACLK', clockBaseMhz: 100, powerMw: 5 },
  { ip: 'IP_B', scenario: 'SCN3', conditionV: 0.55, clockType: 'PCLK', clockBaseMhz: 10, powerMw: 1 }
]

// \"PD 스펙 입력\" 목업 테이블 초기 데이터
export const PD_SPEC_TABLE_SEED = [
  { powerDomain: 'PD_A', voltageV: 0.75, corner: 'NN', leakageMw: 2000 },
  { powerDomain: 'PD_A', voltageV: 0.7, corner: 'NN', leakageMw: 1000 },
  { powerDomain: 'PD_A', voltageV: 0.65, corner: 'NN', leakageMw: 700 },
  { powerDomain: 'PD_A', voltageV: 0.6, corner: 'NN', leakageMw: 500 },
  { powerDomain: 'PD_A', voltageV: 0.55, corner: 'NN', leakageMw: 400 },
  { powerDomain: 'PD_A', voltageV: 0.5, corner: 'NN', leakageMw: 300 },
  { powerDomain: 'PD_B', voltageV: 0.75, corner: 'NN', leakageMw: 1000 },
  { powerDomain: 'PD_B', voltageV: 0.7, corner: 'NN', leakageMw: 800 },
  { powerDomain: 'PD_B', voltageV: 0.65, corner: 'NN', leakageMw: 700 },
  { powerDomain: 'PD_B', voltageV: 0.6, corner: 'NN', leakageMw: 500 },
  { powerDomain: 'PD_B', voltageV: 0.55, corner: 'NN', leakageMw: 400 },
  { powerDomain: 'PD_B', voltageV: 0.5, corner: 'NN', leakageMw: 300 }
]
