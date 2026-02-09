// pages/home/home.js
const glucoseUtils = require('../../utils/glucoseUtils.js');
const chartHelper = require('../../utils/chartHelper.js');

Page({
  data: {
    records: [],
    unit: 'mg/dL',
    referenceProfile: 'standard',
    chartData: null,
    chartWidthRpx: 750,
    chartHeightRpx: 600,
    hasData: false,
    stats: {
      average: 0,
      highest: 0,
      lowest: 0,
      normalCount: 0,
      totalCount: 0,
      normalRate: 0
    }
  },

  onLoad() {
    this.loadPreferences();
    this.loadRecords();
  },

  onShow() {
    // Reload data when page is shown
    this.loadPreferences();
    this.loadRecords();
  },

  loadPreferences() {
    const unit = wx.getStorageSync('preferredUnit') || 'mg/dL';
    const referenceProfile = wx.getStorageSync('preferredReferenceProfile') || 'standard';
    this.setData({ unit, referenceProfile });
  },

  loadRecords() {
    const records = wx.getStorageSync('glucoseRecords') || [];
    
    if (records.length === 0) {
      this.setData({ 
        hasData: false,
        records: [],
        chartWidthRpx: 750,
        chartHeightRpx: 600
      });
      return;
    }

    // Get last 30 records for chart and display
    const recentRecordsNewestFirst = glucoseUtils.sortRecordsByDate([...records], false).slice(0, 30);
    
    // Prepare chart data (oldest to newest for proper time progression)
    const chartRecordsOldestFirst = glucoseUtils.sortRecordsByDate([...recentRecordsNewestFirst], true);
    const chartData = this.prepareChartDataForDisplay(chartRecordsOldestFirst);
    
    // Calculate statistics
    const stats = this.calculateStats(records);
    
    // Prepare display records (keep newest first for recent records list)
    const displayRecords = recentRecordsNewestFirst.slice(0, 5).map(record => {
      const displayValue = glucoseUtils.convertUnit(record.value, record.unit, this.data.unit);
      const status = glucoseUtils.checkGlucoseLevel(
        record.value,
        record.unit,
        record.type,
        this.data.referenceProfile
      );
      return {
        ...record,
        displayValue: this.data.unit === 'mmol/L' ? displayValue.toFixed(1) : Math.round(displayValue),
        displayTime: glucoseUtils.formatDate(record.timestamp, 'MM-DD HH:mm'),
        displayType: glucoseUtils.getMeasurementTypeName(record.type),
        statusClass: `text-${status}`
      };
    });
    
    this.setData({
      records: displayRecords,
      chartData,
      hasData: true,
      stats,
      chartWidthRpx: this.calculateChartWidth(chartData.categories.length),
      chartHeightRpx: this.calculateChartHeight(chartData.categories.length)
    }, () => {
      // Draw chart after data is set
      this.drawChart();
    });
  },

  prepareChartDataForDisplay(records) {
    const unit = this.data.unit;
    const categories = [];
    const normalData = [];
    const warningData = [];
    const dangerData = [];
    
    records.forEach(record => {
      const value = glucoseUtils.convertUnit(record.value, record.unit, unit);
      const status = glucoseUtils.checkGlucoseLevel(
        record.value,
        record.unit,
        record.type,
        this.data.referenceProfile
      );
      const label = glucoseUtils.formatDate(record.timestamp, 'MM-DD HH:mm');
      
      categories.push(label);
      
      // Separate data by status for colored display
      if (status === 'normal') {
        normalData.push(value);
        warningData.push(null);
        dangerData.push(null);
      } else if (status === 'warning') {
        normalData.push(null);
        warningData.push(value);
        dangerData.push(null);
      } else {
        normalData.push(null);
        warningData.push(null);
        dangerData.push(value);
      }
    });
    
    return {
      categories,
      normalData,
      warningData,
      dangerData
    };
  },

  calculateChartWidth(categoryCount) {
    const baseWidth = 120; // rpx per data point
    const minWidth = 750; // ensures axis stays visible
    return Math.max(categoryCount * baseWidth, minWidth);
  },

  calculateChartHeight(categoryCount) {
    const minHeight = 600;
    const extraHeight = categoryCount > 20 ? 60 : 0; // slight boost for dense labels
    return minHeight + extraHeight;
  },

  calculateStats(records) {
    if (records.length === 0) {
      return {
        average: 0,
        highest: 0,
        lowest: 0,
        normalCount: 0,
        totalCount: 0,
        normalRate: 0
      };
    }

    const unit = this.data.unit;
    let sum = 0;
    let highest = -Infinity;
    let lowest = Infinity;
    let normalCount = 0;

    const profile = this.data.referenceProfile;

    records.forEach(record => {
      const value = glucoseUtils.convertUnit(record.value, record.unit, unit);
      sum += value;
      highest = Math.max(highest, value);
      lowest = Math.min(lowest, value);
      
      const status = glucoseUtils.checkGlucoseLevel(record.value, record.unit, record.type, profile);
      if (status === 'normal') {
        normalCount++;
      }
    });

    const average = unit === 'mmol/L' 
      ? (sum / records.length).toFixed(1) 
      : Math.round(sum / records.length);
    
    const normalRate = records.length > 0 ? Math.round((normalCount / records.length) * 100) : 0;

    return {
      average,
      highest: unit === 'mmol/L' ? highest.toFixed(1) : Math.round(highest),
      lowest: unit === 'mmol/L' ? lowest.toFixed(1) : Math.round(lowest),
      normalCount,
      totalCount: records.length,
      normalRate
    };
  },

  switchUnit() {
    const newUnit = this.data.unit === 'mg/dL' ? 'mmol/L' : 'mg/dL';
    wx.setStorageSync('preferredUnit', newUnit);
    this.setData({ unit: newUnit }, () => {
      this.loadRecords();
    });
  },

  switchReferenceProfile() {
    const newProfile = this.data.referenceProfile === 'standard' ? 'pregnancy' : 'standard';
    wx.setStorageSync('preferredReferenceProfile', newProfile);
    this.setData({ referenceProfile: newProfile }, () => {
      this.loadRecords();
    });
  },

  goToInput() {
    wx.switchTab({
      url: '/pages/input/input'
    });
  },

  exportChart() {
    if (!this.data.hasData) {
      wx.showToast({
        title: '没有数据可导出',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '正在生成图表...'
    });

    const query = wx.createSelectorQuery().in(this);
    query.select('#glucoseChart')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (res && res[0]) {
          const canvas = res[0].node;
          
          wx.canvasToTempFilePath({
            canvas: canvas,
            success: (canvasRes) => {
              wx.hideLoading();
              const tempFilePath = canvasRes.tempFilePath;
              
              // Request permission to save to album
              wx.getSetting({
                success: (settingRes) => {
                  if (!settingRes.authSetting['scope.writePhotosAlbum']) {
                    wx.authorize({
                      scope: 'scope.writePhotosAlbum',
                      success: () => {
                        this.saveToAlbum(tempFilePath);
                      },
                      fail: () => {
                        this.showSaveOptions(tempFilePath);
                      }
                    });
                  } else {
                    this.saveToAlbum(tempFilePath);
                  }
                }
              });
            },
            fail: (err) => {
              wx.hideLoading();
              wx.showToast({
                title: '导出失败',
                icon: 'none'
              });
              console.error('导出失败:', err);
            }
          }, this);
        }
      });
  },

  saveToAlbum(filePath) {
    wx.saveImageToPhotosAlbum({
      filePath: filePath,
      success: () => {
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        });
      },
      fail: (err) => {
        console.error('保存失败:', err);
        this.showSaveOptions(filePath);
      }
    });
  },

  showSaveOptions(filePath) {
    wx.showModal({
      title: '无法保存到相册',
      content: '请允许保存到相册，或选择分享',
      confirmText: '分享',
      cancelText: '去设置',
      success: (res) => {
        if (res.confirm) {
          // Share the image
          wx.shareFileMessage({
            filePath: filePath,
            success: () => {
              wx.showToast({
                title: '分享成功',
                icon: 'success'
              });
            }
          });
        } else if (res.cancel) {
          // Open settings
          wx.openSetting();
        }
      }
    });
  },

  drawChart() {
    if (!this.data.hasData) {
      return;
    }

    const query = wx.createSelectorQuery().in(this);
    query.select('#glucoseChart')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (res && res[0]) {
          const canvas = res[0].node;
          const ctx = canvas.getContext('2d');
          
          const systemInfo = wx.getSystemInfoSync();
          const dpr = systemInfo.pixelRatio;
          const displayWidth = res[0].width;
          const displayHeight = res[0].height;

          if (typeof ctx.resetTransform === 'function') {
            ctx.resetTransform();
          } else {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
          }

          canvas.width = displayWidth * dpr;
          canvas.height = displayHeight * dpr;
          ctx.scale(dpr, dpr);
          
          chartHelper.drawBarChart(ctx, canvas, this.data.chartData, {
            unit: this.data.unit,
            dpr,
            displayWidth,
            displayHeight
          });
        }
      });
  }
});
