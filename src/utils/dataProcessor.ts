/**
 * Process parking data from the Smart Parking Management Dataset
 * Expected format: Array of objects with timestamp, latitude, longitude, car_count
 */

import type {
  RawParkingData,
  ProcessedParkingData,
  AggregatedDataPoint,
  Statistics,
  SampleDataPoint
} from '../types';

/**
 * Process raw parking data into a format suitable for visualization
 */
export const processParkingData = (rawData: RawParkingData[]): ProcessedParkingData[] => {
  if (!Array.isArray(rawData) || rawData.length === 0) {
    console.warn('Invalid or empty data provided');
    return [];
  }

  return rawData
    .map((item, index): ProcessedParkingData | null => {
      // Handle different possible field names (including capitalized Timestamp)
      const timestamp = item.Timestamp || item.timestamp || item.time || item.date || item.datetime;
      
      // Try to get coordinates, or generate them from parking spot data
      let latitude = parseFloat(String(item.latitude || item.lat || item.y || ''));
      let longitude = parseFloat(String(item.longitude || item.lon || item.lng || item.x || ''));
      
      // If no coordinates, generate them based on Parking_Spot_ID and zone
      if (isNaN(latitude) || isNaN(longitude)) {
        const spotId = item.Parking_Spot_ID || item.parking_id || item.id || index;
        const zone = item.Parking_Lot_Section || 'Zone A';
        const coords = generateCoordinatesFromSpot(spotId, zone);
        latitude = coords.latitude;
        longitude = coords.longitude;
      }
      
      // Get car count from occupancy data
      const occupancyRate = parseFloat(String(item.Occupancy_Rate || item.occupancy || 0));
      const occupancyStatus = String(item.Occupancy_Status || '').toLowerCase();
      let carCount = parseInt(String(item.car_count || item.count || item.vehicles || 1), 10);
      
      // Use occupancy rate to determine count (0-1 scale, multiply by reasonable max)
      if (!isNaN(occupancyRate)) {
        carCount = Math.max(1, Math.round(occupancyRate * 10)); // Scale 0-1 to 1-10 cars
      } else if (occupancyStatus === 'occupied') {
        carCount = 1;
      } else if (occupancyStatus === 'vacant') {
        carCount = 0;
      }

      // Validate required fields
      if (!timestamp || isNaN(latitude) || isNaN(longitude)) {
        console.warn(`Skipping invalid data point at index ${index}:`, item);
        return null;
      }

      // Normalize timestamp
      let normalizedTimestamp: Date;
      if (typeof timestamp === 'string') {
        normalizedTimestamp = new Date(timestamp);
      } else if (timestamp instanceof Date) {
        normalizedTimestamp = timestamp;
      } else {
        // Try to parse as timestamp
        normalizedTimestamp = new Date(timestamp);
      }

      if (isNaN(normalizedTimestamp.getTime())) {
        console.warn(`Invalid timestamp at index ${index}:`, timestamp);
        return null;
      }

      return {
        id: String(item.Parking_Spot_ID || item.id || item.parking_id || `point-${index}`),
        timestamp: normalizedTimestamp.toISOString(),
        latitude,
        longitude,
        count: Math.max(0, carCount), // Allow 0 for vacant spots
        originalData: item
      };
    })
    .filter((item): item is ProcessedParkingData => item !== null);
};

/**
 * Generate coordinates for a parking spot based on spot ID and zone
 * This creates a grid pattern around Stanford Shopping Center
 */
