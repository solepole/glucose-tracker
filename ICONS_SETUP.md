## Tab Bar Icons Setup Guide

Since WeChat mini programs require actual image files for tab bar icons, you have two options:

### Option 1: Use Text-Only Tabs (Quick Start)

Remove the icon paths from `app.json` by updating the tabBar configuration:

```json
"tabBar": {
  "color": "#999999",
  "selectedColor": "#4A90E2",
  "backgroundColor": "#ffffff",
  "borderStyle": "black",
  "list": [
    {
      "pagePath": "pages/home/home",
      "text": "图表"
    },
    {
      "pagePath": "pages/input/input",
      "text": "记录"
    },
    {
      "pagePath": "pages/history/history",
      "text": "历史"
    }
  ]
}
```

### Option 2: Add Icon Images

Create a folder named `images` in the project root and add 6 PNG files:

#### Required Icons (40x40 pixels recommended):
- `chart.png` - Inactive chart/graph icon (gray)
- `chart-active.png` - Active chart/graph icon (blue #4A90E2)
- `add.png` - Inactive add/plus icon (gray)
- `add-active.png` - Active add/plus icon (blue #4A90E2)
- `history.png` - Inactive history/list icon (gray)
- `history-active.png` - Active history/list icon (blue #4A90E2)

#### Creating Icons:
You can create simple icons using:
1. **Figma/Sketch/Adobe XD** - Design simple icons
2. **Online Icon Generators**:
   - https://www.flaticon.com/
   - https://icons8.com/
   - https://www.iconfinder.com/
3. **Unicode Emoji to PNG**:
   - Chart: 📊
   - Add: ➕
   - History: 📋

#### Quick Command to Create Placeholder Icons:
If you have ImageMagick installed:
```bash
# Create gray icons
convert -size 40x40 xc:gray -pointsize 30 -gravity center -annotate +0+0 "📊" images/chart.png
convert -size 40x40 xc:gray -pointsize 30 -gravity center -annotate +0+0 "➕" images/add.png
convert -size 40x40 xc:gray -pointsize 30 -gravity center -annotate +0+0 "📋" images/history.png

# Create blue icons (active)
convert -size 40x40 xc:"#4A90E2" -pointsize 30 -gravity center -annotate +0+0 "📊" images/chart-active.png
convert -size 40x40 xc:"#4A90E2" -pointsize 30 -gravity center -annotate +0+0 "➕" images/add-active.png
convert -size 40x40 xc:"#4A90E2" -pointsize 30 -gravity center -annotate +0+0 "📋" images/history-active.png
```

### Current Status
The `app.json` file is configured to look for icons in the `images/` folder. Until you add the icons, WeChat Developer Tools will show warnings, but the app will still work with text-only tabs.
