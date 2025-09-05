import { useState } from 'react';
import { CSVUpload } from '@/components/CSVUpload';
import { DataPreview } from '@/components/DataPreview';
import { TimezoneMapper as TimezoneMapperComponent } from '@/components/TimezoneMapper';
import { downloadCSV } from '@/lib/worldTimezones';
import { useToast } from '@/hooks/use-toast';
import { Clock, Database, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const TimezoneMapper = () => {
  const [csvData, setCsvData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mappedData, setMappedData] = useState<any[]>([]);
  const [timezoneColumn, setTimezoneColumn] = useState<string>('');
  const { toast } = useToast();

  const handleFileUpload = (data: any[], fileHeaders: string[]) => {
    setCsvData(data);
    setHeaders(fileHeaders);
    setMappedData([]);
    setTimezoneColumn('');
    
    toast({
      title: "File uploaded successfully",
      description: `Loaded ${data.length} rows with ${fileHeaders.length} columns`,
    });
  };

  const handleTimezoneMapping = (mapped: any[], columnName: string) => {
    setMappedData(mapped);
    setTimezoneColumn(columnName);
    
    toast({
      title: "Timezone mapping applied",
      description: "Timezone column has been added to your data",
    });
  };

  const handleDownload = () => {
    if (mappedData.length === 0) return;
    
    // Filter out the extra metadata columns, keep only original columns + timezone
    const filteredData = mappedData.map(row => {
      const { timezone_confidence, country_code, area_code, ...filteredRow } = row;
      return filteredRow;
    });
    
    downloadCSV(filteredData, 'contacts-with-timezones.csv');
    
    toast({
      title: "Download started",
      description: "Your CSV file with timezone data is being downloaded",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link to="/" className="flex items-center space-x-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Tools</span>
            </Link>
          </Button>
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <Clock className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">CSV Timezone Mapper</h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Upload your CSV or Excel file and automatically detect timezones from phone numbers. 
            Supports 500+ area codes and 200+ countries with intelligent phone number parsing.
          </p>
        </div>

        {/* Upload Section */}
        <div className="max-w-4xl mx-auto space-y-8">
          <CSVUpload onFileUpload={handleFileUpload} />

          {/* Data Preview */}
          {csvData.length > 0 && (
            <DataPreview 
              data={mappedData.length > 0 ? mappedData : csvData} 
              headers={headers} 
              timezoneColumn={timezoneColumn}
            />
          )}

          {/* Timezone Mapping */}
          {csvData.length > 0 && (
            <TimezoneMapperComponent
              data={csvData}
              headers={headers}
              onTimezoneMapping={handleTimezoneMapping}
              onDownload={handleDownload}
            />
          )}

          {/* Statistics */}
          {mappedData.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <div className="flex items-center space-x-2 mb-2">
                  <Database className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold text-foreground">Total Records</h3>
                </div>
                <p className="text-2xl font-bold text-primary">{mappedData.length}</p>
              </div>
              
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <div className="flex items-center space-x-2 mb-2">
                  <Clock className="h-5 w-5 text-success" />
                  <h3 className="font-semibold text-foreground">Mapped Timezones</h3>
                </div>
                <p className="text-2xl font-bold text-success">
                  {mappedData.filter(row => row.timezone && row.timezone !== 'Unknown').length}
                </p>
              </div>
              
              <div className="bg-card rounded-lg p-6 shadow-soft">
                <div className="flex items-center space-x-2 mb-2">
                  <Database className="h-5 w-5 text-accent" />
                  <h3 className="font-semibold text-foreground">Total Columns</h3>
                </div>
                <p className="text-2xl font-bold text-accent">{headers.length + 1}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TimezoneMapper;
