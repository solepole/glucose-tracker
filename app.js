// app.js
App({
  onLaunch() {
    // Initialize local storage if needed
    const records = wx.getStorageSync('glucoseRecords');
    if (!records) {
      wx.setStorageSync('glucoseRecords', []);
    }
    
    // Set default unit preference
    const unit = wx.getStorageSync('preferredUnit');
    if (!unit) {
      wx.setStorageSync('preferredUnit', 'mg/dL');
    }

    const referenceProfile = wx.getStorageSync('preferredReferenceProfile');
    if (!referenceProfile) {
      wx.setStorageSync('preferredReferenceProfile', 'standard');
    }
  },
  
  globalData: {
    userInfo: null
  }
})
