/**
 * Script to convert CSV parking data to JSON format
 * Usage: ts-node scripts/csv-to-json.ts input.csv output.json
 * Or: node --loader ts-node/esm scripts/csv-to-json.ts input.csv output.json
 */

import * as fs from 'fs';
import * as path from 'path';

interface CSVRow {
  [key: string]: string | number;
}

// Simple CSV parser (for basic CSV files)
function parseCSV(csvText: string): CSVRow[] {
  const lines = csvText.split('\n').filter((line) => line.trim());
  if (lines.length === 0) return [];

  // Parse header
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));

  // Parse data rows
  const data: CSVRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    if (values.length === headers.length) {
      const row: CSVRow = {};
      headers.forEach((header, index) => {
        row[header] = values[index];
      });
      data.push(row);
    }
  }

  return data;
}

// Main function
function convertCSVToJSON(inputPath: string, outputPath: string): void {
  try {
    console.log(`Reading CSV from: ${inputPath}`);
    const csvText = fs.readFileSync(inputPath, 'utf-8');

    console.log('Parsing CSV...');
    const data = parseCSV(csvText);

    console.log(`Found ${data.length} rows`);

    // Convert timestamp fields if they exist
    const processedData = data.map((row) => {
      // Try to normalize timestamp fields
      const timestampFields = ['timestamp', 'time', 'date', 'datetime', 'created_at', 'updated_at'];
      for (const field of timestampFields) {
        if (row[field]) {
          // Try to parse and reformat
          try {
            const date = new Date(String(row[field]));
            if (!isNaN(date.getTime())) {
              row[field] = date.toISOString();
            }
          } catch (e) {
            // Keep original if parsing fails
          }
        }
      }

      // Ensure numeric fields are numbers
      const numericFields = [
        'latitude',
        'lat',
        'longitude',
        'lon',
        'lng',
        'car_count',
        'count',
        'vehicles',
        'occupancy'
      ];
      for (const field of numericFields) {
        if (row[field] !== undefined && row[field] !== null && row[field] !== '') {
          const num = parseFloat(String(row[field]));
          if (!isNaN(num)) {
            row[field] = num;
          }
        }
      }

      return row;
    });

    console.log(`Writing JSON to: ${outputPath}`);
    fs.writeFileSync(outputPath, JSON.stringify(processedData, null, 2));

    console.log('✓ Conversion complete!');
    console.log(`\nOutput file: ${outputPath}`);
    console.log(`\nNext steps:`);
    console.log(`1. Copy ${outputPath} to public/data/parking_data.json`);
    console.log(`2. Restart your dev server`);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error converting CSV to JSON:', errorMessage);
    console.error('\nFor more complex CSV files, consider using a library like csv-parser:');
    console.error('  npm install csv-parser');
    process.exit(1);
  }
}

// Get command line arguments
const args = process.argv.slice(2);
if (args.length < 2) {
  console.log('Usage: ts-node scripts/csv-to-json.ts <input.csv> <output.json>');
  console.log('\nExample:');
  console.log('  ts-node scripts/csv-to-json.ts ../parking_data.csv ../parking_data.json');
  process.exit(1);
}

const inputPath = path.resolve(args[0]);
const outputPath = path.resolve(args[1]);

// Check if input file exists
if (!fs.existsSync(inputPath)) {
  console.error(`Error: Input file not found: ${inputPath}`);
  process.exit(1);
}

convertCSVToJSON(inputPath, outputPath);

