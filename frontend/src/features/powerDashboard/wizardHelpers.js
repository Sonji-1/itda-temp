import { clampPercent, roundOne } from './format'

/** 같은 prefix(IP/CLK/VDD 등) 내에서 중복되지 않는 다음 라벨을 만듭니다. */
export function nextAvailableLabel(timelineRows, prefix) {
  const existing = new Set(timelineRows.map((row) => row.label))
  let seq = 1
  let candidate = `${prefix}_${seq}`
  while (existing.has(candidate)) {
    seq += 1
    candidate = `${prefix}_${seq}`
  }
  return candidate
}

/** 대상 IP 행에서 다음 SCN 이름(SCN_1, SCN_2 ...)을 자동 생성합니다. */
export function createScnName(row) {
  const used = row.segments
    .map((segment) => segment.name)
    .filter((name) => /^SCN_\d+$/i.test(name))
    .map((name) => Number(name.split('_')[1]))
  const next = used.length ? Math.max(...used) + 1 : 1
  return `SCN_${next}`
}

/** 새 SCN 블록을 행 끝에 붙일 때 기본 start/end 범위를 계산합니다. */
export function createAppendRange(row, width = 18, minSegmentWidth = 0.5) {
  if (!row.segments.length) return { start: 0, end: width }

  const lastEnd = Math.max(...row.segments.map((segment) => Number(segment.end) || 0))
  let start = roundOne(clampPercent(lastEnd + 1))
  let end = roundOne(clampPercent(start + width))

  if (end - start < minSegmentWidth) {
    start = 0
    end = width
  }

  return { start, end }
}

/** IP 스펙 테이블에 추가할 기본 행(초기값)을 생성합니다. */
export function createDefaultIpSpecRow(firstIpLabel = 'IP_A') {
  return {
    ip: firstIpLabel,
    scenario: 'SCN1',
    conditionV: 0.75,
    clockType: 'ACLK',
    clockBaseMhz: 1000,
    powerMw: 100
  }
}

/** PD 스펙 테이블에 추가할 기본 행(초기값)을 생성합니다. */
export function createDefaultPdSpecRow() {
  return {
    powerDomain: 'PD_A',
    voltageV: 0.75,
    corner: 'NN',
    leakageMw: 100
  }
}
