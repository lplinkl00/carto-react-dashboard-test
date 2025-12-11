# Quick Start Guide

## Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Add your dataset:**
   - Download the dataset from [Kaggle](https://www.kaggle.com/datasets/datasetengineer/smart-parking-management-dataset)
   - If you have a CSV file, convert it to JSON:
     ```bash
     node scripts/csv-to-json.js your_data.csv output.json
     ```
   - Copy the JSON file to `public/data/parking_data.json`
   - Or use the sample data (automatically loaded if no data file is found)

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   - Navigate to `http://localhost:3000`
   - The dashboard will load with your data or sample data

## Using the Dashboard

- **Timeline Control**: Use the timeline widget at the bottom to scrub through different times
- **Play/Pause**: Click the play button to animate through time automatically
- **Map Interaction**: 
  - Pan: Click and drag
  - Zoom: Scroll or pinch
  - Rotate: Right-click and drag (or Ctrl+click)
- **Tooltips**: Hover over points on the map to see density information

## Troubleshooting

### Data not loading?
- Check that `public/data/parking_data.json` exists and is valid JSON
- Check browser console for errors
- The dashboard will use sample data if your file is not found

### Map not displaying?
- Ensure you have an internet connection (CARTO basemap requires internet)
- Check browser console for errors
- Try a different browser

### Performance issues?
- Reduce the number of data points
- Increase the grid size in `dataProcessor.js` (aggregateByTimeAndLocation function)

