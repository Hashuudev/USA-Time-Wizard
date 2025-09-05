import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { MapPin, Settings, Download, Phone, Globe, CheckCircle, AlertTriangle } from 'lucide-react';
import { detectPhoneColumns, processDataWithTimezones } from '@/lib/phoneParser';

interface TimezoneMapperProps {
  data: any[];
  headers: string[];
  onTimezoneMapping: (mappedData: any[], columnName: string) => void;
  onDownload: () => void;
}

export const TimezoneMapper = ({ data, headers, onTimezoneMapping, onDownload }: TimezoneMapperProps) => {
  const [selectedPhoneColumn, setSelectedPhoneColumn] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [processingResults, setProcessingResults] = useState<{
    total: number;
    successful: number;
    confidence: { high: number; medium: number; low: number; none: number };
  } | null>(null);

  useEffect(() => {
    if (data.length > 0 && headers.length > 0) {
      const phoneColumns = detectPhoneColumns(headers, data);
      setDetectedColumns(phoneColumns);
      
      // Auto-select first detected phone column
      if (phoneColumns.length > 0 && !selectedPhoneColumn) {
        setSelectedPhoneColumn(phoneColumns[0]);
      }
    }
  }, [data, headers, selectedPhoneColumn]);

  const handleAutoProcess = () => {
    if (!selectedPhoneColumn || data.length === 0) return;

    setIsProcessing(true);
    
    // Process data with automatic timezone detection
    const processedData = processDataWithTimezones(data, selectedPhoneColumn);
    
    // Calculate results
    const results = {
      total: processedData.length,
      successful: processedData.filter(row => row.timezone && row.timezone !== 'Unknown').length,
      confidence: {
        high: processedData.filter(row => row.timezone_confidence === 'high').length,
        medium: processedData.filter(row => row.timezone_confidence === 'medium').length,
        low: processedData.filter(row => row.timezone_confidence === 'low').length,
        none: processedData.filter(row => row.timezone_confidence === 'none').length
      }
    };

    setProcessingResults(results);
    onTimezoneMapping(processedData, 'timezone');
    setIsProcessing(false);
  };

  if (data.length === 0) {
    return null;
  }

  const successRate = processingResults 
    ? Math.round((processingResults.successful / processingResults.total) * 100)
    : 0;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Globe className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Automatic Timezone Detection</h3>
        </div>
        <Badge variant="outline" className="text-sm">
          AI-Powered Phone Analysis
        </Badge>
      </div>

      <div className="space-y-6">
        {/* Phone Column Detection */}
        <div>
          <label className="text-sm font-medium text-foreground mb-2 block">
            Select Phone Number Column
          </label>
          <Select value={selectedPhoneColumn} onValueChange={setSelectedPhoneColumn}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose a phone column..." />
            </SelectTrigger>
            <SelectContent>
              {detectedColumns.map(column => (
                <SelectItem key={column} value={column}>
                  <div className="flex items-center space-x-2">
                    <Phone className="h-4 w-4 text-primary" />
                    <span>{column}</span>
                    <Badge variant="secondary" className="text-xs">
                      Auto-detected
                    </Badge>
                  </div>
                </SelectItem>
              ))}
              {headers
                .filter(h => !detectedColumns.includes(h))
                .map(column => (
                  <SelectItem key={column} value={column}>
                    {column}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {detectedColumns.length === 0 && (
            <p className="text-sm text-muted-foreground mt-2">
              No phone columns automatically detected. Please select manually.
            </p>
          )}
        </div>

        {/* Processing Status */}
        {processingResults && (
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-foreground">Processing Results</h4>
              <Badge variant={successRate >= 80 ? "default" : successRate >= 50 ? "secondary" : "destructive"}>
                {successRate}% Success Rate
              </Badge>
            </div>
            
            <Progress value={successRate} className="mb-4" />
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-success" />
                <div>
                  <p className="font-medium">{processingResults.confidence.high}</p>
                  <p className="text-muted-foreground">High Confidence</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-primary" />
                <div>
                  <p className="font-medium">{processingResults.confidence.medium}</p>
                  <p className="text-muted-foreground">Medium Confidence</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4 text-accent" />
                <div>
                  <p className="font-medium">{processingResults.confidence.low}</p>
                  <p className="text-muted-foreground">Low Confidence</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4 text-destructive" />
                <div>
                  <p className="font-medium">{processingResults.confidence.none}</p>
                  <p className="text-muted-foreground">No Timezone</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Feature Highlights */}
        <div className="bg-gradient-subtle rounded-lg p-4">
          <h4 className="text-sm font-medium text-foreground mb-3">Automatic Detection Features</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div className="flex items-center space-x-2">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">500+ Area Codes</span>
            </div>
            <div className="flex items-center space-x-2">
              <Globe className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">200+ Countries</span>
            </div>
            <div className="flex items-center space-x-2">
              <Phone className="h-4 w-4 text-primary" />
              <span className="text-muted-foreground">Smart Phone Parsing</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            {selectedPhoneColumn ? `Using column: ${selectedPhoneColumn}` : 'Select a phone column to continue'}
          </div>
          <div className="flex space-x-3">
            <Button
              onClick={handleAutoProcess}
              disabled={!selectedPhoneColumn || isProcessing}
              className="flex items-center space-x-2"
            >
              <Settings className="h-4 w-4" />
              <span>{isProcessing ? 'Processing...' : 'Auto-Detect Timezones'}</span>
            </Button>
            {processingResults && (
              <Button
                onClick={onDownload}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <Download className="h-4 w-4" />
                <span>Download CSV</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};