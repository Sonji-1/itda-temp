/**
 * 타임라인 행(row)과 블록(segment) 생성을 담당하는 팩토리입니다.
 * 내부에서 id 시퀀스를 관리하므로 호출부는 생성 목적만 신경 쓰면 됩니다.
 */
export function createTimelineFactory() {
  let rowSeq = 1
  let segmentSeq = 1

  /** 행 ID를 순차 생성합니다. 예: row-1, row-2 */
  function nextRowId() {
    const id = `row-${rowSeq}`
    rowSeq += 1
    return id
  }

  /** 블록 ID를 순차 생성합니다. 예: seg-1, seg-2 */
  function nextSegmentId() {
    const id = `seg-${segmentSeq}`
    segmentSeq += 1
    return id
  }

  /** 파라미터 객체를 참조 공유 없이 복사합니다. */
  function cloneParams(params) {
    return {
      alpha: params.alpha,
      capPf: params.capPf,
      freqMhz: params.freqMhz,
      load: params.load
    }
  }

  /** 화면 블록(segment) 데이터 1개를 생성합니다. */
  function createSegment(name, start, end, params = null, options = {}) {
    return {
      id: nextSegmentId(),
      name,
      start,
      end,
      params: params ? cloneParams(params) : null,
      voltageV: Number.isFinite(options.voltageV) ? options.voltageV : null
    }
  }

  /** 타임라인 행(row) 데이터 1개를 생성합니다. */
  function createRow(label, category, segments) {
    return {
      id: nextRowId(),
      label,
      category,
      segments
    }
  }

  return {
    cloneParams,
    createSegment,
    createRow
  }
}

/** 사용자가 편집하기 전 최초에 보여줄 목업 타임라인을 생성합니다. */
export function createInitialTimelineRows({ createRow, createSegment, clockPresets, scenarioPresets, defaultVddV }) {
  return [
    createRow('VDD', 'supply', [createSegment('VDD', 0, 100, null, { voltageV: defaultVddV })]),
    createRow('CLK', 'clock', [
      createSegment('ACLK', 0, 34, clockPresets.ACLK),
      createSegment('PCLK', 35.5, 100, clockPresets.PCLK)
    ]),
    createRow('IP_A', 'ip', [
      createSegment('SCN_1', 0, 21, scenarioPresets.SCN_1),
      createSegment('SCN_2', 23.2, 64.2, scenarioPresets.SCN_2),
      createSegment('SCN_1', 65.6, 100, { ...scenarioPresets.SCN_1, load: 0.52 })
    ]),
    createRow('IP_B', 'ip', [
      createSegment('SCN_1', 0, 44, { ...scenarioPresets.SCN_1, alpha: 0.55, capPf: 180, freqMhz: 640, load: 0.47 }),
      createSegment('SCN_3', 46.2, 100, scenarioPresets.SCN_3)
    ])
  ]
}
