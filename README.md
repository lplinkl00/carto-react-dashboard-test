# Car Density Dashboard

A React + TypeScript dashboard that visualizes car density over time using CARTO basemap, deck.gl, and the deck.gl Timeline Widget. This dashboard shows how car density changes throughout the day in different areas.

## Features

- 🗺️ **CARTO Basemap Integration** - Beautiful, high-performance map rendering
- 📊 **Interactive Heatmap Visualization** - Real-time density visualization using deck.gl
- ⏱️ **Timeline Widget** - Play/pause timeline to see density changes over time
- 🎨 **Modern UI** - Clean, responsive interface with smooth animations
- 📈 **Density Statistics** - Real-time statistics showing point counts and max density

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- TypeScript (included in dependencies)

## Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

3. Download the Smart Parking Management Dataset from Kaggle:
   - Visit: https://www.kaggle.com/datasets/datasetengineer/smart-parking-management-dataset
   - Download the dataset
   - Extract the CSV files

4. Convert the dataset to JSON format:
   - The dataset should be converted to JSON format
   - Expected fields: `timestamp`, `latitude`, `longitude`, `car_count` (or similar)
   - Place the JSON file at `public/data/parking_data.json`

## Dataset Format

The dashboard expects a JSON file with the following structure:

```json
[
  {
    "timestamp": "2024-01-01T08:00:00Z",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "car_count": 5,
    "parking_id": "P001"
  },
  ...
]
```

### Supported Field Names

The data processor is flexible and supports various field name variations:
- **Timestamp**: `timestamp`, `time`, `date`, `datetime`
- **Latitude**: `latitude`, `lat`, `y`
- **Longitude**: `longitude`, `lon`, `lng`, `x`
- **Car Count**: `car_count`, `count`, `vehicles`, `occupancy`

## Running the Application

1. Start the development server:
```bash
npm run dev
```

2. Open your browser and navigate to `http://localhost:3000`

3. If you haven't added your dataset yet, the dashboard will use sample data for demonstration

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Usage

1. **View the Map**: The dashboard displays a map with car density visualized as a heatmap
2. **Use the Timeline**: 
   - Use the timeline widget at the bottom to scrub through different times
   - Click the play/pause button to animate through time
3. **Interact with Points**: Hover over points on the map to see detailed information
4. **Adjust View**: Use mouse/touch controls to pan, zoom, and rotate the map

## Project Structure

```
sample-dashboard/
├── public/
│   └── data/
│       └── parking_data.json  # Your dataset goes here
├── src/
│   ├── components/
│   │   ├── CarDensityDashboard.tsx
│   │   └── CarDensityDashboard.css
│   ├── utils/
│   │   └── dataProcessor.ts
│   ├── types/
│   │   └── index.ts
│   ├── App.tsx
│   ├── App.css
│   ├── main.tsx
│   └── index.css
├── scripts/
│   └── csv-to-json.ts
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Technologies Used

- **React** - UI framework
- **TypeScript** - Type-safe JavaScript
- **deck.gl** - WebGL-powered visualization framework
- **@deck.gl/carto** - CARTO basemap integration
- **@deck.gl/widgets** - Timeline widget
- **MapLibre GL** - Map rendering
- **Vite** - Build tool and dev server

## Converting CSV to JSON

If your dataset is in CSV format, you can convert it using the provided TypeScript script:

```bash
npx ts-node scripts/csv-to-json.ts your_dataset.csv output.json
```

Or using Python:

```python
import pandas as pd
import json

# Read CSV
df = pd.read_csv('your_dataset.csv')

# Convert to JSON
df.to_json('parking_data.json', orient='records', date_format='iso')
```

Or using Node.js with csv-parser:

```bash
npm install csv-parser
```

```javascript
const fs = require('fs');
const csv = require('csv-parser');

const results = [];
fs.createReadStream('your_dataset.csv')
  .pipe(csv())
  .on('data', (data) => results.push(data))
  .on('end', () => {
    fs.writeFileSync('parking_data.json', JSON.stringify(results, null, 2));
  });
```

## Troubleshooting

### Data not loading
- Ensure `public/data/parking_data.json` exists
- Check that the JSON file is valid
- Verify that required fields (timestamp, latitude, longitude) are present

### Map not displaying
- Check browser console for errors
- Ensure you have an internet connection (for CARTO basemap tiles)
- Verify that all dependencies are installed correctly

### Performance issues
- For large datasets, consider aggregating data before loading
- Reduce the number of data points or increase grid size in aggregation

## License

This project is open source and available for use.

## Acknowledgments

- Dataset: [Smart Parking Management Dataset](https://www.kaggle.com/datasets/datasetengineer/smart-parking-management-dataset) by datasetengineer
- CARTO for providing excellent basemaps
- deck.gl team for the powerful visualization framework

