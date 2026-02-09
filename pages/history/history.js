// pages/history/history.js
const glucoseUtils = require('../../utils/glucoseUtils.js');
const chartHelper = require('../../utils/chartHelper.js');

Page({
  data: {
    records: [],
    filteredRecords: [],
    unit: 'mg/dL',
    referenceProfile: 'standard',
    
    startDate: '',
    endDate: '',
    
    showFilter: false,
    hasRecords: false,
    chartData: null,
    chartWidthRpx: 750,
    chartHeightRpx: 500
  },

  onLoad() {
    this.loadPreferences();
    this.initializeDateRange();
    this.loadRecords();
  },

  onShow() {
    this.loadPreferences();
    this.loadRecords();
  },

  loadPreferences() {
    const unit = wx.getStorageSync('preferredUnit') || 'mg/dL';
    const referenceProfile = wx.getStorageSync('preferredReferenceProfile') || 'standard';
    this.setData({ unit, referenceProfile });
  },

  initializeDateRange() {
    const now = new Date();
    const endDate = glucoseUtils.formatDate(now, 'YYYY-MM-DD');
    
    // Default to last 30 days
    const startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const startDateStr = glucoseUtils.formatDate(startDate, 'YYYY-MM-DD');
    
    this.setData({
      startDate: startDateStr,
      endDate: endDate
    });
  },

  loadRecords() {
    const records = wx.getStorageSync('glucoseRecords') || [];
    
    if (records.length === 0) {
      this.setData({ 
        hasRecords: false,
        records: [],
        filteredRecords: [],
        chartData: null,
        chartWidthRpx: 750,
        chartHeightRpx: 500
      });
      return;
    }

    // Sort by date (newest first)
    const sortedRecords = glucoseUtils.sortRecordsByDate([...records], false);
    
    // Apply date filter
    const filtered = this.filterByDateRange(sortedRecords);
    
    // Prepare display data
    const displayRecords = this.prepareDisplayData(filtered);
    
    // Prepare chart data (use filtered records, oldest to newest)
    const chartRecords = glucoseUtils.sortRecordsByDate([...filtered], true);
    const chartData = this.prepareChartDataForDisplay(chartRecords);
    
    this.setData({
      records: sortedRecords,
      filteredRecords: displayRecords,
      hasRecords: true,
      chartData,
      chartWidthRpx: this.calculateChartWidth(chartData.categories.length),
      chartHeightRpx: this.calculateChartHeight(chartData.categories.length)
    }, () => {
      // Draw chart after data is set
      this.drawChart();
    });
  },

  filterByDateRange(records) {
    const { startDate, endDate } = this.data;
    
    if (!startDate || !endDate) {
      return records;
    }
    
    return glucoseUtils.filterRecordsByDateRange(records, startDate + ' 00:00:00', endDate + ' 23:59:59');
  },

  prepareDisplayData(records) {
    const unit = this.data.unit;
    
    return records.map(record => {
      const displayValue = glucoseUtils.convertUnit(record.value, record.unit, unit);
      const status = glucoseUtils.checkGlucoseLevel(
        record.value,
        record.unit,
        record.type,
        this.data.referenceProfile
      );
      const displayTime = glucoseUtils.formatDate(record.timestamp, 'YYYY-MM-DD HH:mm');
      const displayType = glucoseUtils.getMeasurementTypeName(record.type);
      
      return {
        ...record,
        displayValue: unit === 'mmol/L' ? displayValue.toFixed(1) : Math.round(displayValue),
        displayTime,
        displayType,
        status,
        statusClass: `text-${status}`
      };
    });
  },

  toggleFilter() {
    this.setData({
      showFilter: !this.data.showFilter
    });
  },

  onStartDateChange(e) {
    this.setData({
      startDate: e.detail.value
    });
  },

  onEndDateChange(e) {
    this.setData({
      endDate: e.detail.value
    });
  },

  applyFilter() {
    this.loadRecords();
    this.setData({
      showFilter: false
    });
    
    wx.showToast({
      title: '筛选已应用',
      icon: 'success',
      duration: 1000
    });
  },

  resetFilter() {
    this.initializeDateRange();
    this.loadRecords();
    
    wx.showToast({
      title: '筛选已重置',
      icon: 'success',
      duration: 1000
    });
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

  editRecord(e) {
    const id = e.currentTarget.dataset.id;
    const records = wx.getStorageSync('glucoseRecords') || [];
    const record = records.find(r => r.id === id);
    
    if (!record) {
      wx.showToast({
        title: '记录不存在',
        icon: 'none'
      });
      return;
    }
    
    // Store record ID for editing (since input page is a tabBar page)
    wx.setStorageSync('editingRecordId', id);
    
    // Switch to input tab
    wx.switchTab({
      url: '/pages/input/input'
    });
  },

  deleteRecord(e) {
    const id = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条记录吗？',
      success: (res) => {
        if (res.confirm) {
          this.confirmDelete(id);
        }
      }
    });
  },

  confirmDelete(id) {
    const records = wx.getStorageSync('glucoseRecords') || [];
    const filtered = records.filter(record => record.id !== id);
    
    wx.setStorageSync('glucoseRecords', filtered);
    
    wx.showToast({
      title: '删除成功',
      icon: 'success',
      duration: 1000
    });
    
    this.loadRecords();
  },

  exportData() {
    const { filteredRecords, unit } = this.data;
    
    if (filteredRecords.length === 0) {
      wx.showToast({
        title: '没有数据可导出',
        icon: 'none'
      });
      return;
    }

    // Prepare CSV content
    let csvContent = '日期时间,测量类型,血糖值,单位,状态,备注\n';
    
    filteredRecords.forEach(record => {
      const row = [
        record.displayTime,
        record.displayType,
        record.displayValue,
        unit,
        this.getStatusText(record.status),
        record.note || ''
      ].join(',');
      
      csvContent += row + '\n';
    });

    // Save to file (WeChat mini program limitation: can only save to temporary file)
    const fs = wx.getFileSystemManager();
    const fileName = `glucose_data_${Date.now()}.csv`;
    const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`;
    
    try {
      fs.writeFileSync(filePath, csvContent, 'utf8');
      
      wx.showModal({
        title: '导出成功',
        content: '数据已导出，是否分享？',
        success: (res) => {
          if (res.confirm) {
            this.shareFile(filePath);
          }
        }
      });
    } catch (e) {
      wx.showToast({
        title: '导出失败',
        icon: 'none'
      });
    }
  },

  importData() {
    wx.showModal({
      title: '导入数据',
      content: '请选择CSV文件导入。文件格式：日期时间,测量类型,血糖值,单位,状态,备注',
      confirmText: '选择文件',
      success: (res) => {
        if (res.confirm) {
          this.chooseAndParseFile();
        }
      }
    });
  },

  chooseAndParseFile() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      success: (res) => {
        const file = res.tempFiles[0];
        
        if (!file.name.endsWith('.csv')) {
          wx.showToast({
            title: '请选择CSV文件',
            icon: 'none'
          });
          return;
        }
        
        wx.showLoading({
          title: '正在导入...'
        });
        
        const fs = wx.getFileSystemManager();
        fs.readFile({
          filePath: file.path,
          encoding: 'utf8',
          success: (res) => {
            this.parseCSV(res.data);
          },
          fail: () => {
            wx.hideLoading();
            wx.showToast({
              title: '读取文件失败',
              icon: 'none'
            });
          }
        });
      },
      fail: () => {
        wx.showToast({
          title: '取消选择',
          icon: 'none'
        });
      }
    });
  },

  parseCSV(csvData) {
    try {
      const lines = csvData.split('\n').filter(line => line.trim());
      
      if (lines.length < 2) {
        throw new Error('文件为空');
      }
      
      // Skip header line
      const dataLines = lines.slice(1);
      const importedRecords = [];
      
      const typeMap = {
        '空腹': 'fasting',
        '餐后1小时': '1-hour',
        '餐后2小时': '2-hour',
        '餐后3小时': '3-hour',
        '自定义': 'custom'
      };
      
      dataLines.forEach(line => {
        const parts = line.split(',');
        if (parts.length >= 4) {
          const timestamp = parts[0].trim();
          const typeText = parts[1].trim();
          const value = parseFloat(parts[2].trim());
          const unit = parts[3].trim();
          const note = parts.length > 5 ? parts[5].trim() : '';
          
          if (timestamp && value && unit) {
            const type = typeMap[typeText] || 'custom';
            
            importedRecords.push({
              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
              value: value,
              unit: unit,
              type: type,
              customTime: type === 'custom' ? typeText : '',
              timestamp: new Date(timestamp).toISOString(),
              note: note,
              createdAt: new Date().toISOString()
            });
          }
        }
      });
      
      if (importedRecords.length === 0) {
        throw new Error('没有有效数据');
      }
      
      // Add to existing records
      const existingRecords = wx.getStorageSync('glucoseRecords') || [];
      const allRecords = [...existingRecords, ...importedRecords];
      wx.setStorageSync('glucoseRecords', allRecords);
      
      wx.hideLoading();
      wx.showToast({
        title: `已导入${importedRecords.length}条记录`,
        icon: 'success'
      });
      
      // Reload data
      this.loadRecords();
      
    } catch (e) {
      wx.hideLoading();
      wx.showToast({
        title: '解析失败: ' + (e.message || '格式错误'),
        icon: 'none',
        duration: 2000
      });
    }
  },

  shareFile(filePath) {
    wx.shareFileMessage({
      filePath: filePath,
      fileName: '血糖数据.csv',
      success: () => {
        wx.showToast({
          title: '分享成功',
          icon: 'success'
        });
      },
      fail: () => {
        wx.showToast({
          title: '分享失败',
          icon: 'none'
        });
      }
    });
  },

  getStatusText(status) {
    const statusMap = {
      'normal': '正常',
      'warning': '偏高',
      'danger': '警告'
    };
    return statusMap[status] || '未知';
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
    const baseWidth = 120; // rpx per bar for readability
    const minWidth = 750;
    return Math.max(categoryCount * baseWidth, minWidth);
  },

  calculateChartHeight(categoryCount) {
    const minHeight = 500;
    const extraHeight = categoryCount > 30 ? 60 : 0;
    return minHeight + extraHeight;
  },

  drawChart() {
    if (!this.data.hasRecords || !this.data.chartData) {
      return;
    }

    const query = wx.createSelectorQuery().in(this);
    query.select('#historyChart')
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
  },

  exportChart() {
    if (!this.data.hasRecords) {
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
    query.select('#historyChart')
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
                        this.saveChartToAlbum(tempFilePath);
                      },
                      fail: () => {
                        this.showChartSaveOptions(tempFilePath);
                      }
                    });
                  } else {
                    this.saveChartToAlbum(tempFilePath);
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

  saveChartToAlbum(filePath) {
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
        this.showChartSaveOptions(filePath);
      }
    });
  },

  showChartSaveOptions(filePath) {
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

  captureChart() {
    // This method is no longer needed but kept for compatibility
    this.exportChart();
  }
});
