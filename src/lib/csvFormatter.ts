import { cleanCellValue } from './csvCleaner';

export interface ColumnMapping {
  [key: string]: string;
}

export interface ValidationIssue {
  row: number;
  column: string;
  originalValue: string;
  suggestedValues: string[];
  type: 'duplicate' | 'invalid';
}

export interface FormattedData {
  data: any[];
  issues: ValidationIssue[];
  columnMapping: ColumnMapping;
}

// Standard CRM column names
export const STANDARD_COLUMNS = [
  'First Name',
  'Last Name', 
  'Email',
  'Phone',
  'Business Name',
  'Address',
  'City',
  'State',
  'ZIP',
  'timezone'
];

// Column detection patterns
const COLUMN_PATTERNS = {
  'First Name': /^(first|fname|firstname|given|givenname|name1|first[\s_-]?name)$/i,
  'Last Name': /^(last|lname|lastname|family|familyname|surname|name2|last[\s_-]?name)$/i,
  'Email': /^(email|e-mail|emailaddress|mail|email[\s_-]?account|e[\s_-]?mail[\s_-]?account)$/i,
  'Phone': /^(phone|telephone|tel|mobile|cell|number|contact|phone[\s_-]?number)$/i,
  'Business Name': /^(business|company|organization|org|business[\s_-]?name|company[\s_-]?name)$/i,
  'Address': /^(address|addr|street|location|add|street[\s_-]?address)$/i,
  'City': /^(city|town|municipality)$/i,
  'State': /^(state|province|region)$/i,
  'ZIP': /^(zip|zipcode|postal|postcode|postalcode|zip[\s_-]?code)$/i,
  'timezone': /^(timezone|tz|time_zone)$/i
};

export function detectColumnMapping(headers: string[], sampleData: any[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  
  headers.forEach(header => {
    const cleanHeader = header.trim();
    
    // Check against patterns
    for (const [standardColumn, pattern] of Object.entries(COLUMN_PATTERNS)) {
      if (pattern.test(cleanHeader)) {
        mapping[cleanHeader] = standardColumn;
        return;
      }
    }
    
    // Check sample data for phone numbers
    if (isPhoneColumn(cleanHeader, sampleData)) {
      mapping[cleanHeader] = 'Phone';
      return;
    }
    
    // Check sample data for emails
    if (isEmailColumn(cleanHeader, sampleData)) {
      mapping[cleanHeader] = 'Email';
      return;
    }
    
    // Check for ZIP codes
    if (isZipColumn(cleanHeader, sampleData)) {
      mapping[cleanHeader] = 'ZIP';
      return;
    }
  });
  
  return mapping;
}

function isPhoneColumn(column: string, sampleData: any[]): boolean {
  const phoneRegex = /^[\+]?[\d\s\-\(\)\.]{7,}$/;
  let phoneCount = 0;
  
  for (let i = 0; i < Math.min(10, sampleData.length); i++) {
    const value = String(sampleData[i][column] || '').trim();
    if (value && phoneRegex.test(value)) {
      phoneCount++;
    }
  }
  
  return phoneCount >= Math.min(5, sampleData.length * 0.5);
}

function isEmailColumn(column: string, sampleData: any[]): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let emailCount = 0;
  
  for (let i = 0; i < Math.min(10, sampleData.length); i++) {
    const value = String(sampleData[i][column] || '').trim();
    if (value && emailRegex.test(value)) {
      emailCount++;
    }
  }
  
  return emailCount >= Math.min(3, sampleData.length * 0.3);
}

function isZipColumn(column: string, sampleData: any[]): boolean {
  const zipRegex = /^\d{5}(-\d{4})?$/;
  let zipCount = 0;
  
  for (let i = 0; i < Math.min(10, sampleData.length); i++) {
    const value = String(sampleData[i][column] || '').trim();
    if (value && zipRegex.test(value)) {
      zipCount++;
    }
  }
  
  return zipCount >= Math.min(3, sampleData.length * 0.3);
}

export function cleanPhoneNumber(phone: string): string {
  if (!phone) return '';
  
  // First clean special characters except allowed ones ($ and /)
  const cleaned = cleanCellValue(phone);
  
  // Remove all non-digit characters except +
  const digits = cleaned.replace(/[^\d+]/g, '');
  
  // If it starts with +1, remove the +1
  if (digits.startsWith('+1')) {
    return digits.substring(2);
  }
  
  // If it starts with 1 and is 11 digits, remove the 1
  if (digits.startsWith('1') && digits.length === 11) {
    return digits.substring(1);
  }
  
  return digits;
}

export function cleanEmail(email: string): string {
  if (!email) return '';
  // Clean special characters first, then trim and lowercase
  const cleaned = cleanCellValue(email);
  return cleaned.trim().toLowerCase();
}

