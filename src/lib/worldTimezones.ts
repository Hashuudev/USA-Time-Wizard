export const WORLD_TIMEZONES = [
  // North America
  { value: 'America/New_York', label: 'Eastern Time (ET) - New York', region: 'North America' },
  { value: 'America/Chicago', label: 'Central Time (CT) - Chicago', region: 'North America' },
  { value: 'America/Denver', label: 'Mountain Time (MT) - Denver', region: 'North America' },
  { value: 'America/Phoenix', label: 'Mountain Standard Time (MST) - Arizona', region: 'North America' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT) - Los Angeles', region: 'North America' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT) - Anchorage', region: 'North America' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST) - Honolulu', region: 'North America' },
  { value: 'America/Toronto', label: 'Eastern Time - Toronto', region: 'North America' },
  { value: 'America/Vancouver', label: 'Pacific Time - Vancouver', region: 'North America' },
  { value: 'America/Mexico_City', label: 'Central Time - Mexico City', region: 'North America' },

  // Europe
  { value: 'Europe/London', label: 'Greenwich Mean Time (GMT) - London', region: 'Europe' },
  { value: 'Europe/Paris', label: 'Central European Time (CET) - Paris', region: 'Europe' },
  { value: 'Europe/Berlin', label: 'Central European Time (CET) - Berlin', region: 'Europe' },
  { value: 'Europe/Rome', label: 'Central European Time (CET) - Rome', region: 'Europe' },
  { value: 'Europe/Madrid', label: 'Central European Time (CET) - Madrid', region: 'Europe' },
  { value: 'Europe/Amsterdam', label: 'Central European Time (CET) - Amsterdam', region: 'Europe' },
  { value: 'Europe/Stockholm', label: 'Central European Time (CET) - Stockholm', region: 'Europe' },
  { value: 'Europe/Moscow', label: 'Moscow Standard Time (MSK) - Moscow', region: 'Europe' },
  { value: 'Europe/Athens', label: 'Eastern European Time (EET) - Athens', region: 'Europe' },
  { value: 'Europe/Zurich', label: 'Central European Time (CET) - Zurich', region: 'Europe' },

  // Asia
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST) - Tokyo', region: 'Asia' },
  { value: 'Asia/Shanghai', label: 'China Standard Time (CST) - Shanghai', region: 'Asia' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong Time (HKT) - Hong Kong', region: 'Asia' },
  { value: 'Asia/Singapore', label: 'Singapore Standard Time (SGT) - Singapore', region: 'Asia' },
  { value: 'Asia/Seoul', label: 'Korea Standard Time (KST) - Seoul', region: 'Asia' },
  { value: 'Asia/Mumbai', label: 'India Standard Time (IST) - Mumbai', region: 'Asia' },
  { value: 'Asia/Dubai', label: 'Gulf Standard Time (GST) - Dubai', region: 'Asia' },
  { value: 'Asia/Bangkok', label: 'Indochina Time (ICT) - Bangkok', region: 'Asia' },
  { value: 'Asia/Manila', label: 'Philippine Standard Time (PST) - Manila', region: 'Asia' },
  { value: 'Asia/Jakarta', label: 'Western Indonesian Time (WIB) - Jakarta', region: 'Asia' },

  // Australia & Oceania
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (AET) - Sydney', region: 'Australia' },
  { value: 'Australia/Melbourne', label: 'Australian Eastern Time (AET) - Melbourne', region: 'Australia' },
  { value: 'Australia/Perth', label: 'Australian Western Time (AWT) - Perth', region: 'Australia' },
  { value: 'Australia/Adelaide', label: 'Australian Central Time (ACT) - Adelaide', region: 'Australia' },
  { value: 'Pacific/Auckland', label: 'New Zealand Standard Time (NZST) - Auckland', region: 'Oceania' },
  { value: 'Pacific/Fiji', label: 'Fiji Time (FJT) - Suva', region: 'Oceania' },

  // South America
  { value: 'America/Sao_Paulo', label: 'Brasília Time (BRT) - São Paulo', region: 'South America' },
  { value: 'America/Argentina/Buenos_Aires', label: 'Argentina Time (ART) - Buenos Aires', region: 'South America' },
  { value: 'America/Santiago', label: 'Chile Standard Time (CLT) - Santiago', region: 'South America' },
  { value: 'America/Lima', label: 'Peru Time (PET) - Lima', region: 'South America' },
  { value: 'America/Bogota', label: 'Colombia Time (COT) - Bogotá', region: 'South America' },
  { value: 'America/Caracas', label: 'Venezuela Time (VET) - Caracas', region: 'South America' },

  // Africa
  { value: 'Africa/Cairo', label: 'Eastern European Time (EET) - Cairo', region: 'Africa' },
  { value: 'Africa/Lagos', label: 'West Africa Time (WAT) - Lagos', region: 'Africa' },
  { value: 'Africa/Johannesburg', label: 'South Africa Standard Time (SAST) - Johannesburg', region: 'Africa' },
  { value: 'Africa/Nairobi', label: 'East Africa Time (EAT) - Nairobi', region: 'Africa' },
  { value: 'Africa/Casablanca', label: 'Western European Time (WET) - Casablanca', region: 'Africa' },
  { value: 'Africa/Addis_Ababa', label: 'East Africa Time (EAT) - Addis Ababa', region: 'Africa' }
];

export const downloadCSV = (data: any[], filename: string = 'updated-data.csv') => {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header] || '';
        // Escape commas and quotes in CSV values
        return typeof value === 'string' && (value.includes(',') || value.includes('"'))
          ? `"${value.replace(/"/g, '""')}"`
          : value;
      }).join(',')
    )
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};