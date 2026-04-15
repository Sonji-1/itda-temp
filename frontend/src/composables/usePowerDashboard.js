import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  AXIS_OFFSET_PX,
  CLOCK_PRESETS,
  DEFAULT_VDD_V,
  IP_SPEC_TABLE_SEED,
  MIN_SEGMENT_WIDTH,
  PD_SPEC_TABLE_SEED,
  SCENARIO_PRESETS
} from '../constants/powerDashboardSeeds'
import { buildReportRows, calculateAtPoint, calculateSelectedBlockVoltageMv } from '../features/powerDashboard/calculationEngine'
import { clamp, fmt } from '../features/powerDashboard/format'
import { createInitialTimelineRows, createTimelineFactory } from '../features/powerDashboard/timelineFactory'
import {
  applyResizeWithPush,
  getRowById,
  getSegmentById,
  normalizeParams,
  normalizeSupplyVoltage,
  segmentDisplayText,
  sortRowSegments
} from '../features/powerDashboard/timelineLogic'
import {
  createAppendRange,
  createDefaultIpSpecRow,
  createDefaultPdSpecRow,
  createScnName,
  nextAvailableLabel
} from '../features/powerDashboard/wizardHelpers'

/**
 * 대시보드 전체 상태를 조합하는 오케스트레이터입니다.
 * - UI 컴포넌트는 이 composable이 반환한 상태/함수만 사용
 * - 복잡한 계산/편집 로직은 feature 모듈로 분리
 */
