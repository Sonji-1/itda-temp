<script setup>
/**
 * 타임라인 표시 전용 컴포넌트입니다.
 * - props로 받은 데이터만 렌더링
 * - 사용자 동작은 emit으로 부모(composable)로 전달
 */
defineProps({
  timelineRows: {
    type: Array,
    required: true
  },
  bindChartRef: {
    type: Function,
    required: true
  },
  resizeState: {
    type: Object,
    default: null
  },
  selectedContext: {
    type: Object,
    default: null
  },
  axisOffsetPx: {
    type: Number,
    required: true
  },
  linePercent: {
    type: Number,
    required: true
  },
  segmentDisplayText: {
    type: Function,
    required: true
  }
})

const emit = defineEmits([
  'update-cursor',
  'clear-cursor',
  'background-click',
  'segment-click',
  'start-resize'
])
</script>

<template>
  <div class="chart-card">
    <div
      :ref="bindChartRef"
      class="chart-wrap"
      :class="{ resizing: !!resizeState }"
      @mousemove="emit('update-cursor', $event)"
      @mouseleave="emit('clear-cursor')"
      @click="emit('background-click')"
    >
      <div class="chart-inner">
        <div class="axis-x" />
        <div class="axis-y" />

        <div
          class="cursor-line"
          :style="{ left: `calc(${axisOffsetPx}px + (100% - ${axisOffsetPx}px) * ${linePercent / 100})` }"
        />

        <div class="rows">
          <div
            v-for="row in timelineRows"
            :key="row.id"
            class="row"
          >
            <p class="row-label">{{ row.label }}</p>

            <div class="row-track">
              <button
                v-for="segment in row.segments"
                :key="segment.id"
                type="button"
                class="segment"
                :class="{
                  selected:
                    selectedContext &&
                    selectedContext.row.id === row.id &&
                    selectedContext.segment.id === segment.id
                }"
                :style="{
                  left: `${segment.start}%`,
                  width: `${segment.end - segment.start}%`
                }"
                @click.stop="emit('segment-click', row.id, segment.id, $event)"
              >
                <span
                  class="resize-handle left"
                  @mousedown="emit('start-resize', row.id, segment.id, 'start', $event)"
                />
                <span class="segment-label">{{ segmentDisplayText(row, segment) }}</span>
                <span
                  class="resize-handle right"
                  @mousedown="emit('start-resize', row.id, segment.id, 'end', $event)"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
