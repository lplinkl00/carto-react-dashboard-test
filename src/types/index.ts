/**
 * Type definitions for the car density dashboard
 */

export interface RawParkingData {
  timestamp?: string | Date;
  Timestamp?: string | Date;
  time?: string | Date;
  date?: string | Date;
  datetime?: string | Date;
  latitude?: number | string;
  lat?: number | string;
  y?: number | string;
  longitude?: number | string;
  lon?: number | string;
  lng?: number | string;
  x?: number | string;
  car_count?: number | string;
  count?: number | string;
  vehicles?: number | string;
  occupancy?: number | string;
  Occupancy_Rate?: number | string;
  Occupancy_Status?: string;
  Parking_Spot_ID?: string | number;
  Parking_Lot_Section?: string;
  id?: string;
  parking_id?: string;
  [key: string]: unknown;
}

export interface ProcessedParkingData {
  id: string;
  timestamp: string;
  latitude: number;
  longitude: number;
  count: number;
  originalData: RawParkingData;
}

export interface AggregatedDataPoint {
  latitude: number;
  longitude: number;
  count: number;
  density: number;
  points: ProcessedParkingData[];
}

export interface DensityStats {
  min: number;
  max: number;
  avg: number;
}

export interface Statistics {
  totalPoints: number;
  totalCars: number;
  avgCarsPerPoint: number;
  timeRange: {
    min: Date | null;
    max: Date | null;
  };
  locationBounds: {
    minLat: number | null;
    maxLat: number | null;
    minLon: number | null;
    maxLon: number | null;
  };
}

export interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface SampleDataPoint extends RawParkingData {
  timestamp: string;
  latitude: number;
  longitude: number;
  car_count: number;
  parking_id: string;
  status: string;
}

