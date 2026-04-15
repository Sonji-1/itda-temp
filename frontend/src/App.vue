<script setup>
import DashboardHeader from './components/DashboardHeader.vue'
import ReportSection from './components/ReportSection.vue'
import RightPropertiesPanel from './components/RightPropertiesPanel.vue'
import TimelineChart from './components/TimelineChart.vue'
import TopResultsPanel from './components/TopResultsPanel.vue'
import { usePowerDashboard } from './composables/usePowerDashboard'
import './styles/dashboard.css'

/**
 * App 루트 컨테이너:
 * - 상태/이벤트/계산은 usePowerDashboard에서 가져옴
 * - 화면 섹션은 하위 컴포넌트로 분리
 * - 추가 마법사 모달은 이 파일에서 단일 관리
 */
const {
  axisOffsetPx,
  clockPresets,
  scenarioPresets,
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
  isWizardOpen,
  wizardType,
  wizardTargetIpId,
  wizardScenario,
  wizardClock,
  updateCursor,
  clearCursor,
  handleBackgroundClick,
  handleSegmentClick,
  startResize,
  applyPresetByName,
  updateSelectedSupplyVoltage,
  updateSelectedStart,
  updateSelectedEnd,
  segmentDisplayText,
  openWizard,
  closeWizard,
  submitWizard,
  addIpSpecRow,
  removeIpSpecRow,
  addPdSpecRow,
  removePdSpecRow,
  fmt
} = usePowerDashboard()
</script>

<template>
  <main class="page">
    <div class="layout">
      <DashboardHeader />

      <TopResultsPanel
        :calculation="calculation"
        :fmt="fmt"
      />

      <section class="content">
        <TimelineChart
          :timeline-rows="timelineRows"
          :bind-chart-ref="bindChartRef"
          :resize-state="resizeState"
          :selected-context="selectedContext"
          :axis-offset-px="axisOffsetPx"
          :line-percent="linePercent"
          :segment-display-text="segmentDisplayText"
          @update-cursor="updateCursor"
          @clear-cursor="clearCursor"
          @background-click="handleBackgroundClick"
          @segment-click="handleSegmentClick"
          @start-resize="startResize"
        />

        <RightPropertiesPanel
          :selected-context="selectedContext"
          :selected-options="selectedOptions"
          :selected-block-voltage-mv="selectedBlockVoltageMv"
          :calculation="calculation"
          :fmt="fmt"
          @open-wizard="openWizard"
          @apply-preset="applyPresetByName"
          @update-supply-voltage="updateSelectedSupplyVoltage"
          @update-start="updateSelectedStart"
          @update-end="updateSelectedEnd"
        />
      </section>

      <ReportSection
        :report-rows="reportRows"
        :fmt="fmt"
      />

      <div
        v-if="isWizardOpen"
        class="wizard-overlay"
        @click.self="closeWizard"
      >
        <section class="wizard-modal">
          <h2>추가 마법사</h2>
          <p class="meta">추가할 항목을 선택한 뒤 생성 버튼을 누르세요.</p>

          <div class="wizard-grid">
            <label>
              추가 타입
              <select v-model="wizardType">
                <option value="ip">IP Row</option>
                <option value="clk">CLK Row</option>
                <option value="vdd">VDD Row</option>
                <option value="scn">SCN Block</option>
              </select>
            </label>

            <label v-if="wizardType === 'scn'">
              대상 IP
              <select v-model="wizardTargetIpId">
                <option disabled value="">IP 선택</option>
                <option v-for="row in ipRows" :key="`wiz-${row.id}`" :value="row.id">{{ row.label }}</option>
              </select>
            </label>

            <label v-if="wizardType === 'ip' || wizardType === 'scn'">
              시나리오 프리셋
              <select v-model="wizardScenario">
                <option v-for="name in Object.keys(scenarioPresets)" :key="`scn-${name}`" :value="name">{{ name }}</option>
              </select>
            </label>

            <label v-if="wizardType === 'clk'">
              클럭 프리셋
              <select v-model="wizardClock">
                <option v-for="name in Object.keys(clockPresets)" :key="`clk-${name}`" :value="name">{{ name }}</option>
              </select>
            </label>
          </div>

          <div class="wizard-mock">
            <div class="spec-head">
              <p class="label">IP 스펙 입력</p>
              <button type="button" class="btn" @click="addIpSpecRow">+ Row</button>
            </div>
            <table class="mock-table">
              <thead>
                <tr>
                  <th>IP</th>
                  <th>Scenario</th>
                  <th>Condition (V)</th>
                  <th>CLK node</th>
                  <th>Power (mW)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in ipSpecTable" :key="`ip-spec-${idx}`">
                  <td><input v-model.trim="row.ip" /></td>
                  <td><input v-model.trim="row.scenario" /></td>
                  <td><input v-model.number="row.conditionV" type="number" step="0.001" /></td>
                  <td>
                    <div class="clock-node-cell">
                      <select v-model="row.clockType">
                        <option>ACLK</option>
                        <option>PCLK</option>
                      </select>
                      <input v-model.number="row.clockBaseMhz" type="number" step="1" />
                    </div>
                  </td>
                  <td><input v-model.number="row.powerMw" type="number" step="0.1" /></td>
                  <td><button type="button" class="btn btn-danger" @click="removeIpSpecRow(idx)">삭제</button></td>
                </tr>
              </tbody>
            </table>

            <div class="spec-head spec-gap">
              <p class="label">PD 스펙 입력</p>
              <button type="button" class="btn" @click="addPdSpecRow">+ Row</button>
            </div>
            <table class="mock-table">
              <thead>
                <tr>
                  <th>Power Domain</th>
                  <th>Voltage (V)</th>
                  <th>Corner (FF/SS/NN)</th>
                  <th>Leakage Power (mW)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, idx) in pdSpecTable" :key="`pd-spec-${idx}`">
                  <td><input v-model.trim="row.powerDomain" /></td>
                  <td><input v-model.number="row.voltageV" type="number" step="0.001" /></td>
                  <td><input v-model.trim="row.corner" /></td>
                  <td><input v-model.number="row.leakageMw" type="number" step="0.1" /></td>
                  <td><button type="button" class="btn btn-danger" @click="removePdSpecRow(idx)">삭제</button></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="wizard-actions">
            <button type="button" class="btn" @click="closeWizard">취소</button>
            <button
              type="button"
              class="btn btn-primary"
              :disabled="wizardType === 'scn' && !wizardTargetIpId"
              @click="submitWizard"
            >
              생성
            </button>
          </div>
        </section>
      </div>
    </div>
  </main>
</template>
