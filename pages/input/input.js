// pages/input/input.js
const glucoseUtils = require('../../utils/glucoseUtils.js');

Page({
  data: {
    editMode: false,
    recordId: null,
    value: '',
    unit: 'mg/dL',
    unitOptions: ['mg/dL', 'mmol/L'],
    unitIndex: 0,
    
    type: 'fasting',
    typeOptions: ['空腹', '餐后1小时', '餐后2小时', '餐后3小时', '自定义'],
    typeIndex: 0,
    typeMap: ['fasting', '1-hour', '2-hour', '3-hour', 'custom'],
    
    referenceProfile: 'standard',
    referenceProfileOptions: ['标准', '孕期'],
    referenceProfileMap: ['standard', 'pregnancy'],
    referenceProfileIndex: 0,
    valueRangeHint: '',
    
    customTime: '',
    showCustomTime: false,
    
    date: '',
    time: '',
    
    note: '',
    
    // Reference values
    references: {
      fasting: '70-100 (正常)',
      oneHour: '70-180 (正常)',
      twoHour: '70-140 (正常)',
      threeHour: '70-120 (正常)'
    }
  },

  onLoad(options) {
    // Set current date and time
    const now = new Date();
    this.setData({
      date: glucoseUtils.formatDate(now, 'YYYY-MM-DD'),
      time: glucoseUtils.formatDate(now, 'HH:mm')
    });
    
    // Load preferred unit
    this.loadPreferences();
  },

  onShow() {
    this.loadPreferences();
    
    // Check if editing existing record
    const editingRecordId = wx.getStorageSync('editingRecordId');
    if (editingRecordId) {
      // Clear the flag and load the record
      wx.removeStorageSync('editingRecordId');
      this.loadRecordForEdit(editingRecordId);
    }
  },

  loadRecordForEdit(id) {
    const records = wx.getStorageSync('glucoseRecords') || [];
    const record = records.find(r => r.id === id);
    
    if (!record) {
      wx.showToast({
        title: '记录不存在',
        icon: 'none'
      });
      return;
    }
    
    // Parse timestamp
    const recordDate = new Date(record.timestamp);
    const date = glucoseUtils.formatDate(recordDate, 'YYYY-MM-DD');
    const time = glucoseUtils.formatDate(recordDate, 'HH:mm');
    
    // Find type index
    const typeIndex = this.data.typeMap.indexOf(record.type);
    
    // Set unit index
    const unitIndex = record.unit === 'mg/dL' ? 0 : 1;
    
    this.setData({
      editMode: true,
      recordId: id,
      value: record.value.toString(),
      unit: record.unit,
      unitIndex: unitIndex,
      type: record.type,
      typeIndex: typeIndex >= 0 ? typeIndex : 0,
      customTime: record.customTime || '',
      showCustomTime: record.type === 'custom',
      date: date,
      time: time,
      note: record.note || ''
    });
  },

  loadPreferences() {
    const unit = wx.getStorageSync('preferredUnit') || 'mg/dL';
    const unitIndex = unit === 'mg/dL' ? 0 : 1;
    const referenceProfile = wx.getStorageSync('preferredReferenceProfile') || 'standard';
    const normalizedProfile = this.data.referenceProfileMap.includes(referenceProfile)
      ? referenceProfile
      : 'standard';
    const referenceProfileIndex = this.data.referenceProfileMap.indexOf(normalizedProfile);
    this.setData({ 
      unit,
      unitIndex,
      referenceProfile: normalizedProfile,
      referenceProfileIndex: referenceProfileIndex >= 0 ? referenceProfileIndex : 0
    });
    this.updateReferenceValues(unit, normalizedProfile);
  },

  updateReferenceValues(unit, profile = this.data.referenceProfile) {
    let references;
    let hint;
    const isMmol = unit === 'mmol/L';

    if (profile === 'pregnancy') {
      if (isMmol) {
        references = {
          fasting: '3.9-5.3 (目标)',
          oneHour: '3.9-7.8 (目标)',
          twoHour: '3.9-6.7 (目标)',
          threeHour: '3.9-6.1 (目标)'
        };
        hint = '提示: 孕期目标为空腹3.9-5.3, 餐后2小时≤6.7 mmol/L';
      } else {
        references = {
          fasting: '70-95 (目标)',
          oneHour: '70-140 (目标)',
          twoHour: '70-120 (目标)',
          threeHour: '70-110 (目标)'
        };
        hint = '提示: 孕期目标为空腹70-95, 餐后2小时≤120 mg/dL';
      }
    } else {
      if (isMmol) {
        references = {
          fasting: '3.9-5.6 (正常)',
          oneHour: '3.9-10.0 (正常)',
          twoHour: '3.9-7.8 (正常)',
          threeHour: '3.9-6.7 (正常)'
        };
        hint = '提示: 标准目标为空腹3.9-5.6, 餐后2小时≤7.8 mmol/L';
      } else {
        references = {
          fasting: '70-100 (正常)',
          oneHour: '70-180 (正常)',
          twoHour: '70-140 (正常)',
          threeHour: '70-120 (正常)'
        };
        hint = '提示: 标准目标为空腹70-100, 餐后2小时≤140 mg/dL';
      }
    }

    this.setData({ references, valueRangeHint: hint });
  },

  onValueInput(e) {
    this.setData({
      value: e.detail.value
    });
  },

  onUnitChange(e) {
    const index = e.detail.value;
    const unit = this.data.unitOptions[index];
    this.setData({
      unitIndex: index,
      unit: unit
    });
    this.updateReferenceValues(unit, this.data.referenceProfile);
  },

  onReferenceProfileChange(e) {
    const index = parseInt(e.detail.value, 10);
    const profile = this.data.referenceProfileMap[index] || 'standard';
    this.setData({
      referenceProfileIndex: index,
      referenceProfile: profile
    });
    wx.setStorageSync('preferredReferenceProfile', profile);
    this.updateReferenceValues(this.data.unit, profile);
  },

  onTypeChange(e) {
    const index = e.detail.value;
    const type = this.data.typeMap[index];
    this.setData({
      typeIndex: index,
      type: type,
      showCustomTime: type === 'custom'
    });
  },

  onCustomTimeInput(e) {
    this.setData({
      customTime: e.detail.value
    });
  },

  onDateChange(e) {
    this.setData({
      date: e.detail.value
    });
  },

  onTimeChange(e) {
    this.setData({
      time: e.detail.value
    });
  },

  onNoteInput(e) {
    this.setData({
      note: e.detail.value
    });
  },

  validateInput() {
    const { value, unit, customTime, type } = this.data;
    
    if (!value || value <= 0) {
      wx.showToast({
        title: '请输入有效的血糖值',
        icon: 'none'
      });
      return false;
    }

    // Validate range based on unit
    if (unit === 'mg/dL') {
      if (value < 20 || value > 600) {
        wx.showToast({
          title: '血糖值超出合理范围 (20-600 mg/dL)',
          icon: 'none'
        });
        return false;
      }
    } else {
      if (value < 1.1 || value > 33.3) {
        wx.showToast({
          title: '血糖值超出合理范围 (1.1-33.3 mmol/L)',
          icon: 'none'
        });
        return false;
      }
    }

    if (type === 'custom' && !customTime) {
      wx.showToast({
        title: '请输入自定义时间',
        icon: 'none'
      });
      return false;
    }

    return true;
  },

  saveRecord() {
    if (!this.validateInput()) {
      return;
    }

    const { editMode, recordId, value, unit, type, customTime, date, time, note } = this.data;
    
    // Create timestamp
    const timestamp = new Date(`${date} ${time}`).toISOString();
    
    // Get existing records
    const records = wx.getStorageSync('glucoseRecords') || [];
    
    if (editMode && recordId) {
      // Update existing record
      const index = records.findIndex(r => r.id === recordId);
      if (index !== -1) {
        // Preserve original creation info
        const originalCreatedAt = records[index].createdAt;
        records[index] = {
          id: recordId,
          value: parseFloat(value),
          unit: unit,
          type: type,
          customTime: type === 'custom' ? customTime : '',
          timestamp: timestamp,
          note: note,
          createdAt: originalCreatedAt,
          updatedAt: new Date().toISOString()
        };
      }
    } else {
      // Create new record
      const record = {
        id: Date.now().toString(),
        value: parseFloat(value),
        unit: unit,
        type: type,
        customTime: type === 'custom' ? customTime : '',
        timestamp: timestamp,
        note: note,
        createdAt: new Date().toISOString()
      };
      records.push(record);
    }
    
    // Save to storage
    wx.setStorageSync('glucoseRecords', records);

    // Show success message
    wx.showToast({
      title: editMode ? '更新成功' : '保存成功',
      icon: 'success',
      duration: 1500
    });

    // Navigate back or reset form after a short delay
    setTimeout(() => {
      if (editMode) {
        // Reset to add mode
        const now = new Date();
        this.setData({
          editMode: false,
          recordId: null,
          value: '',
          typeIndex: 0,
          type: 'fasting',
          customTime: '',
          showCustomTime: false,
          date: glucoseUtils.formatDate(now, 'YYYY-MM-DD'),
          time: glucoseUtils.formatDate(now, 'HH:mm'),
          note: ''
        });
        // Switch to history tab to see the updated record
        wx.switchTab({
          url: '/pages/history/history'
        });
      } else {
        // Reset form for adding another record
        this.resetForm();
      }
    }, 1500);
  },

  resetForm() {
    if (this.data.editMode) {
      wx.showModal({
        title: '确认重置',
        content: '重置将清空所有修改，确认继续吗？',
        success: (res) => {
          if (res.confirm) {
            this.loadRecordForEdit(this.data.recordId);
          }
        }
      });
    } else {
      const now = new Date();
      this.setData({
        value: '',
        typeIndex: 0,
        type: 'fasting',
        customTime: '',
        showCustomTime: false,
        date: glucoseUtils.formatDate(now, 'YYYY-MM-DD'),
        time: glucoseUtils.formatDate(now, 'HH:mm'),
        note: ''
      });
    }
  }
});
