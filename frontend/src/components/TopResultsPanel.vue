<script setup>
/**
 * 상단 계산 요약 카드 영역입니다.
 * calculation 객체를 그대로 받아 표시만 담당합니다.
 */
defineProps({
  calculation: {
    type: Object,
    required: true
  },
  fmt: {
    type: Function,
    required: true
  }
})
</script>

<template>
  <section class="top-results">
    <div class="result-grid">
      <div class="result-box">
        <p class="label">Time Position</p>
        <p class="value-dark">{{ fmt(calculation.point, 2) }}%</p>
      </div>
      <div class="result-box">
        <p class="label">Total Dynamic Power</p>
        <p class="value-blue">{{ fmt(calculation.totalPowerMw, 3) }} mW</p>
      </div>
      <div class="result-box">
        <p class="label">Total Leakage</p>
        <p class="value-dark">{{ fmt(calculation.totalLeakageMw, 3) }} mW</p>
      </div>
      <div class="result-box">
        <p class="label">Total Power</p>
        <p class="value-blue">{{ fmt(calculation.totalOverallMw, 3) }} mW</p>
      </div>
      <div class="result-box">
        <p class="label">Active VDD / CLK</p>
        <p class="value-red">
          {{ fmt(calculation.activeVddV, 4) }} V
          <span>/ {{ calculation.activeClock.clockType }} {{ fmt(calculation.activeClock.clockMhz, 1) }}MHz</span>
        </p>
      </div>
      <div class="result-box">
        <p class="label">Dynamic Ratio</p>
        <p class="value-dark">{{ fmt(calculation.usagePercent, 2) }}%</p>
      </div>
    </div>
    <p class="hint">기준: IP Spec / PD Spec 입력 테이블 기준으로 동적전력 + 누설전력을 계산합니다.</p>
    <div class="top-scenarios">
      <p class="label">Active Scenarios</p>
      <div class="scenario-chip-wrap">
        <div
          v-for="item in calculation.dynamicRows"
          :key="`${item.row}-${item.scenario}`"
          class="scenario-chip"
        >
          {{ item.row }} · {{ item.scenario }} · {{ fmt(item.powerMw, 2) }}mW · {{ fmt(item.voltageUsedMv, 1) }}mV
        </div>
        <p v-if="!calculation.dynamicRows.length" class="meta">현재 시점에 활성 블록이 없습니다.</p>
      </div>
    </div>
  </section>
</template>