export function cleanName(name: string): string {
  if (!name) return '';
  // Clean special characters first
  const cleaned = cleanCellValue(name);
  return cleaned.trim().replace(/\s+/g, ' ').replace(/[^\w\s\-\']/g, '');
}

export function cleanZip(zip: string): string {
  if (!zip) return '';
  // Clean special characters first, then remove non-digit and non-hyphen characters
  const cleaned = cleanCellValue(zip);
  return cleaned.trim().replace(/[^\d-]/g, '');
}

export function parseAddress(addressString: string): { address: string; city: string; zip: string } {
  const parts = addressString.split(',').map(p => p.trim());
  
  if (parts.length >= 3) {
    // Format: "123 Main St, City, State ZIP" or "123 Main St, City, ZIP"
    const lastPart = parts[parts.length - 1];
    const zipMatch = lastPart.match(/\b\d{5}(-\d{4})?\b/);
    
    if (zipMatch) {
      const zip = zipMatch[0];
      const city = parts[parts.length - 2];
      const address = parts.slice(0, -2).join(', ');
      
      return { address, city, zip };
    }
  }
  
  // If parsing fails, return original as address
  return { address: addressString, city: '', zip: '' };
}

export function detectDuplicateValues(data: any[], column: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  
  data.forEach((row, index) => {
    const value = String(row[column] || '').trim();
    if (!value) return;
    
    // Check for multiple values separated by common delimiters
    // But be more careful to avoid false positives
    let separators = [',', ';', '|', '/'];
    
    // For timezone columns, exclude _ and / as they are valid timezone format characters
    if (column.toLowerCase().includes('timezone') || column.toLowerCase().includes('tz')) {
      separators = [',', ';', '|']; // Remove '/' for timezones
    }
    
    let foundSeparator = false;
    
    for (const separator of separators) {
      if (value.includes(separator)) {
        const parts = value.split(separator).map(p => p.trim()).filter(p => p);
        if (parts.length > 1) {
          // Additional validation: make sure split parts make sense
          const minPartLength = separator === '/' ? 2 : 3; // Allow shorter parts for slash
          const validParts = parts.filter(part => part.length >= minPartLength);
          
          if (validParts.length > 1) {
            issues.push({
              row: index,
              column,
              originalValue: value,
              suggestedValues: parts,
              type: 'duplicate'
            });
            foundSeparator = true;
            break;
          }
        }
      }
    }
    
    // Special handling for "and" - only split if it's clearly separating two complete items
    if (!foundSeparator && value.toLowerCase().includes(' and ')) {
      const parts = value.split(/\s+and\s+/i).map(p => p.trim()).filter(p => p);
      if (parts.length === 2) {
        // Only consider it a duplicate if both parts are substantial (for emails, names, etc.)
        const bothPartsSubstantial = parts.every(part => {
          // For emails, both parts should contain @ or be substantial text
          if (column.toLowerCase().includes('email')) {
            return part.includes('@') || part.length > 10;
          }
          // For names, both parts should be reasonable name length
          if (column.toLowerCase().includes('name')) {
            return part.length >= 2 && !/^\w{1,2}$/.test(part); // Not just 1-2 letters
          }
          // For other fields, both should be substantial
          return part.length >= 3;
        });
        
        if (bothPartsSubstantial) {
          issues.push({
            row: index,
            column,
            originalValue: value,
            suggestedValues: parts,
            type: 'duplicate'
          });
          foundSeparator = true;
        }
      }
    }
    
    // Check for space-separated phone numbers (only for phone columns)
    if (column.toLowerCase().includes('phone') && !foundSeparator) {
      // Look for patterns like "123-456-7890 098-765-4321" or "1234567890 0987654321"
      const phonePattern = /(\+?1?[\s-]?\(?[0-9]{3}\)?[\s-]?[0-9]{3}[\s-]?[0-9]{4})/g;
      const matches = value.match(phonePattern);
      if (matches && matches.length > 1) {
        // Verify these look like distinct phone numbers
        const cleanedMatches = matches.map(m => m.replace(/[\s\-\(\)]/g, ''));
        const uniqueNumbers = [...new Set(cleanedMatches)];
        
        if (uniqueNumbers.length > 1) {
          issues.push({
            row: index,
            column,
            originalValue: value,
            suggestedValues: matches.map(m => m.trim()),
            type: 'duplicate'
          });
        }
      }
    }
  });
  
  return issues;
}

export function formatCSVData(data: any[], columnMapping: ColumnMapping): FormattedData {
  const issues: ValidationIssue[] = [];
  const formattedData: any[] = [];
  
  // Detect all duplicate value issues first
  Object.keys(columnMapping).forEach(originalColumn => {
    const duplicateIssues = detectDuplicateValues(data, originalColumn);
    issues.push(...duplicateIssues);
  });
  
  // Create formatted data structure
  data.forEach((row, index) => {
    const formattedRow: any = {};
    
    // Map columns to standard names and clean data
    Object.entries(columnMapping).forEach(([originalColumn, standardColumn]) => {
      let value = String(row[originalColumn] || '').trim();
      
      // Skip if this row has issues that need user resolution
      const hasIssue = issues.some(issue => issue.row === index && issue.column === originalColumn);
      if (hasIssue) {
        formattedRow[standardColumn] = value; // Keep original for now
        return;
      }
      
      // Clean based on column type
      switch (standardColumn) {
        case 'Phone':
          value = cleanPhoneNumber(value);
          break;
        case 'Email':
          value = cleanEmail(value);
          break;
        case 'First Name':
        case 'Last Name':
        case 'Business Name':
          value = cleanName(value);
          break;
        case 'ZIP':
          value = cleanZip(value);
          break;
        case 'Address':
          // If this is a complete address, try to parse it
          if (!columnMapping['City'] && !columnMapping['ZIP']) {
            const parsed = parseAddress(value);
            if (parsed.city) {
              formattedRow['City'] = parsed.city;
            }
            if (parsed.zip) {
              formattedRow['ZIP'] = parsed.zip;
            }
            value = parsed.address;
          }
          break;
      }
      
      formattedRow[standardColumn] = value;
    });
    
    formattedData.push(formattedRow);
  });
  
  return {
    data: formattedData,
    issues,
    columnMapping
  };
}