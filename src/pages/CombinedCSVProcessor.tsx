import { useState, useMemo } from 'react';
import { ArrowLeft, FileText, Download, Settings, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { CSVUpload } from '@/components/CSVUpload';
import { DataPreview } from '@/components/DataPreview';
import { detectPhoneColumns, processDataWithTimezones } from '@/lib/phoneParser';
import { formatCSVData, detectColumnMapping } from '@/lib/csvFormatter';
import CSVHeaderDetectionModal from '@/components/CSVHeaderDetectionModal';
import Papa from 'papaparse';
import { useToast } from '@/hooks/use-toast';

const TEXAS_AREA_CODES = new Set([
  '210', '214', '254', '281', '325', '346', '361', '409', '430', '432', '469', '512',
  '621', '682', '713', '726', '737', '806', '817', '830', '832', '903', '915', '936',
  '940', '945', '956', '972', '979'
]);

const CombinedCSVProcessor = () => {
  const { toast } = useToast();
  const [rawData, setRawData] = useState<any[]>([]);
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [data, setData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [processedData, setProcessedData] = useState<any[]>([]);
  const [showHeaderModal, setShowHeaderModal] = useState(false);
  
  // Operation selections
  const [enableTimezoneMapping, setEnableTimezoneMapping] = useState(false);
  const [enableCSVFormatting, setEnableCSVFormatting] = useState(false);
  const [enableTexasRemoval, setEnableTexasRemoval] = useState(false);
  const [enableDuplicateRemoval, setEnableDuplicateRemoval] = useState(false);
  
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileUpload = (rows: any[], cols: string[]) => {
    if (rows.length === 0 && cols.length === 0) {
      // Clear all data when CSV is removed
      setRawData([]);
      setRawHeaders([]);
      setData([]);
      setHeaders([]);
      setProcessedData([]);
      setEnableTimezoneMapping(false);
      setEnableCSVFormatting(false);
      setEnableTexasRemoval(false);
      setEnableDuplicateRemoval(false);
      return;
    }
    
    setRawData(rows || []);
    setRawHeaders(cols || []);
    setShowHeaderModal(true);
    setProcessedData([]);
  };

  const handleHeaderConfiguration = (hasHeaders: boolean, columnNames: string[], columnsToKeep: boolean[]) => {
    setShowHeaderModal(false);
    
    // Filter data based on column selection
    const keptColumnIndices = columnsToKeep
      .map((keep, index) => keep ? index : -1)
      .filter(index => index !== -1);
    
    const filteredHeaders = keptColumnIndices.map(index => columnNames[index]);
    const filteredData = rawData.map(row => {
      const filteredRow: any = {};
      keptColumnIndices.forEach((originalIndex, newIndex) => {
        const originalHeader = rawHeaders[originalIndex];
        const newHeader = filteredHeaders[newIndex];
        filteredRow[newHeader] = row[originalHeader];
      });
      return filteredRow;
    });

    setHeaders(filteredHeaders);
    setData(filteredData);
    
    toast({
      title: "Column Configuration Applied",
      description: `Configured ${filteredHeaders.length} columns successfully`
    });
  };

  // Analyze data for insights
  const analysis = useMemo(() => {
    if (!data.length || !headers.length) return null;

    const phoneColumns = detectPhoneColumns(headers, data.slice(0, 10));
    
    // Count Texas numbers and collect them
    let texasRowsCount = 0;
    let texasMatchesCount = 0;
    const texasRowSet = new Set<number>();
    const texasNumbers: Array<{ number: string; rowIndex: number; column: string }> = [];
    
    data.forEach((row, rowIndex) => {
      let rowHasMatch = false;
      for (const header of headers) {
        const raw = row?.[header];
        if (raw === null || raw === undefined) continue;
        const digits = String(raw).replace(/\D/g, '');
        if (digits.length < 10) continue;
        const area = digits.length >= 11 && digits.startsWith('1')
          ? digits.slice(1, 4)
          : digits.slice(0, 3);
        if (TEXAS_AREA_CODES.has(area)) {
          texasMatchesCount += 1;
          rowHasMatch = true;
          texasNumbers.push({
            number: String(raw),
            rowIndex: rowIndex + 1, // 1-based for display
            column: header
          });
        }
      }
      if (rowHasMatch) texasRowSet.add(rowIndex);
    });
    texasRowsCount = texasRowSet.size;

    // Duplicate phone number detection
    let duplicateCount = 0;
    const duplicateNumbers: Array<{number: string, rowIndex: string, column: string, count: number}> = [];
    
    if (phoneColumns.length > 0) {
      const phoneColumn = phoneColumns[0];
      const phoneMap = new Map<string, Array<{number: string, rowIndex: number}>>();
      
      data.forEach((row, rowIndex) => {
        const phone = String(row[phoneColumn] || '').replace(/\D/g, '');
        if (phone.length >= 10) {
          const normalizedPhone = phone.length >= 11 && phone.startsWith('1') 
            ? phone.slice(1) 
            : phone.slice(-10);
          
          if (!phoneMap.has(normalizedPhone)) {
            phoneMap.set(normalizedPhone, []);
          }
          phoneMap.get(normalizedPhone)!.push({
            number: String(row[phoneColumn] || ''),
            rowIndex: rowIndex + 1
          });
        }
      });
      
      // Find duplicates
      phoneMap.forEach((occurrences, normalizedPhone) => {
        if (occurrences.length > 1) {
          duplicateCount += occurrences.length - 1; // Count additional occurrences as duplicates
          duplicateNumbers.push({
            number: occurrences[0].number,
            rowIndex: occurrences.map(o => o.rowIndex).join(', '),
            column: phoneColumn,
            count: occurrences.length
          });
        }
      });
    }

    return {
      totalRows: data.length,
      phoneColumns,
      texasRowsCount,
      texasMatchesCount,
      texasNumbers: texasNumbers.slice(0, 20), // Show first 20 for display
      duplicateCount,
      duplicateNumbers: duplicateNumbers.slice(0, 20) // Show first 20 for display
    };
  }, [data, headers]);

  const processData = async () => {
    if (!data.length) return;
    
    setIsProcessing(true);
    let result = [...data];

    try {
      // 1. CSV Formatting (just clean the data, don't remap columns since user already configured them)
      if (enableCSVFormatting) {
        // Clean the data without column remapping since user already configured column names
        result = result.map(row => {
          const cleanedRow: any = {};
          headers.forEach(header => {
            let value = String(row[header] || '').trim();
            
            // Apply basic cleaning based on column name
            if (header.toLowerCase().includes('phone')) {
              value = value.replace(/[^\d+\-\(\)\s]/g, ''); // Keep basic phone formatting
            } else if (header.toLowerCase().includes('email')) {
              value = value.trim().toLowerCase();
            } else if (header.toLowerCase().includes('name')) {
              value = value.trim().replace(/\s+/g, ' ');
            }
            
            cleanedRow[header] = value;
          });
          return cleanedRow;
        });
        
        toast({
          title: "CSV Formatting Applied",
          description: "Data has been cleaned and standardized"
        });
      }

      // 2. Timezone Mapping
      if (enableTimezoneMapping && analysis?.phoneColumns.length) {
        const phoneColumn = analysis.phoneColumns[0]; // Use first detected phone column
        result = processDataWithTimezones(result, phoneColumn);
        toast({
          title: "Timezone Mapping Applied",
          description: `Added timezone information using ${phoneColumn} column`
        });
      }

      // 3. Texas Number Removal
      if (enableTexasRemoval) {
        const texasRowSet = new Set<number>();
        
        result.forEach((row, rowIndex) => {
          let rowHasMatch = false;
          for (const header of headers) {
            const raw = row?.[header];
            if (raw === null || raw === undefined) continue;
            const digits = String(raw).replace(/\D/g, '');
            if (digits.length < 10) continue;
            const area = digits.length >= 11 && digits.startsWith('1')
              ? digits.slice(1, 4)
              : digits.slice(0, 3);
            if (TEXAS_AREA_CODES.has(area)) {
              rowHasMatch = true;
              break;
            }
          }
          if (rowHasMatch) texasRowSet.add(rowIndex);
        });

        const beforeCount = result.length;
        result = result.filter((_, idx) => !texasRowSet.has(idx));
        
        toast({
          title: "Texas Numbers Removed",
          description: `Removed ${beforeCount - result.length} rows containing Texas area codes`
        });
      }

      // 4. Duplicate Contact Removal (based on phone number)
      if (enableDuplicateRemoval && analysis?.phoneColumns.length) {
        const phoneColumn = analysis.phoneColumns[0]; // Use first detected phone column
        const seenPhones = new Set<string>();
        const beforeCount = result.length;
        
        result = result.filter(row => {
          const phone = String(row[phoneColumn] || '').replace(/\D/g, ''); // Extract digits only
          if (phone.length >= 10) {
            // Normalize phone number (remove country code if present)
            const normalizedPhone = phone.length >= 11 && phone.startsWith('1') 
              ? phone.slice(1) 
              : phone.slice(-10); // Take last 10 digits
            
            if (seenPhones.has(normalizedPhone)) {
              return false; // This is a duplicate, filter it out
            }
            seenPhones.add(normalizedPhone);
          }
          return true;
        });
        
        toast({
          title: "Duplicates Removed",
          description: `Removed ${beforeCount - result.length} duplicate contacts based on phone numbers`
        });
      }

      setProcessedData(result);
      
    } catch (error) {
      toast({
        title: "Processing Error",
        description: "An error occurred while processing your data",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadCSV = () => {
    if (!processedData.length) return;
    
    // Internal processing columns that should not be exported
    const internalColumns = ['timezone_confidence', 'country_code', 'area_code'];
    
    // Get all unique headers from processed data, excluding internal columns
    const allHeaders = new Set(headers);
    processedData.forEach(row => {
      Object.keys(row).forEach(key => {
        if (!internalColumns.includes(key)) {
          allHeaders.add(key);
        }
      });
    });
    const finalHeaders = Array.from(allHeaders);
    
    const csv = Papa.unparse({
      fields: finalHeaders,
      data: processedData.map(row => finalHeaders.map(h => row?.[h] ?? '')),
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'processed-data.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasOperations = enableTimezoneMapping || enableCSVFormatting || enableTexasRemoval || enableDuplicateRemoval;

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
        <header className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <FileText className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">Combined CSV Processor</h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Upload your CSV file and apply multiple processing operations in one go.
          </p>
        </header>

        <main className="max-w-6xl mx-auto space-y-6">
          {/* File Upload */}
          <CSVUpload onFileUpload={handleFileUpload} />

          {/* Header Configuration Modal */}
          <CSVHeaderDetectionModal
            isOpen={showHeaderModal}
            onClose={() => setShowHeaderModal(false)}
            onConfirm={handleHeaderConfiguration}
            sampleData={rawData.slice(0, 5).map(row => rawHeaders.map(header => row[header]))}
            detectedHeaders={rawHeaders}
          />

          {/* Operations Selection */}
          {headers.length > 0 && (
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Settings className="h-5 w-5" />
                  <span>Select Operations</span>
                </CardTitle>
                <CardDescription>
                  Choose which processing operations to apply to your data
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Data Analysis */}
                {analysis && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-primary">{analysis.totalRows}</p>
                      <p className="text-sm text-muted-foreground">Total Rows</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-accent">{analysis.phoneColumns.length}</p>
                      <p className="text-sm text-muted-foreground">Phone Columns</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-warning">{analysis.texasRowsCount}</p>
                      <p className="text-sm text-muted-foreground">Texas Rows</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-destructive">{analysis.texasMatchesCount}</p>
                      <p className="text-sm text-muted-foreground">Texas Numbers</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                  {/* CSV Formatting */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="csv-formatting" 
                        checked={enableCSVFormatting}
                        onCheckedChange={(checked) => setEnableCSVFormatting(!!checked)}
                      />
                      <Label htmlFor="csv-formatting" className="font-medium">CSV Formatting</Label>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Clean and standardize your data with intelligent column mapping and validation.
                    </p>
                  </div>

                  {/* Timezone Mapping */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="timezone-mapping" 
                        checked={enableTimezoneMapping}
                        onCheckedChange={(checked) => setEnableTimezoneMapping(!!checked)}
                        disabled={!analysis?.phoneColumns.length}
                      />
                      <Label htmlFor="timezone-mapping" className="font-medium">Timezone Mapping</Label>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {analysis?.phoneColumns.length 
                        ? `Add timezone information from phone numbers (${analysis.phoneColumns.length} phone column${analysis.phoneColumns.length > 1 ? 's' : ''} detected).`
                        : "No phone columns detected - upload a file with phone numbers to enable."
                      }
                    </p>
                  </div>

                  {/* Texas Number Removal */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="texas-removal" 
                        checked={enableTexasRemoval}
                        onCheckedChange={(checked) => setEnableTexasRemoval(!!checked)}
                      />
                      <Label htmlFor="texas-removal" className="font-medium">Texas Number Removal</Label>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Remove rows containing Texas area code phone numbers.
                      {analysis?.texasRowsCount ? ` Found ${analysis.texasRowsCount} row(s) to remove.` : ""}
                    </p>
                    {analysis?.texasNumbers && analysis.texasNumbers.length > 0 && (
                      <div className="mt-2 p-3 bg-muted/30 rounded-md">
                        <p className="text-xs font-medium text-muted-foreground mb-2">Texas Numbers Detected:</p>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {analysis.texasNumbers.map((item, index) => (
                            <div key={index} className="text-xs text-muted-foreground flex justify-between">
                              <span className="font-mono">{item.number}</span>
                              <span className="text-muted-foreground/70">Row {item.rowIndex}, {item.column}</span>
                            </div>
                          ))}
                          {analysis.texasMatchesCount > 20 && (
                            <p className="text-xs text-muted-foreground italic">
                              ... and {analysis.texasMatchesCount - 20} more
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Duplicate Contact Removal */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="duplicate-removal" 
                        checked={enableDuplicateRemoval}
                        onCheckedChange={(checked) => setEnableDuplicateRemoval(!!checked)}
                        disabled={!analysis?.phoneColumns.length}
                      />
                      <Label htmlFor="duplicate-removal" className="font-medium">Remove Duplicates</Label>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {analysis?.phoneColumns.length 
                        ? `Remove duplicate contacts based on phone numbers (${analysis.phoneColumns.length} phone column${analysis.phoneColumns.length > 1 ? 's' : ''} detected).`
                        : "No phone columns detected - upload a file with phone numbers to enable."
                      }
                      {analysis?.duplicateCount ? ` Found ${analysis.duplicateCount} duplicate(s) to remove.` : ""}
                    </p>
                    {analysis?.duplicateNumbers && analysis.duplicateNumbers.length > 0 && (
                      <div className="mt-2 p-3 bg-muted/30 rounded-md">
                        <p className="text-xs font-medium text-muted-foreground mb-2">Duplicate Numbers Detected:</p>
                        <div className="space-y-1 max-h-32 overflow-y-auto">
                          {analysis.duplicateNumbers.map((item, index) => (
                            <div key={index} className="text-xs text-muted-foreground flex justify-between">
                              <span className="font-mono">{item.number}</span>
                              <span className="text-muted-foreground/70">Rows {item.rowIndex} ({item.count}x)</span>
                            </div>
                          ))}
                          {analysis.duplicateCount > 20 && (
                            <p className="text-xs text-muted-foreground italic">
                              ... and {analysis.duplicateCount - 20} more duplicates
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Badge variant={hasOperations ? "default" : "secondary"}>
                      {hasOperations ? `${[enableCSVFormatting, enableTimezoneMapping, enableTexasRemoval, enableDuplicateRemoval].filter(Boolean).length} operation(s) selected` : "No operations selected"}
                    </Badge>
                  </div>
                  
                  <div className="flex space-x-3">
                    <Button 
                      onClick={processData}
                      disabled={!hasOperations || isProcessing}
                      className="flex items-center space-x-2"
                    >
                      <Check className="h-4 w-4" />
                      <span>{isProcessing ? "Processing..." : "Process Data"}</span>
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      onClick={downloadCSV} 
                      disabled={!processedData.length}
                      className="flex items-center space-x-2"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download Result</span>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Data Preview */}
          {(processedData.length > 0 || data.length > 0) && (
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle>Data Preview</CardTitle>
                <CardDescription>
                  {processedData.length > 0 
                    ? `Showing processed data (${processedData.length} rows)`
                    : `Showing original data (${data.length} rows)`
                  }
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DataPreview 
                  data={processedData.length > 0 ? processedData : data} 
                  headers={headers} 
                />
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
};

export default CombinedCSVProcessor;