function generateCoordinatesFromSpot(spotId: string | number, zone: string): { latitude: number; longitude: number } {
  // Stanford Shopping Center base coordinates
  const baseLat = 37.4436;
  const baseLon = -122.1703;
  
  // Convert spot ID to a number for consistent positioning
  const spotNum = typeof spotId === 'string' ? parseInt(spotId, 10) || 0 : spotId;
  
  // Zone offset (different zones in different areas of parking lot)
  const zoneOffsets: { [key: string]: { lat: number; lon: number } } = {
    'Zone A': { lat: 0, lon: 0 },
    'Zone B': { lat: 0.0005, lon: 0.0005 },
    'Zone C': { lat: -0.0005, lon: 0.0005 },
    'Zone D': { lat: 0.0005, lon: -0.0005 }
  };
  
  const zoneOffset = zoneOffsets[zone] || { lat: 0, lon: 0 };
  
  // Create a grid pattern: rows and columns
  const spotsPerRow = 50;
  const row = Math.floor(spotNum / spotsPerRow);
  const col = spotNum % spotsPerRow;
  
  // Spacing between spots (approximately 3-4 meters)
  const latSpacing = 0.00003; // ~3.3 meters
  const lonSpacing = 0.00004; // ~4.4 meters at this latitude
  
  return {
    latitude: baseLat + zoneOffset.lat + (row * latSpacing) - (25 * latSpacing), // Center the grid
    longitude: baseLon + zoneOffset.lon + (col * lonSpacing) - (25 * lonSpacing)
  };
}

/**
 * Aggregate data by time and location for density visualization
 */
export const aggregateByTimeAndLocation = (
  data: ProcessedParkingData[],
  currentTime: number,
  gridSize: number = 0.01
): AggregatedDataPoint[] => {
  if (!data || data.length === 0) return [];

  // Filter data by current time
  const timeFiltered = data.filter((item) => {
    const itemHour = new Date(item.timestamp).getHours();
    return itemHour === Math.floor(currentTime);
  });

  if (timeFiltered.length === 0) return [];

  // Create a grid for aggregation
  const grid = new Map<string, AggregatedDataPoint>();

  timeFiltered.forEach((item) => {
    // Round coordinates to grid cells
    const gridLat = Math.round(item.latitude / gridSize) * gridSize;
    const gridLon = Math.round(item.longitude / gridSize) * gridSize;
    const key = `${gridLat},${gridLon}`;

    if (!grid.has(key)) {
      grid.set(key, {
        latitude: gridLat,
        longitude: gridLon,
        count: 0,
        density: 0,
        points: []
      });
    }

    const cell = grid.get(key)!;
    cell.count += item.count || 1;
    cell.points.push(item);
  });

  // Calculate density (count per grid cell)
  const aggregated = Array.from(grid.values()).map((cell) => {
    // Density is normalized by the number of points in the cell
    cell.density = cell.count / Math.max(1, cell.points.length);
    return cell;
  });

  return aggregated;
};

/**
 * Calculate statistics for the dataset
 */
export const calculateStatistics = (data: ProcessedParkingData[]): Statistics => {
  if (!data || data.length === 0) {
    return {
      totalPoints: 0,
      totalCars: 0,
      avgCarsPerPoint: 0,
      timeRange: { min: null, max: null },
      locationBounds: { minLat: null, maxLat: null, minLon: null, maxLon: null }
    };
  }

  const counts = data.map((d) => d.count || 1);
  const timestamps = data.map((d) => new Date(d.timestamp).getTime());
  const latitudes = data.map((d) => d.latitude);
  const longitudes = data.map((d) => d.longitude);

  return {
    totalPoints: data.length,
    totalCars: counts.reduce((a, b) => a + b, 0),
    avgCarsPerPoint: counts.reduce((a, b) => a + b, 0) / data.length,
    timeRange: {
      min: new Date(Math.min(...timestamps)),
      max: new Date(Math.max(...timestamps))
    },
    locationBounds: {
      minLat: Math.min(...latitudes),
      maxLat: Math.max(...latitudes),
      minLon: Math.min(...longitudes),
      maxLon: Math.max(...longitudes)
    }
  };
};

/**
 * Filter data by time range
 */
export const filterByTimeRange = (
  data: ProcessedParkingData[],
  startTime: Date | string,
  endTime: Date | string
): ProcessedParkingData[] => {
  if (!data || data.length === 0) return [];

  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();

  return data.filter((item) => {
    const itemTime = new Date(item.timestamp).getTime();
    return itemTime >= start && itemTime <= end;
  });
};

/**
 * Get data for a specific hour
 */
export const getDataForHour = (data: ProcessedParkingData[], hour: number): ProcessedParkingData[] => {
  if (!data || data.length === 0) return [];

  return data.filter((item) => {
    const itemHour = new Date(item.timestamp).getHours();
    return itemHour === hour;
  });
};

