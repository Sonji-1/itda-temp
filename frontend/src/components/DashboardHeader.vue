<template>
  <!-- 상단 브랜드/보기 옵션 영역(현재는 UI 표시용 목업 상태) -->
  <header class="header">
    <div class="chrome-row">
      <div class="brand-card">
        <div class="brand-mark">ITDA</div>
        <div class="brand-title">PD_PMC</div>
      </div>
      <div class="tool-card">
        <label><input type="checkbox" checked /> Show Grid</label>
        <label><input type="radio" name="line-style" checked /> Straight</label>
        <label><input type="radio" name="line-style" /> Curve</label>
      </div>
    </div>
    <div class="title-wrap">
      <h1>SoC Dynamic Power Dashboard</h1>
      <p>다이어그램 블록을 선택하면 우측 Properties에서 타입별 값을 수정할 수 있습니다.</p>
    </div>
  </header>
</template>
