/** 공통 숫자 보정 유틸: 값을 최소/최대 범위 안으로 강제합니다. */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/** 퍼센트 입력 보정 유틸: 숫자화 후 0~100 범위로 제한합니다. */
export function clampPercent(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return clamp(n, 0, 100)
}

/** 소수점 한 자리 반올림이 필요한 타임라인 좌표(start/end)에서 사용합니다. */
export function roundOne(value) {
  return Math.round(value * 10) / 10
}

/** 화면 표시용 고정 소수점 포맷 함수입니다. */
export function fmt(number, digits = 2) {
  return Number(number).toFixed(digits)
}

/** 시나리오 키를 비교 가능하도록 정규화합니다. 예: SCN_1, scn1 -> SCN1 */
export function normalizeScenarioName(name) {
  return String(name || '').replace(/_/g, '').toUpperCase()
}

/** 클럭 타입 문자열을 비교 가능하도록 정규화합니다. */
export function normalizeClockType(name) {
  return String(name || '').trim().toUpperCase()
}

/** IP 라벨을 대응되는 PD 라벨로 변환합니다. 예: IP_A -> PD_A */
export function getPowerDomainFromIp(ipLabel) {
  const suffix = String(ipLabel || '').split('_').pop()
  if (!suffix) return 'PD_A'
  return `PD_${suffix}`
}
