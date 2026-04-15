import {
  getPowerDomainFromIp,
  normalizeClockType,
  normalizeScenarioName
} from './format'
import { findActiveSegment } from './timelineLogic'

/** 현재 시점에서 활성 VDD 블록 전압을 가져옵니다. 없으면 기본값(defaultVddV) 사용 */
function getActiveVddV(timelineRows, point, defaultVddV) {
  const activeSupplySegments = timelineRows
    .filter((row) => row.category === 'supply')
    .map((row) => findActiveSegment(row, point))
    .filter(Boolean)

  if (!activeSupplySegments.length) return defaultVddV

  const segmentWithV = activeSupplySegments.find((segment) => Number.isFinite(segment.voltageV))
  return segmentWithV ? Number(segmentWithV.voltageV) : defaultVddV
}

/** 현재 시점에서 활성 CLK 블록을 찾아 타입/주파수를 반환합니다. */
function findActiveClockInfo(timelineRows, point) {
  const activeClock = timelineRows
    .filter((row) => row.category === 'clock')
    .map((row) => findActiveSegment(row, point))
    .find(Boolean)

  if (!activeClock) {
    return { clockType: 'ACLK', clockMhz: 100 }
  }

  return {
    clockType: normalizeClockType(activeClock.name),
    clockMhz: Number(activeClock.params?.freqMhz) || 100
  }
}

/** IP/SCN/CLK 조건에 맞는 스펙 행을 찾아 반환합니다. */
function findIpSpec(ipSpecTable, ipLabel, scenarioName, clockType) {
  const scenarioKey = normalizeScenarioName(scenarioName)
  const clockKey = normalizeClockType(clockType)

  return (
    ipSpecTable.find((row) => (
      String(row.ip || '').toUpperCase() === String(ipLabel || '').toUpperCase()
      && normalizeScenarioName(row.scenario) === scenarioKey
      && normalizeClockType(row.clockType) === clockKey
    )) || null
  )
}

/** 전압값이 가장 가까운 누설전력(leakage) 행을 찾아 mW를 반환합니다. */
function findLeakageMw(pdSpecTable, powerDomain, voltageV) {
  const list = pdSpecTable.filter(
    (row) => String(row.powerDomain || '').toUpperCase() === String(powerDomain || '').toUpperCase()
  )
  if (!list.length) return 0

  const nearest = list
    .map((row) => ({ row, diff: Math.abs(Number(row.voltageV) - Number(voltageV)) }))
    .sort((a, b) => a.diff - b.diff)[0]?.row

  return Number(nearest?.leakageMw) || 0
}

/** 스펙이 없는 경우 사용할 간이 CMOS 동적전력 계산식입니다. */
function calcFallbackPowerMw(segment, activeVddV, clockMhz) {
  if (!segment.params) return 0
  const params = segment.params
  const cF = params.capPf * 1e-12
  const fHz = clockMhz * 1e6
  const pW = params.alpha * cF * (activeVddV ** 2) * fHz * params.load
  return pW * 1e3
}

/**
 * 특정 시점(point)의 전력 계산 메인 함수입니다.
 * 1) 활성 VDD/CLK/SCN 블록 탐색
 * 2) IP 스펙 기반 동적전력 계산 (없으면 fallback 계산)
 * 3) PD 스펙 기반 누설전력 합산
 * 4) 요약 지표(total, usagePercent 등) 반환
 */
