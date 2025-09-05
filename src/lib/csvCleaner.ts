/**
 * CSV Data Cleaning Utilities
 * Handles special character removal and data cleaning
 */

export interface CleaningOptions {
  removeSpecialChars: boolean;
  allowedSpecialChars: string[];
  trimWhitespace: boolean;
}

const DEFAULT_CLEANING_OPTIONS: CleaningOptions = {
  removeSpecialChars: true,
  allowedSpecialChars: ['$', '/'],
  trimWhitespace: true
};

/**
 * Remove special characters from text except allowed ones
 */
export function cleanSpecialCharacters(
  text: string, 
  allowedChars: string[] = ['$', '/']
): string {
  if (!text || typeof text !== 'string') return text;
  
  // Create regex pattern to match any character that's not:
  // - alphanumeric (a-z, A-Z, 0-9)
  // - allowed special characters
  // - space, hyphen, underscore, period
  const allowedPattern = allowedChars.map(char => 
    char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  ).join('');
  
  const regex = new RegExp(`[^a-zA-Z0-9\\s\\-_.${allowedPattern}]`, 'g');
  
  return text.replace(regex, '');
}

/**
 * Clean and normalize a single cell value
 */
export function cleanCellValue(
  value: any, 
  options: Partial<CleaningOptions> = {}
): string {
  const opts = { ...DEFAULT_CLEANING_OPTIONS, ...options };
  
  if (value === null || value === undefined) return '';
  
  let cleaned = String(value);
  
  if (opts.trimWhitespace) {
    cleaned = cleaned.trim();
  }
  
  if (opts.removeSpecialChars) {
    cleaned = cleanSpecialCharacters(cleaned, opts.allowedSpecialChars);
  }
  
  // Remove extra whitespace
  cleaned = cleaned.replace(/\s+/g, ' ');
  
  return cleaned;
}

/**
 * Clean an entire row of data
 */
export function cleanRowData(
  row: any[], 
  options: Partial<CleaningOptions> = {}
): string[] {
  return row.map(cell => cleanCellValue(cell, options));
}

/**
 * Clean entire dataset
 */
export function cleanDataset(
  data: any[][], 
  options: Partial<CleaningOptions> = {}
): string[][] {
  return data.map(row => cleanRowData(row, options));
}

/**
 * Detect if first row likely contains headers
 */
export function detectHeaders(data: any[][]): boolean {
  if (!data || data.length < 2) return false;
  
  const firstRow = data[0];
  const secondRow = data[1];
  
  if (!firstRow || !secondRow) return false;
  
  // Check if first row has more text and less numbers compared to second row
  let firstRowTextCount = 0;
  let firstRowNumberCount = 0;
  let secondRowTextCount = 0;
  let secondRowNumberCount = 0;
  
  for (let i = 0; i < Math.min(firstRow.length, secondRow.length); i++) {
    const first = String(firstRow[i] || '').trim();
    const second = String(secondRow[i] || '').trim();
    
    // Check first row
    if (first.length > 0) {
      if (isNaN(Number(first)) || first.length > 15) {
        firstRowTextCount++;
      } else {
        firstRowNumberCount++;
      }
    }
    
    // Check second row
    if (second.length > 0) {
      if (isNaN(Number(second)) || second.length > 15) {
        secondRowTextCount++;
      } else {
        secondRowNumberCount++;
      }
    }
  }
  
  // Headers are likely if first row has more text than numbers
  // and second row has similar or different pattern
  return firstRowTextCount > firstRowNumberCount;
}

/**
 * Generate column names for CSV data
 */
export function generateColumnNames(
  data: any[][], 
  hasHeaders: boolean
): string[] {
  if (!data || data.length === 0) return [];
  
  const firstRow = data[0];
  if (!firstRow) return [];
  
  if (hasHeaders) {
    return firstRow.map((header, index) => {
      const cleaned = cleanCellValue(header);
      return cleaned || `Column ${index + 1}`;
    });
  } else {
    return firstRow.map((_, index) => `Column ${index + 1}`);
  }
}

/**
 * Process CSV data with cleaning and header detection
 */
export function processCSVData(rawData: any[][]): {
  hasHeaders: boolean;
  suggestedHeaders: string[];
  cleanedData: string[][];
  sampleData: string[][];
} {
  if (!rawData || rawData.length === 0) {
    return {
      hasHeaders: false,
      suggestedHeaders: [],
      cleanedData: [],
      sampleData: []
    };
  }
  
  const hasHeaders = detectHeaders(rawData);
  const suggestedHeaders = generateColumnNames(rawData, hasHeaders);
  const cleanedData = cleanDataset(rawData);
  const sampleData = cleanedData.slice(0, 5); // First 5 rows for preview
  
  return {
    hasHeaders,
    suggestedHeaders,
    cleanedData,
    sampleData
  };
}