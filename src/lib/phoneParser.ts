import { AREA_CODE_TIMEZONES, COUNTRY_CODE_TIMEZONES } from './areaCodes';

export interface PhoneParseResult {
  originalValue: string;
  cleanedNumber: string;
  countryCode?: string;
  areaCode?: string;
  timezone?: string;
  confidence: 'high' | 'medium' | 'low' | 'none';
}

export const parsePhoneNumber = (phone: string): PhoneParseResult => {
  if (!phone) {
    return {
      originalValue: phone,
      cleanedNumber: '',
      confidence: 'none'
    };
  }

  // Clean the phone number - remove all non-digits
  const cleanedNumber = phone.toString().replace(/\D/g, '');
  
  if (cleanedNumber.length === 0) {
    return {
      originalValue: phone,
      cleanedNumber: '',
      confidence: 'none'
    };
  }

  let countryCode: string | undefined;
  let areaCode: string | undefined;
  let timezone: string | undefined;
  let confidence: 'high' | 'medium' | 'low' | 'none' = 'none';

  // Handle different phone number formats
  if (cleanedNumber.length === 10) {
    // US/Canada 10-digit number (assume country code 1)
    countryCode = '1';
    areaCode = cleanedNumber.substring(0, 3);
    timezone = AREA_CODE_TIMEZONES[areaCode];
    confidence = timezone ? 'high' : 'medium';
  } else if (cleanedNumber.length === 11 && cleanedNumber.startsWith('1')) {
    // US/Canada 11-digit number starting with 1
    countryCode = '1';
    areaCode = cleanedNumber.substring(1, 4);
    timezone = AREA_CODE_TIMEZONES[areaCode];
    confidence = timezone ? 'high' : 'medium';
  } else if (cleanedNumber.length >= 7 && cleanedNumber.length <= 15) {
    // International number - try to parse country code
    
    // Try different country code lengths (1-4 digits)
    for (let ccLength = 1; ccLength <= 4; ccLength++) {
      if (cleanedNumber.length > ccLength) {
        const potentialCC = cleanedNumber.substring(0, ccLength);
        
        if (COUNTRY_CODE_TIMEZONES[potentialCC]) {
          countryCode = potentialCC;
          timezone = COUNTRY_CODE_TIMEZONES[potentialCC];
          confidence = 'medium';
          
          // For NANP countries (country code 1), also try to get area code
          if (potentialCC === '1' && cleanedNumber.length >= ccLength + 3) {
            areaCode = cleanedNumber.substring(ccLength, ccLength + 3);
            const areaTimezone = AREA_CODE_TIMEZONES[areaCode];
            if (areaTimezone) {
              timezone = areaTimezone;
              confidence = 'high';
            }
          }
          break;
        }
      }
    }
  }

  // If no timezone found but we have an area code, mark as low confidence
  if (!timezone && areaCode) {
    confidence = 'low';
  }

  return {
    originalValue: phone,
    cleanedNumber,
    countryCode,
    areaCode,
    timezone,
    confidence
  };
};

export const detectPhoneColumns = (headers: string[], sampleData: any[]): string[] => {
  const phonePatterns = [
    /phone/i,
    /mobile/i,
    /cell/i,
    /telephone/i,
    /contact/i,
    /number/i,
    /tel/i
  ];

  const potentialPhoneColumns: string[] = [];

  headers.forEach(header => {
    // Check if header matches phone patterns
    const matchesPattern = phonePatterns.some(pattern => pattern.test(header));
    
    if (matchesPattern) {
      // Verify with sample data
      const phoneCount = sampleData.slice(0, 10).filter(row => {
        const value = row[header];
        if (!value) return false;
        
        const cleaned = value.toString().replace(/\D/g, '');
        return cleaned.length >= 7 && cleaned.length <= 15;
      }).length;

      // If at least 30% of sample data looks like phone numbers, include this column
      if (phoneCount >= Math.ceil(sampleData.slice(0, 10).length * 0.3)) {
        potentialPhoneColumns.push(header);
      }
    }
  });

  return potentialPhoneColumns;
};

export const processDataWithTimezones = (data: any[], phoneColumn: string): any[] => {
  return data.map(row => {
    const phoneValue = row[phoneColumn];
    const parseResult = parsePhoneNumber(phoneValue);
    
    return {
      ...row,
      timezone: parseResult.timezone || 'Unknown',
      timezone_confidence: parseResult.confidence,
      country_code: parseResult.countryCode || '',
      area_code: parseResult.areaCode || ''
    };
  });
};