export function calculateAtPoint({ point, timelineRows, ipSpecTable, pdSpecTable, defaultVddV }) {
  const activeVddV = getActiveVddV(timelineRows, point, defaultVddV)
  const activeClock = findActiveClockInfo(timelineRows, point)

  const activeRows = timelineRows
    .map((row) => ({ row: row.label, category: row.category, segment: findActiveSegment(row, point) }))
    .filter((entry) => entry.segment)

  const dynamicRows = activeRows
    .filter((entry) => entry.category === 'ip')
    .map((entry) => {
      const scenario = entry.segment.name
      const spec = findIpSpec(ipSpecTable, entry.row, scenario, activeClock.clockType)

      let dynamicMw = 0
      let conditionV = 0
      let baseClockMhz = 0
      let basePowerMw = 0
      let load = 1

      if (spec) {
        conditionV = Number(spec.conditionV) || activeVddV
        baseClockMhz = Number(spec.clockBaseMhz) || activeClock.clockMhz || 1
        basePowerMw = Number(spec.powerMw) || 0
        const voltageScale = conditionV > 0 ? (activeVddV / conditionV) ** 2 : 0
        const freqScale = baseClockMhz > 0 ? (activeClock.clockMhz / baseClockMhz) : 0
        dynamicMw = basePowerMw * voltageScale * freqScale
        load = 1
      } else {
        dynamicMw = calcFallbackPowerMw(entry.segment, activeVddV, activeClock.clockMhz)
        load = Number(entry.segment.params?.load) || 0.5
      }

      const pd = getPowerDomainFromIp(entry.row)
      const leakageMw = findLeakageMw(pdSpecTable, pd, activeVddV)
      const totalMw = dynamicMw + leakageMw
      const voltageUsedV = activeVddV * Math.sqrt(Math.max(0, load))
      const voltageUsedMv = voltageUsedV * 1000

      return {
        row: entry.row,
        scenario,
        powerMw: dynamicMw,
        leakageMw,
        totalMw,
        conditionV,
        baseClockMhz,
        activeClockMhz: activeClock.clockMhz,
        clockType: activeClock.clockType,
        basePowerMw,
        alpha: Number(entry.segment.params?.alpha) || 0,
        capPf: Number(entry.segment.params?.capPf) || 0,
        freqMhz: Number(entry.segment.params?.freqMhz) || 0,
        load,
        voltageUsedV,
        voltageUsedMv
      }
    })

  const totalPowerMw = dynamicRows.reduce((sum, item) => sum + item.powerMw, 0)
  const totalLeakageMw = dynamicRows.reduce((sum, item) => sum + item.leakageMw, 0)
  const totalOverallMw = totalPowerMw + totalLeakageMw
  const usageRatio = totalOverallMw > 0 ? totalPowerMw / totalOverallMw : 0

  return {
    point,
    dynamicRows,
    totalPowerMw,
    totalLeakageMw,
    totalOverallMw,
    activeVddV,
    equivalentVoltage: activeVddV,
    equivalentVoltageMv: activeVddV * 1000,
    usagePercent: usageRatio * 100,
    activeClock
  }
}

/** 우측 패널에 표시할 선택 블록의 mV 사용량을 계산합니다. */
export function calculateSelectedBlockVoltageMv({ selectedContext, calculation, defaultVddV }) {
  if (!selectedContext) return null
  if (selectedContext.row.category === 'supply') return null
  if (!selectedContext.segment.params) return null

  const activeVdd = calculation.activeVddV || defaultVddV
  return activeVdd * Math.sqrt(selectedContext.segment.params.load) * 1000
}

/**
 * Report 표용 집계 데이터를 생성합니다.
 * - Scenario 순서대로
 * - Domain별 최대/최소/평균
 * - IP별 합산 문자열
 */
export function buildReportRows({ ipSpecTable, powerDomains, fmt }) {
  const scenarioOrder = []
  const scenarioSeen = new Set()

  for (const row of ipSpecTable) {
    const key = normalizeScenarioName(row.scenario)
    if (!key || scenarioSeen.has(key)) continue
    scenarioSeen.add(key)
    scenarioOrder.push(key)
  }

  const rows = []

  for (const scenarioKey of scenarioOrder) {
    powerDomains.forEach((domain, domainIndex) => {
      const matchedIpSpecs = ipSpecTable.filter((row) => {
        const sameScenario = normalizeScenarioName(row.scenario) === scenarioKey
        const rowDomain = getPowerDomainFromIp(row.ip)
        return sameScenario && rowDomain === domain
      })

      const powers = matchedIpSpecs.map((row) => Number(row.powerMw) || 0)
      const maxMw = powers.length ? Math.max(...powers) : null
      const minMw = powers.length ? Math.min(...powers) : null
      const avgMw = powers.length ? powers.reduce((sum, value) => sum + value, 0) / powers.length : null

      const ipAgg = {}
      for (const row of matchedIpSpecs) {
        const ip = String(row.ip || '').trim().toUpperCase()
        if (!ipAgg[ip]) ipAgg[ip] = 0
        ipAgg[ip] += Number(row.powerMw) || 0
      }

      const ipPowerText = Object.entries(ipAgg)
        .map(([ip, sum]) => `${ip}: ${fmt(sum, 1)}mW`)
        .join(' / ')

      rows.push({
        scenario: domainIndex === 0 ? scenarioKey : '',
        domain,
        maxMw,
        minMw,
        avgMw,
        ipPowerText: ipPowerText || '-'
      })
    })
  }

  return rows
}
