// utils/chartHelper.js

/**
 * Draw a bar chart on canvas
 */
function drawBarChart(ctx, canvas, data, options = {}) {
  const {
    categories = [],
    normalData = [],
    warningData = [],
    dangerData = []
  } = data;

  const {
    padding = { top: 50, right: 30, bottom: 100, left: 70 },
    colors = {
      normal: '#52c41a',
      warning: '#faad14',
      danger: '#f5222d',
      grid: '#e0e0e0',
      axis: '#666'
    },
    unit = 'mg/dL',
    dpr = 1,
    displayWidth,
    displayHeight
  } = options;

  const width = displayWidth || (canvas.width / dpr);
  const height = displayHeight || (canvas.height / dpr);

  if (!categories.length) {
    ctx.clearRect(0, 0, width, height);
    return;
  }
  
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Clear canvas
  ctx.clearRect(0, 0, width, height);
  
  // Fill with white background for export
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Find min and max values
  const allValues = [...normalData, ...warningData, ...dangerData].filter(v => v !== null);
  if (allValues.length === 0) {
    return;
  }

  const maxValue = Math.max(...allValues);
  const minValue = Math.min(...allValues);
  let yMax = maxValue;
  let yMin = minValue;

  if (maxValue === minValue) {
    const base = unit === 'mmol/L' ? 0.3 : 5;
    yMax = maxValue + base;
    yMin = Math.max(0, minValue - base);
  } else {
    const valueRange = maxValue - minValue;
    const yPadding = valueRange * 0.15;
    yMax = maxValue + yPadding;
    yMin = Math.max(0, minValue - yPadding);
  }
  const valueSpan = Math.max(yMax - yMin, unit === 'mmol/L' ? 0.1 : 1);

  // Draw grid lines (horizontal)
  ctx.strokeStyle = colors.grid;
  ctx.lineWidth = 1;
  const gridLines = 5;
  for (let i = 0; i <= gridLines; i++) {
    const y = padding.top + (chartHeight / gridLines) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(padding.left + chartWidth, y);
    ctx.stroke();
    
    // Y-axis labels
    const value = yMax - ((yMax - yMin) / gridLines) * i;
    ctx.fillStyle = colors.axis;
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'right';
    const step = (yMax - yMin) / gridLines;
    let displayValue;
    if (unit === 'mmol/L') {
      displayValue = value.toFixed(1);
    } else if (step < 1) {
      displayValue = value.toFixed(1);
    } else {
      displayValue = Math.round(value).toString();
    }
    ctx.fillText(displayValue, padding.left - 10, y + 5);
  }

  // Draw axes
  ctx.strokeStyle = colors.axis;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, padding.top + chartHeight);
  ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight);
  ctx.stroke();

  // Helper function to get Y coordinate
  const getY = (value) => {
    if (value === null || value === undefined) return null;
    const ratio = (value - yMin) / valueSpan;
    return padding.top + chartHeight - (ratio * chartHeight);
  };

  // Calculate bar width and spacing
  const barWidth = (chartWidth / categories.length) * 0.7;
  const barSpacing = (chartWidth / categories.length);

  // Draw bars
  categories.forEach((label, index) => {
    const x = padding.left + (barSpacing * index) + (barSpacing - barWidth) / 2;
    
    let value = null;
    let color = colors.normal;
    
    if (normalData[index] !== null && normalData[index] !== undefined) {
      value = normalData[index];
      color = colors.normal;
    } else if (warningData[index] !== null && warningData[index] !== undefined) {
      value = warningData[index];
      color = colors.warning;
    } else if (dangerData[index] !== null && dangerData[index] !== undefined) {
      value = dangerData[index];
      color = colors.danger;
    }
    
    if (value !== null) {
      const barHeight = chartHeight - (getY(value) - padding.top);
      const barY = padding.top + chartHeight - barHeight;
      
      // Draw bar
      ctx.fillStyle = color;
      ctx.fillRect(x, barY, barWidth, barHeight);
      
      // Draw bar border
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, barY, barWidth, barHeight);

      // Draw value label above bar
      const label = unit === 'mmol/L' ? value.toFixed(1) : Math.round(value).toString();
      const labelX = x + barWidth / 2;
      const minLabelY = padding.top + 12;
      const labelY = Math.max(barY - 6, minLabelY);
      ctx.fillStyle = colors.axis;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, labelX, labelY);
    }
  });

  // Draw X-axis labels
  ctx.fillStyle = colors.axis;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  
  categories.forEach((label, index) => {
    const x = padding.left + (barSpacing * index) + barSpacing / 2;
    const y = padding.top + chartHeight + 20;
    
    // Split label for better readability
    const parts = label.split(' ');
    ctx.fillText(parts[0], x, y);
    if (parts[1]) {
      ctx.fillText(parts[1], x, y + 16);
    }
  });

  // Draw unit label
  ctx.fillStyle = colors.axis;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(unit, padding.left, padding.top - 20);
}

module.exports = {
  drawBarChart
};

