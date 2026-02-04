# Glucose Tracker WeChat Mini Program

血糖追踪微信小程序 - A comprehensive glucose tracking application for WeChat.

## Features

### 1. Glucose Input (记录血糖)
- Enter glucose values in **mg/dL** or **mmol/L**
- Select measurement type:
  - Fasting Plasma Glucose (空腹)
  - 1-hour Postprandial (餐后1小时)
  - 2-hour Postprandial (餐后2小时)
  - 3-hour Postprandial (餐后3小时)
  - Custom time after meal (自定义)
- Set date and time for each measurement
- Add optional notes

### 2. Chart Display (血糖图表)
- Visual line chart showing glucose trends
- Color-coded data points:
  - 🟢 Green: Normal range
  - 🟡 Orange: Warning (slightly elevated)
  - 🔴 Red: Danger (requires attention)
- Statistics dashboard:
  - Average glucose level
  - Highest and lowest values
  - Normal range percentage
- Shows last 30 records
- Switch between mg/dL and mmol/L units

### 3. History & Export (历史记录)
- View all recorded measurements
- Filter by date range
- Delete individual records
- Export data as CSV file
- Export chart as image (via screenshot)
- Switch display units

## Normal Glucose Ranges

### mg/dL
- **Fasting**: 70-100 (Normal), 100-126 (Warning), >126 (Danger)
- **1-hour post-meal**: 70-180 (Normal), 180-200 (Warning), >200 (Danger)
- **2-hour post-meal**: 70-140 (Normal), 140-180 (Warning), >180 (Danger)
- **3-hour post-meal**: 70-120 (Normal), 120-140 (Warning), >140 (Danger)

### mmol/L
- **Fasting**: 3.9-5.6 (Normal), 5.6-7.0 (Warning), >7.0 (Danger)
- **1-hour post-meal**: 3.9-10.0 (Normal), 10.0-11.1 (Warning), >11.1 (Danger)
- **2-hour post-meal**: 3.9-7.8 (Normal), 7.8-10.0 (Warning), >10.0 (Danger)
- **3-hour post-meal**: 3.9-6.7 (Normal), 6.7-7.8 (Warning), >7.8 (Danger)

## Project Structure

```
glucose-tracker/
├── app.js                 # Application entry point
├── app.json              # App configuration
├── app.wxss              # Global styles
├── sitemap.json          # Sitemap configuration
├── utils/
│   ├── glucoseUtils.js   # Utility functions for glucose calculations
│   └── chartHelper.js    # Chart drawing helper
├── pages/
│   ├── home/             # Home page with chart
│   │   ├── home.js
│   │   ├── home.wxml
│   │   ├── home.wxss
│   │   └── home.json
│   ├── input/            # Input page for recording
│   │   ├── input.js
│   │   ├── input.wxml
│   │   ├── input.wxss
│   │   └── input.json
│   └── history/          # History page with filters
│       ├── history.js
│       ├── history.wxml
│       ├── history.wxss
│       └── history.json
└── images/               # Tab bar icons (need to be added)
    ├── chart.png
    ├── chart-active.png
    ├── add.png
    ├── add-active.png
    ├── history.png
    └── history-active.png
```

## Usage Guide

### Adding a Glucose Reading
1. Click the "记录" (Record) tab or the + button
2. Enter the glucose value
3. Select the unit (mg/dL or mmol/L)
4. Choose the measurement type
5. Adjust date/time if needed
6. Add optional notes
7. Click "保存" (Save)

### Viewing Charts
1. Go to the "图表" (Chart) tab
2. View the line chart showing your glucose trends
3. See statistics at the top
4. Click "切换" to switch between mg/dL and mmol/L
5. Recent 5 records are shown below the chart

### Managing History
1. Go to the "历史" (History) tab
2. Click "筛选" to filter by date range
3. Click "导出数据" to export as CSV
4. Click "导出图表" to be directed to chart page for screenshot
5. Swipe left on a record to delete

## Data Storage
- All data is stored locally using WeChat's `wx.setStorageSync()`
- Data persists between sessions
- No cloud sync (can be added in future versions)

## Technical Details

### Unit Conversion
- mg/dL to mmol/L: divide by 18
- mmol/L to mg/dL: multiply by 18

### Color Coding Logic
- Status is determined by comparing values against normal ranges
- Each measurement type has different thresholds
- Visual feedback helps users quickly identify concerning readings

## Future Enhancements
- [ ] Cloud backup and sync
- [ ] Data sharing with healthcare providers
- [ ] Medication and meal tracking
- [ ] Reminders for measurements
- [ ] Advanced analytics and insights
- [ ] Multiple user profiles
- [ ] Integration with glucose meters via Bluetooth

## License
This project is open source and available for personal use.

## Support
For issues or questions, please contact the developer or submit an issue in the repository.

---

**Note**: This mini program is for personal health tracking only and should not replace professional medical advice. Always consult with healthcare professionals for medical decisions.
