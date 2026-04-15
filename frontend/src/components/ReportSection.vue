<script setup>
/**
 * 하단 Report 테이블 표시 컴포넌트입니다.
 * 집계 로직은 외부에서 수행하고, 이 컴포넌트는 렌더링만 담당합니다.
 */
defineProps({
  reportRows: {
    type: Array,
    required: true
  },
  fmt: {
    type: Function,
    required: true
  }
})
</script>

<template>
  <section class="report-section">
    <h2>Report Page</h2>
    <div class="report-table-wrap">
      <table class="report-table">
        <thead>
          <tr>
            <th>Chip Scenario</th>
            <th>전원</th>
            <th colspan="3">Domain별 파워</th>
            <th>IP별 Power</th>
          </tr>
          <tr class="sub-head">
            <th></th>
            <th></th>
            <th>최대</th>
            <th>최소</th>
            <th>평균</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in reportRows" :key="`report-row-${idx}`">
            <td>{{ row.scenario }}</td>
            <td>{{ row.domain }}</td>
            <td>{{ row.maxMw !== null ? fmt(row.maxMw, 1) : '-' }}</td>
            <td>{{ row.minMw !== null ? fmt(row.minMw, 1) : '-' }}</td>
            <td>{{ row.avgMw !== null ? fmt(row.avgMw, 1) : '-' }}</td>
            <td>{{ row.ipPowerText }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