export function usePowerDashboard() {
  const axisOffsetPx = AXIS_OFFSET_PX
  const minSegmentWidth = MIN_SEGMENT_WIDTH
  const clockPresets = CLOCK_PRESETS
  const scenarioPresets = SCENARIO_PRESETS

  // 계산에 직접 사용하는 입력 테이블(사용자 편집 가능)
  const ipSpecTable = ref(IP_SPEC_TABLE_SEED.map((row) => ({ ...row })))
  const pdSpecTable = ref(PD_SPEC_TABLE_SEED.map((row) => ({ ...row })))

  // 타임라인 생성 팩토리: row/segment id 생성 책임을 캡슐화
  const { cloneParams, createSegment, createRow } = createTimelineFactory()
  const timelineRows = ref(
    createInitialTimelineRows({
      createRow,
      createSegment,
      clockPresets,
      scenarioPresets,
      defaultVddV: DEFAULT_VDD_V
    })
  )

  // UI 상태
  const chartRef = ref(null)
  const cursorPercent = ref(null)
  const selectedPercent = ref(30)
  const selectedBlock = ref(null)
  const resizeState = ref(null)
  const justResized = ref(false)

  const scnTargetIpId = ref(timelineRows.value.find((row) => row.category === 'ip')?.id || '')
  const isWizardOpen = ref(false)
  const wizardType = ref('ip')
  const wizardTargetIpId = ref(scnTargetIpId.value || '')
  const wizardScenario = ref('SCN_1')
  const wizardClock = ref('ACLK')

  // 계산/표시용 파생 상태(computed)
  const linePercent = computed(() => (cursorPercent.value !== null ? cursorPercent.value : selectedPercent.value))

  const selectedContext = computed(() => {
    if (!selectedBlock.value) return null
    const row = getRowById(timelineRows.value, selectedBlock.value.rowId)
    if (!row) return null
    const segment = getSegmentById(row, selectedBlock.value.segmentId)
    if (!segment) return null
    return { row, segment }
  })

  const selectedOptions = computed(() => {
    if (!selectedContext.value) return []
    if (selectedContext.value.row.category === 'clock') return Object.keys(clockPresets)
    if (selectedContext.value.row.category === 'ip') return Object.keys(scenarioPresets)
    return []
  })

  const ipRows = computed(() => timelineRows.value.filter((row) => row.category === 'ip'))
  const powerDomains = computed(() => {
    const unique = Array.from(new Set(pdSpecTable.value.map((row) => String(row.powerDomain || '').trim().toUpperCase())))
    return unique.filter(Boolean)
  })

  /**
   * 차트 DOM 루트 엘리먼트를 저장합니다.
   * 마우스 X좌표를 퍼센트로 바꿀 때 기준 좌표로 사용됩니다.
   */
  function bindChartRef(el) {
    chartRef.value = el
  }

  /**
   * 브라우저 clientX를 타임라인 퍼센트(0~100)로 변환합니다.
   * 좌측 축 영역(axisOffsetPx)은 계산에서 제외합니다.
   */
  function setPercentFromClientX(clientX) {
    if (!chartRef.value) return null
    const rect = chartRef.value.getBoundingClientRect()
    const usableWidth = rect.width - axisOffsetPx
    if (usableWidth <= 0) return null
    const x = clamp(clientX - rect.left - axisOffsetPx, 0, usableWidth)
    return (x / usableWidth) * 100
  }

  // ---------- Chart interaction ----------
  /** 마우스 이동 시 빨간선(커서 기준선) 위치를 갱신합니다. */
  function updateCursor(event) {
    const percent = setPercentFromClientX(event.clientX)
    if (percent === null) return
    cursorPercent.value = percent
  }

  /** 차트를 벗어나면 커서 기준선 표시를 초기화합니다. */
  function clearCursor() {
    cursorPercent.value = null
  }

  /** 빈 영역 클릭 시 현재 커서 위치를 \"선택 시점\"으로 확정합니다. */
  function handleBackgroundClick() {
    if (cursorPercent.value === null) return
    selectedPercent.value = cursorPercent.value
  }

  /** 블록 클릭 시 선택 블록과 선택 시점을 함께 갱신합니다. */
  function handleSegmentClick(rowId, segmentId, event) {
    if (justResized.value) return

    const percent = setPercentFromClientX(event.clientX)
    if (percent !== null) {
      selectedPercent.value = percent
      cursorPercent.value = percent
    }

    selectedBlock.value = { rowId, segmentId }
  }

  /**
   * 리사이즈 시작점 등록:
   * - 현재 블록 선택
   * - 마우스 이동/업 이벤트에서 사용할 resizeState 저장
   */
  function startResize(rowId, segmentId, edge, event) {
    event.preventDefault()
    event.stopPropagation()

    const row = getRowById(timelineRows.value, rowId)
    if (row) sortRowSegments(row)

    selectedBlock.value = { rowId, segmentId }
    resizeState.value = { rowId, segmentId, edge }
  }

  /** 리사이즈 중 마우스 이동 시 블록 길이를 갱신(겹침 방지 포함)합니다. */
  function handleWindowMouseMove(event) {
    if (!resizeState.value) return

    const percent = setPercentFromClientX(event.clientX)
    if (percent === null) return

    const row = getRowById(timelineRows.value, resizeState.value.rowId)
    const segment = getSegmentById(row, resizeState.value.segmentId)
    if (!segment) return

    applyResizeWithPush(row, {
      segmentId: segment.id,
      edge: resizeState.value.edge,
      targetPercent: percent,
      minSegmentWidth,
      defaultVddV: DEFAULT_VDD_V
    })
    cursorPercent.value = percent
  }

  /** 리사이즈 종료 시 상태를 정리하고 클릭 오동작을 1틱 방지합니다. */
  function handleWindowMouseUp() {
    if (!resizeState.value) return
    resizeState.value = null
    justResized.value = true
    setTimeout(() => {
      justResized.value = false
    }, 0)
  }

  onMounted(() => {
    // 리사이즈를 위해 window 레벨에서 마우스 이벤트를 감시
    window.addEventListener('mousemove', handleWindowMouseMove)
    window.addEventListener('mouseup', handleWindowMouseUp)
  })

  onBeforeUnmount(() => {
    // 메모리 누수/중복 등록 방지
    window.removeEventListener('mousemove', handleWindowMouseMove)
    window.removeEventListener('mouseup', handleWindowMouseUp)
  })

  // ---------- Block editor ----------
  /**
   * 선택 블록 타입(Clock/Scenario)을 프리셋으로 변경합니다.
   * 이름과 내부 params(alpha/cap/freq/load)를 함께 교체합니다.
   */
  function applyPresetByName(name) {
    if (!selectedContext.value) return

    const { row, segment } = selectedContext.value
    segment.name = name

    if (row.category === 'clock') {
      segment.params = cloneParams(clockPresets[name] || clockPresets.ACLK)
    } else if (row.category === 'ip') {
      segment.params = cloneParams(scenarioPresets[name] || scenarioPresets.SCN_1)
    }

    normalizeParams(segment.params)
  }

  /** 우측 패널 Start(%) 입력값으로 선택 블록의 시작점을 조정합니다. */
  function updateSelectedStart(value) {
    if (!selectedContext.value) return
    applyResizeWithPush(selectedContext.value.row, {
      segmentId: selectedContext.value.segment.id,
      edge: 'start',
      targetPercent: value,
      minSegmentWidth,
      defaultVddV: DEFAULT_VDD_V
    })
  }

  /** 우측 패널 End(%) 입력값으로 선택 블록의 끝점을 조정합니다. */
  function updateSelectedEnd(value) {
    if (!selectedContext.value) return
    applyResizeWithPush(selectedContext.value.row, {
      segmentId: selectedContext.value.segment.id,
      edge: 'end',
      targetPercent: value,
      minSegmentWidth,
      defaultVddV: DEFAULT_VDD_V
    })
  }

  /** 우측 패널 VDD 입력값을 선택 공급 블록에 반영합니다. */
  function updateSelectedSupplyVoltage(value) {
    if (!selectedContext.value) return
    selectedContext.value.segment.voltageV = value
    normalizeSupplyVoltage(selectedContext.value.segment, DEFAULT_VDD_V)
  }

  /** 블록 내부 라벨 표시 문자열을 생성합니다. */
  function getSegmentDisplayText(row, segment) {
    return segmentDisplayText(row, segment, { defaultVddV: DEFAULT_VDD_V, fmt })
  }

  // ---------- Calculation core ----------
  /** 현재 선택 시점(selectedPercent)의 전력 계산 결과 */
  const calculation = computed(() => (
    calculateAtPoint({
      point: selectedPercent.value,
      timelineRows: timelineRows.value,
      ipSpecTable: ipSpecTable.value,
      pdSpecTable: pdSpecTable.value,
      defaultVddV: DEFAULT_VDD_V
    })
  ))

  /** 우측 패널용: 현재 선택 블록의 mV 사용량 */
  const selectedBlockVoltageMv = computed(() => (
    calculateSelectedBlockVoltageMv({
      selectedContext: selectedContext.value,
      calculation: calculation.value,
      defaultVddV: DEFAULT_VDD_V
    })
  ))

  /** 하단 Report 테이블 렌더용 집계 데이터 */
  const reportRows = computed(() => (
    buildReportRows({
      ipSpecTable: ipSpecTable.value,
      powerDomains: powerDomains.value,
      fmt
    })
  ))

  // ---------- Spec table editing ----------
  /** IP 스펙 테이블에 기본 행 1개를 추가합니다. */
  function addIpSpecRow() {
    ipSpecTable.value.push(createDefaultIpSpecRow(ipRows.value[0]?.label || 'IP_A'))
  }

  /** IP 스펙 테이블에서 index 행을 삭제합니다. */
  function removeIpSpecRow(index) {
    ipSpecTable.value.splice(index, 1)
  }

  /** PD 스펙 테이블에 기본 행 1개를 추가합니다. */
  function addPdSpecRow() {
    pdSpecTable.value.push(createDefaultPdSpecRow())
  }

  /** PD 스펙 테이블에서 index 행을 삭제합니다. */
  function removePdSpecRow(index) {
    pdSpecTable.value.splice(index, 1)
  }

  // ---------- Wizard ----------
  /** 추가 마법사를 기본값(IP 추가 모드)으로 열어줍니다. */
  function openWizard() {
    wizardType.value = 'ip'
    wizardTargetIpId.value = scnTargetIpId.value || ipRows.value[0]?.id || ''
    wizardScenario.value = 'SCN_1'
    wizardClock.value = 'ACLK'
    isWizardOpen.value = true
  }

  /** 추가 마법사를 닫습니다. */
  function closeWizard() {
    isWizardOpen.value = false
  }

  /**
   * 마법사 선택 타입에 따라 실제 row/segment를 생성합니다.
   * - ip/clk/vdd: 새 행 추가
   * - scn: 대상 IP 행에 새 블록 추가
   */
  function submitWizard() {
    if (wizardType.value === 'ip') {
      const label = nextAvailableLabel(timelineRows.value, 'IP')
      const row = createRow(label, 'ip', [createSegment(wizardScenario.value, 0, 35, scenarioPresets[wizardScenario.value])])
      timelineRows.value.push(row)
      scnTargetIpId.value = scnTargetIpId.value || row.id
    } else if (wizardType.value === 'clk') {
      const label = nextAvailableLabel(timelineRows.value, 'CLK')
      timelineRows.value.push(
        createRow(label, 'clock', [createSegment(wizardClock.value, 0, 100, clockPresets[wizardClock.value])])
      )
    } else if (wizardType.value === 'vdd') {
      const label = nextAvailableLabel(timelineRows.value, 'VDD')
      timelineRows.value.push(
        createRow(label, 'supply', [createSegment('VDD', 0, 100, null, { voltageV: DEFAULT_VDD_V })])
      )
    } else if (wizardType.value === 'scn') {
      const targetRow = timelineRows.value.find((row) => row.id === wizardTargetIpId.value && row.category === 'ip') || null
      if (!targetRow) return

      const range = createAppendRange(targetRow, 18, minSegmentWidth)
      const name = createScnName(targetRow)
      const base = scenarioPresets[wizardScenario.value] || scenarioPresets.SCN_1
      const segment = createSegment(name, range.start, range.end, base)
      targetRow.segments.push(segment)
      selectedBlock.value = { rowId: targetRow.id, segmentId: segment.id }
      scnTargetIpId.value = targetRow.id
    }

    isWizardOpen.value = false
  }

  return {
    // constants
    axisOffsetPx,
    clockPresets,
    scenarioPresets,

    // reactive state
    timelineRows,
    bindChartRef,
    resizeState,
    selectedContext,
    selectedOptions,
    ipRows,
    linePercent,
    calculation,
    selectedBlockVoltageMv,
    reportRows,
    ipSpecTable,
    pdSpecTable,

    // wizard state
    isWizardOpen,
    wizardType,
    wizardTargetIpId,
    wizardScenario,
    wizardClock,

    // interaction methods
    updateCursor,
    clearCursor,
    handleBackgroundClick,
    handleSegmentClick,
    startResize,

    // editor methods
    applyPresetByName,
    updateSelectedSupplyVoltage,
    updateSelectedStart,
    updateSelectedEnd,
    segmentDisplayText: getSegmentDisplayText,

    // wizard methods
    openWizard,
    closeWizard,
    submitWizard,

    // table editing methods
    addIpSpecRow,
    removeIpSpecRow,
    addPdSpecRow,
    removePdSpecRow,

    // formatting
    fmt
  }
}
