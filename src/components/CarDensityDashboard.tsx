import React, { useState, useEffect, useMemo } from 'react';
import DeckGL from '@deck.gl/react';
import { Map } from 'react-map-gl/maplibre';
import { BASEMAP } from '@deck.gl/carto';
import { ScatterplotLayer } from '@deck.gl/layers';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import { _TimelineWidget as TimelineWidget } from '@deck.gl/widgets';
import { processParkingData, aggregateByTimeAndLocation } from '../utils/dataProcessor';
import type { ProcessedParkingData, AggregatedDataPoint, DensityStats, ViewState, SampleDataPoint } from '../types';
import './CarDensityDashboard.css';

const INITIAL_VIEW_STATE: ViewState = {
  longitude: -122.1703,
  latitude: 37.4436,
  zoom: 15,
  pitch: 45,
  bearing: 0
};

const CarDensityDashboard: React.FC = () => {
  const [data, setData] = useState<ProcessedParkingData[]>([]);
  const [filteredData, setFilteredData] = useState<ProcessedParkingData[]>([]);
  const [timeRange, setTimeRange] = useState<[number, number]>([0, 24]);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Load data on component mount
  useEffect(() => {
    loadData();
  }, []);

  // Filter data based on current time
  useEffect(() => {
    if (data.length > 0) {
      const filtered = data.filter((item) => {
        const itemHour = new Date(item.timestamp).getHours();
        return itemHour === Math.floor(currentTime);
      });
      setFilteredData(filtered);
    }
  }, [currentTime, data]);

  const loadData = async (): Promise<void> => {
    try {
      setLoading(true);
      // Try to load from public/data directory
      const response = await fetch('/data/parking_data.json');
      if (!response.ok) {
        throw new Error('Data file not found. Please add parking_data.json to public/data/');
      }
      const rawData = await response.json();
      const processed = processParkingData(rawData);
      setData(processed);

      // Set time range based on data
      if (processed.length > 0) {
        const times = processed.map((d) => new Date(d.timestamp).getHours());
        const minTime = Math.min(...times);
        const maxTime = Math.max(...times);
        setTimeRange([minTime, maxTime]);
        setCurrentTime(minTime);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error loading data:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setLoading(false);
      // Load sample data for demonstration
      loadSampleData();
    }
  };

  const loadSampleData = (): void => {
    // Generate sample data for demonstration
    const sampleData = generateSampleData();
    const processed = processParkingData(sampleData);
    setData(processed);
    setTimeRange([0, 23]);
    setCurrentTime(0);
  };

  // Aggregate data for heatmap visualization
  // Filter out points with count 0 (vacant spots) for better visualization
  // Use smaller grid size for parking spots (0.0001 degrees ≈ 11 meters)
  const aggregatedData = useMemo<AggregatedDataPoint[]>(() => {
    if (filteredData.length === 0) return [];
    const occupiedData = filteredData.filter(d => d.count > 0);
    if (occupiedData.length === 0) return [];
    // Use smaller grid for parking lot visualization
    return aggregateByTimeAndLocation(occupiedData, currentTime, 0.0001);
  }, [filteredData, currentTime]);

  // Calculate density statistics
  const densityStats = useMemo<DensityStats>(() => {
    if (aggregatedData.length === 0) return { min: 0, max: 0, avg: 0 };
    const densities = aggregatedData.map((d) => d.density || d.count || 1);
    return {
      min: Math.min(...densities),
      max: Math.max(...densities),
      avg: densities.reduce((a, b) => a + b, 0) / densities.length
    };
  }, [aggregatedData]);

  // Define layers
  const layers = [
    // Heatmap layer for density visualization
    new HeatmapLayer<AggregatedDataPoint>({
      id: 'car-density-heatmap',
      data: aggregatedData,
      getPosition: (d: AggregatedDataPoint) => [d.longitude, d.latitude],
      getWeight: (d: AggregatedDataPoint) => d.density || d.count || 1,
      radiusPixels: 80,
      intensity: 1.5,
      threshold: 0.03,
      colorRange: [
        [0, 0, 255, 0],      // Blue (low density)
        [0, 255, 255, 128],  // Cyan
        [0, 255, 0, 192],    // Green
        [255, 255, 0, 255],  // Yellow
        [255, 165, 0, 255],  // Orange
        [255, 0, 0, 255]     // Red (high density)
      ]
    }),
    // Scatterplot layer for individual parking spots
    new ScatterplotLayer<AggregatedDataPoint>({
      id: 'car-density-points',
      data: aggregatedData,
      getPosition: (d: AggregatedDataPoint) => [d.longitude, d.latitude],
      getRadius: (d: AggregatedDataPoint) => Math.max(2, Math.min(8, (d.density || d.count || 1) * 1.5)),
      getFillColor: (d: AggregatedDataPoint) => {
        const density = d.density || d.count || 1;
        const normalized = (density - densityStats.min) / (densityStats.max - densityStats.min || 1);
        if (normalized < 0.2) return [0, 0, 255, 180];      // Blue (low occupancy)
        if (normalized < 0.4) return [0, 255, 255, 200];    // Cyan
        if (normalized < 0.6) return [0, 255, 0, 220];       // Green
        if (normalized < 0.8) return [255, 255, 0, 240];     // Yellow
        return [255, 0, 0, 255];                              // Red (high occupancy)
      },
      pickable: true,
      radiusMinPixels: 2,
      radiusMaxPixels: 12,
      radiusScale: 1
    })
  ];

  // Timeline widget configuration
  const timelineWidget = useMemo(() => {
    const widget = new TimelineWidget({
      timeRange: timeRange,
      step: 1,
      playInterval: 1000,
      onTimeChange: (time: number) => {
        setCurrentTime(time);
      }
    });
    return widget;
  }, [timeRange]);

  const handlePlayPause = (): void => {
    const newPlayingState = !isPlaying;
    setIsPlaying(newPlayingState);
    // TimelineWidget controls playback through the widget itself
    // The play/pause state is managed internally by the widget
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading parking data...</p>
      </div>
    );
  }

  if (error && data.length === 0) {
    return (
      <div className="dashboard-error">
        <h2>Data Loading Error</h2>
        <p>{error}</p>
        <p>Using sample data for demonstration.</p>
        <p>To use your own data, please add parking_data.json to the public/data/ directory.</p>
      </div>
    );
  }

  return (
    <div className="car-density-dashboard">
      <div className="dashboard-header">
        <h1>Car Density Over Time</h1>
        <div className="dashboard-controls">
          <div className="time-display">
            <span>Time: {String(Math.floor(currentTime)).padStart(2, '0')}:00</span>
          </div>
          <button
            className="play-pause-btn"
            onClick={handlePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <div className="stats">
            <span>Points: {aggregatedData.length}</span>
            {densityStats.max > 0 && (
              <span>Max Density: {Math.round(densityStats.max)}</span>
            )}
          </div>
        </div>
      </div>

      <DeckGL
        initialViewState={INITIAL_VIEW_STATE}
        controller={true}
        layers={layers}
        widgets={[timelineWidget]}
        getTooltip={({ object }) => {
          if (!object) return null;
          const point = object as AggregatedDataPoint;
          return {
            html: `
              <div class="tooltip">
                <strong>Car Density</strong><br/>
                Count: ${point.count || point.density || 'N/A'}<br/>
                Location: ${point.latitude?.toFixed(4)}, ${point.longitude?.toFixed(4)}
              </div>
            `,
            style: {
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              color: 'white',
              padding: '10px',
              borderRadius: '4px',
              fontSize: '12px'
            }
          };
        }}
      >
        <Map
          mapStyle={BASEMAP.POSITRON}
          reuseMaps
        />
      </DeckGL>
    </div>
  );
};

// Generate sample data for demonstration
const generateSampleData = (): SampleDataPoint[] => {
  const sampleData: SampleDataPoint[] = [];
  // Stanford Shopping Center, Palo Alto, CA coordinates
  const baseLat = 37.4436;
  const baseLon = -122.1703;
  const numPoints = 500;

  // Generate data for different times of day
  for (let hour = 0; hour < 24; hour++) {
    for (let i = 0; i < numPoints; i++) {
      // Vary density based on time (more cars during rush hours)
      const rushHourMultiplier = hour >= 7 && hour <= 9 ? 2 : hour >= 17 && hour <= 19 ? 2 : 0.5;
      const count = Math.floor(Math.random() * 10 * rushHourMultiplier) + 1;

      sampleData.push({
        timestamp: new Date(2024, 0, 1, hour, Math.floor(Math.random() * 60)).toISOString(),
        latitude: baseLat + (Math.random() - 0.5) * 0.005,
        longitude: baseLon + (Math.random() - 0.5) * 0.005,
        car_count: count,
        parking_id: `P${i}`,
        status: 'occupied'
      });
    }
  }

  return sampleData;
};

export default CarDensityDashboard;

