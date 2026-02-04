// utils/glucoseUtils.js

const DEFAULT_REFERENCE_PROFILE = 'standard';

const RANGE_PROFILES = {
  standard: {
    'fasting': { normal: [70, 100], warning: [100, 126], danger: 126 },
    '1-hour': { normal: [70, 180], warning: [180, 200], danger: 200 },
    '2-hour': { normal: [70, 140], warning: [140, 180], danger: 180 },
    '3-hour': { normal: [70, 120], warning: [120, 140], danger: 140 },
    'custom': { normal: [70, 140], warning: [140, 180], danger: 180 }
  },
  pregnancy: {
    'fasting': { normal: [70, 95], warning: [95, 105], danger: 105 },
    '1-hour': { normal: [70, 140], warning: [140, 160], danger: 160 },
    '2-hour': { normal: [70, 120], warning: [120, 140], danger: 140 },
    '3-hour': { normal: [70, 110], warning: [110, 130], danger: 130 },
    'custom': { normal: [70, 120], warning: [120, 140], danger: 140 }
  }
};

function resolveRange(type, profile = DEFAULT_REFERENCE_PROFILE) {
  const profileKey = RANGE_PROFILES[profile] ? profile : DEFAULT_REFERENCE_PROFILE;
  const profileRanges = RANGE_PROFILES[profileKey];
  return profileRanges[type] || profileRanges['custom'];
}

// Convert mg/dL to mmol/L
function mgdlToMmol(value) {
  return (value / 18.0).toFixed(1);
}

// Convert mmol/L to mg/dL
function mmolToMgdl(value) {
  return Math.round(value * 18.0);
}

// Convert value based on current and target unit
function convertUnit(value, fromUnit, toUnit) {
  if (fromUnit === toUnit) return value;
  if (fromUnit === 'mg/dL' && toUnit === 'mmol/L') {
    return parseFloat(mgdlToMmol(value));
  }
  if (fromUnit === 'mmol/L' && toUnit === 'mg/dL') {
    return mmolToMgdl(value);
  }
  return value;
}

// Check if glucose level is normal
// Returns: 'normal', 'warning', 'danger'
function checkGlucoseLevel(value, unit, type, profile = DEFAULT_REFERENCE_PROFILE) {
  // Convert to mg/dL for consistent checking
  const mgdlValue = unit === 'mmol/L' ? mmolToMgdl(value) : value;

  const range = resolveRange(type, profile);

  if (mgdlValue < range.normal[0] || mgdlValue > range.danger) {
    return 'danger';
  } else if (mgdlValue > range.normal[1] && mgdlValue <= range.danger) {
    return 'warning';
  }
  return 'normal';
}

// Get color based on status
function getStatusColor(status) {
  const colors = {
    'normal': '#52c41a',
    'warning': '#faad14',
    'danger': '#f5222d'
  };
  return colors[status] || colors['normal'];
}

// Format date
function formatDate(date, format = 'YYYY-MM-DD HH:mm') {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  
  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hour)
    .replace('mm', minute);
}

// Get measurement type display name
function getMeasurementTypeName(type) {
  const names = {
    'fasting': '空腹',
    '1-hour': '餐后1小时',
    '2-hour': '餐后2小时',
    '3-hour': '餐后3小时',
    'custom': '自定义'
  };
  return names[type] || type;
}

// Filter records by date range
function filterRecordsByDateRange(records, startDate, endDate) {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  
  return records.filter(record => {
    const recordTime = new Date(record.timestamp).getTime();
    return recordTime >= start && recordTime <= end;
  });
}

// Sort records by timestamp
function sortRecordsByDate(records, ascending = false) {
  return records.sort((a, b) => {
    const timeA = new Date(a.timestamp).getTime();
    const timeB = new Date(b.timestamp).getTime();
    return ascending ? timeA - timeB : timeB - timeA;
  });
}

// Prepare chart data
function prepareChartData(records, unit, profile = DEFAULT_REFERENCE_PROFILE) {
  const sortedRecords = sortRecordsByDate([...records], true);
  
  const categories = sortedRecords.map(record => 
    formatDate(record.timestamp, 'MM-DD HH:mm')
  );
  
  const data = sortedRecords.map(record => {
    const value = convertUnit(record.value, record.unit, unit);
    const status = checkGlucoseLevel(record.value, record.unit, record.type, profile);
    return {
      value: value,
      color: getStatusColor(status)
    };
  });
  
  return { categories, data };
}

module.exports = {
  mgdlToMmol,
  mmolToMgdl,
  convertUnit,
  checkGlucoseLevel,
  getStatusColor,
  formatDate,
  getMeasurementTypeName,
  filterRecordsByDateRange,
  sortRecordsByDate,
  prepareChartData
};
