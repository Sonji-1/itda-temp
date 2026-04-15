<script setup>
/**
 * 우측 속성 편집 패널입니다.
 * - 현재 선택 블록 정보를 표시
 * - 입력 변경 이벤트만 emit
 * - 실제 데이터 변경 로직은 composable에서 처리
 */
defineProps({
  selectedContext: {
    type: Object,
    default: null
  },
  selectedOptions: {
    type: Array,
    required: true
  },
  selectedBlockVoltageMv: {
    type: Number,
    default: null
  },
  calculation: {
    type: Object,
    required: true
  },
  fmt: {
    type: Function,
    required: true
  }
})

const emit = defineEmits([
  'open-wizard',
  'apply-preset',
  'update-supply-voltage',
  'update-start',
  'update-end'
])
</script>

<template>
  <aside class="right-panel">
    <section class="panel-card">
      <div class="panel-head">
        <span class="panel-head-mark">≡</span>
        <h2>Properties</h2>
      </div>
      <div class="add-actions">
        <button type="button" class="btn btn-primary" @click="emit('open-wizard')">+ 추가</button>
      </div>

      <div v-if="selectedContext" class="editor-content">
        <p class="meta">Row: <strong>{{ selectedContext.row.label }}</strong></p>
        <p class="meta">Current Block: <strong>{{ selectedContext.segment.name }}</strong></p>

        <label v-if="selectedContext.row.category === 'ip'">
          Scenario 선택
          <select
            :value="selectedContext.segment.name"
            @change="emit('apply-preset', $event.target.value)"
          >
            <option v-for="item in selectedOptions" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>

        <label v-else-if="selectedContext.row.category === 'clock'">
          Clock 선택
          <select
            :value="selectedContext.segment.name"
            @change="emit('apply-preset', $event.target.value)"
          >
            <option v-for="item in selectedOptions" :key="item" :value="item">{{ item }}</option>
          </select>
        </label>

        <label v-else>
          VDD Voltage (V)
          <input
            :value="selectedContext.segment.voltageV ?? 1"
            type="number"
            min="0"
            max="5"
            step="0.001"
            @change="emit('update-supply-voltage', Number($event.target.value))"
          />
        </label>

        <div class="range-grid">
          <label>
            Start (%)
            <input
              :value="selectedContext.segment.start"
              type="number"
              min="0"
              max="100"
              step="0.1"
              @change="emit('update-start', Number($event.target.value))"
            />
          </label>
          <label>
            End (%)
            <input
              :value="selectedContext.segment.end"
              type="number"
              min="0"
              max="100"
              step="0.1"
              @change="emit('update-end', Number($event.target.value))"
            />
          </label>
        </div>
        <p class="meta small">
          Width: {{ fmt(Math.max(0, selectedContext.segment.end - selectedContext.segment.start), 1) }}%
        </p>
        <p v-if="selectedBlockVoltageMv !== null" class="meta small">
          Block Voltage Usage: {{ fmt(selectedBlockVoltageMv, 1) }} mV
        </p>

        <div class="calc-brief">
          <p class="label">연산 요약 (클릭 시점)</p>
          <p class="meta small">P_dyn = BasePower × (Vactive / Vcond)^2 × (Factive / Fbase)</p>
          <p class="meta small">P_total = P_dyn + Leakage(PD, Voltage)</p>
          <p class="meta small">
            Active: {{ fmt(calculation.activeVddV, 3) }}V,
            {{ calculation.activeClock.clockType }} {{ fmt(calculation.activeClock.clockMhz, 1) }}MHz
          </p>
          <div
            v-for="item in calculation.dynamicRows"
            :key="`brief-${item.row}-${item.scenario}`"
            class="calc-item"
          >
            <p><strong>{{ item.row }} · {{ item.scenario }}</strong></p>
            <p>
              {{ fmt(item.basePowerMw, 2) }} ×
              ({{ fmt(calculation.activeVddV, 3) }}/{{ fmt(item.conditionV || calculation.activeVddV, 3) }})² ×
              ({{ fmt(item.activeClockMhz, 1) }}/{{ fmt(item.baseClockMhz || item.activeClockMhz, 1) }})
            </p>
            <p>Dyn {{ fmt(item.powerMw, 3) }} + Leak {{ fmt(item.leakageMw, 3) }} = {{ fmt(item.totalMw, 3) }} mW</p>
          </div>
        </div>
      </div>

      <p v-else class="meta">다이어그램에서 블록을 클릭해 편집을 시작하세요.</p>
    </section>
  </aside>
</template>
