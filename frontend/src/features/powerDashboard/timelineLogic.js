import { clamp, clampPercent, roundOne } from './format'

/** 행 내부 블록을 start 기준 오름차순 정렬합니다. */
export function sortRowSegments(row) {
  row.segments.sort((a, b) => a.start - b.start)
}

/** rowId로 타임라인 행을 조회합니다. */
export function getRowById(timelineRows, rowId) {
  return timelineRows.find((row) => row.id === rowId) || null
}

/** segmentId로 특정 행의 블록을 조회합니다. */
export function getSegmentById(row, segmentId) {
  if (!row) return null
  return row.segments.find((segment) => segment.id === segmentId) || null
}

/** alpha/cap/freq/load 입력값을 계산 가능한 범위로 보정합니다. */
export function normalizeParams(params) {
  if (!params) return
  params.alpha = clamp(Number(params.alpha) || 0, 0, 1)
  params.capPf = clamp(Number(params.capPf) || 0, 0, 1_000_000)
  params.freqMhz = clamp(Number(params.freqMhz) || 0, 0, 1_000_000)
  params.load = clamp(Number(params.load) || 0, 0, 1)
}

/** VDD 블록 전압값을 유효 범위(0~5V)로 보정합니다. */
export function normalizeSupplyVoltage(segment, defaultVddV) {
  const raw = Number(segment.voltageV)
  segment.voltageV = clamp(Number.isFinite(raw) ? raw : defaultVddV, 0, 5)
}

/**
 * 블록의 start/end를 정규화합니다.
 * - 퍼센트 범위: 0~100
 * - 최소 길이: minSegmentWidth 이상
 * - supply 블록이면 voltage도 함께 보정
 */
export function normalizeSegmentRange(segment, { changedField = 'start', minSegmentWidth, defaultVddV }) {
  segment.start = roundOne(clampPercent(segment.start))
  segment.end = roundOne(clampPercent(segment.end))

  if (segment.end - segment.start < minSegmentWidth) {
    if (changedField === 'start') {
      segment.end = roundOne(clampPercent(segment.start + minSegmentWidth))
    } else {
      segment.start = roundOne(clampPercent(segment.end - minSegmentWidth))
    }
  }

  if (segment.voltageV !== null) {
    normalizeSupplyVoltage(segment, defaultVddV)
  }
}

/**
 * 블록 리사이즈 시 겹침 없이 \"밀어내기\" 규칙을 적용합니다.
 * - 오른쪽으로 늘어나 이웃과 겹치면: 이웃의 오른쪽 끝은 고정, 시작점만 이동(폭 감소)
 * - 왼쪽으로 늘어나 이웃과 겹치면: 이웃의 왼쪽 끝은 고정, 끝점만 이동(폭 감소)
 */
export function applyResizeWithPush(row, { segmentId, edge, targetPercent, minSegmentWidth, defaultVddV }) {
  sortRowSegments(row)
  const index = row.segments.findIndex((segment) => segment.id === segmentId)
  if (index < 0) return

  const segment = row.segments[index]
  const prev = index > 0 ? row.segments[index - 1] : null
  const next = index < row.segments.length - 1 ? row.segments[index + 1] : null

  if (edge === 'end') {
    let desiredEnd = roundOne(clamp(targetPercent, segment.start + minSegmentWidth, 100))

    if (next && desiredEnd > next.start) {
      const overlap = roundOne(desiredEnd - next.start)
      const nextWidth = roundOne(next.end - next.start)
      const nextShrinkable = roundOne(Math.max(0, nextWidth - minSegmentWidth))
      const shrink = Math.min(overlap, nextShrinkable)

      // 다음 블록의 오른쪽 끝은 유지하고 시작점만 이동
      next.start = roundOne(next.start + shrink)

      const unresolved = roundOne(overlap - shrink)
      if (unresolved > 0) {
        desiredEnd = roundOne(desiredEnd - unresolved)
      }
    }

    segment.end = roundOne(clamp(desiredEnd, segment.start + minSegmentWidth, 100))
  } else {
    let desiredStart = roundOne(clamp(targetPercent, 0, segment.end - minSegmentWidth))

    if (prev && desiredStart < prev.end) {
      const overlap = roundOne(prev.end - desiredStart)
      const prevWidth = roundOne(prev.end - prev.start)
      const prevShrinkable = roundOne(Math.max(0, prevWidth - minSegmentWidth))
      const shrink = Math.min(overlap, prevShrinkable)

      // 이전 블록의 왼쪽 끝은 유지하고 끝점만 이동
      prev.end = roundOne(prev.end - shrink)

      const unresolved = roundOne(overlap - shrink)
      if (unresolved > 0) {
        desiredStart = roundOne(desiredStart + unresolved)
      }
    }

    segment.start = roundOne(clamp(desiredStart, 0, segment.end - minSegmentWidth))
  }

  normalizeSegmentRange(segment, { changedField: edge, minSegmentWidth, defaultVddV })
  if (prev) normalizeSegmentRange(prev, { changedField: 'end', minSegmentWidth, defaultVddV })
  if (next) normalizeSegmentRange(next, { changedField: 'start', minSegmentWidth, defaultVddV })
  sortRowSegments(row)
}

/** 블록 내부 라벨 문자열을 화면 표시용으로 구성합니다. */
export function segmentDisplayText(row, segment, { defaultVddV, fmt }) {
  if (row.category === 'supply') {
    const voltage = Number.isFinite(segment.voltageV) ? segment.voltageV : defaultVddV
    return `${segment.name} ${fmt(voltage, 2)}V`
  }
  return segment.name
}

/** 특정 시점(point)에 활성화된 블록(가장 나중 시작한 블록)을 찾습니다. */
export function findActiveSegment(row, point) {
  const active = row.segments.filter((segment) => point >= segment.start && point <= segment.end)
  if (!active.length) return null
  return active.sort((a, b) => b.start - a.start)[0]
}
