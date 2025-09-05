import React, { useState } from 'react';
import { Upload, FileText, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import CSVHeaderDetectionModal from '@/components/CSVHeaderDetectionModal';
import { processCSVData, cleanDataset } from '@/lib/csvCleaner';

interface CSVFormatterUploadProps {
  onDataLoaded: (data: any[], headers: string[]) => void;
}

const CSVFormatterUpload: React.FC<CSVFormatterUploadProps> = ({ onDataLoaded }) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showHeaderModal, setShowHeaderModal] = useState(false);
  const [rawCSVData, setRawCSVData] = useState<any[][]>([]);
  const [processedData, setProcessedData] = useState<{
    hasHeaders: boolean;
    suggestedHeaders: string[];
    cleanedData: string[][];
    sampleData: string[][];
  } | null>(null);
  const { toast } = useToast();

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    if (!['csv', 'xlsx', 'xls'].includes(fileExtension || '')) {
      toast({
        title: "Invalid file type",
        description: "Please upload a CSV or Excel file.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      if (fileExtension === 'csv') {
        Papa.parse(file, {
          header: false, // Parse as raw arrays
          complete: (results) => {
            console.log('CSV parsed:', results);
            if (results.data && results.data.length > 0) {
              const rawData = results.data as any[][];
              
              // Filter out empty rows
              const filteredData = rawData.filter(row => 
                row && row.some(cell => cell !== null && cell !== undefined && String(cell).trim() !== '')
              );
              
              if (filteredData.length === 0) {
                toast({
                  title: "No data found",
                  description: "The CSV file appears to be empty.",
                  variant: "destructive",
                });
                setIsLoading(false);
                return;
              }
              
              // Process the CSV data
              const processed = processCSVData(filteredData);
              setRawCSVData(filteredData);
              setProcessedData(processed);
              setShowHeaderModal(true);
              setIsLoading(false);
            } else {
              toast({
                title: "No data found",
                description: "The CSV file appears to be empty.",
                variant: "destructive",
              });
              setIsLoading(false);
            }
          },
          error: (error) => {
            console.error('CSV parsing error:', error);
            toast({
              title: "Error parsing CSV",
              description: error.message,
              variant: "destructive",
            });
            setIsLoading(false);
          }
        });
      } else {
        // Handle Excel files
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Get raw data as array of arrays
        const rawData = XLSX.utils.sheet_to_json(worksheet, { 
          header: 1, // Return arrays instead of objects
          defval: '',
          blankrows: false
        }) as any[][];
        
        console.log('Excel parsed:', rawData);
        
        if (rawData && rawData.length > 0) {
          // Filter out empty rows
          const filteredData = rawData.filter(row => 
            row && row.some(cell => cell !== null && cell !== undefined && String(cell).trim() !== '')
          );
          
          if (filteredData.length === 0) {
            toast({
              title: "No data found",
              description: "The Excel file appears to be empty.",
              variant: "destructive",
            });
            setIsLoading(false);
            return;
          }
          
          // Process the Excel data
          const processed = processCSVData(filteredData);
          setRawCSVData(filteredData);
          setProcessedData(processed);
          setShowHeaderModal(true);
          setIsLoading(false);
        } else {
          toast({
            title: "No data found",
            description: "The Excel file appears to be empty.",
            variant: "destructive",
          });
          setIsLoading(false);
        }
      }
    } catch (error) {
      console.error('File processing error:', error);
      toast({
        title: "Error processing file",
        description: "There was an error processing your file. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleHeaderConfiguration = (
    hasHeaders: boolean, 
    columnNames: string[], 
    columnsToKeep: boolean[]
  ) => {
    if (!processedData) return;
    
    // Clean the data
    const cleanedData = cleanDataset(rawCSVData);
    
    // Determine starting row index
    const startRowIndex = hasHeaders ? 1 : 0;
    const dataRows = cleanedData.slice(startRowIndex);
    
    // Filter columns and create final data structure
    const filteredColumnNames = columnNames.filter((_, index) => columnsToKeep[index]);
    const filteredData = dataRows.map(row => {
      const filteredRow: { [key: string]: string } = {};
      columnNames.forEach((colName, index) => {
        if (columnsToKeep[index]) {
          filteredRow[colName] = row[index] || '';
        }
      });
      return filteredRow;
    });
    
    setShowHeaderModal(false);
    onDataLoaded(filteredData, filteredColumnNames);
    
    toast({
      title: "File uploaded successfully",
      description: `Loaded ${filteredData.length} rows with ${filteredColumnNames.length} columns.`,
    });
  };

  return (
    <>
      <Card className="shadow-soft">
        <CardContent className="p-8">
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              isDragOver
                ? 'border-primary bg-primary/5'
                : 'border-muted-foreground/25 hover:border-primary/50'
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
          >
            <div className="flex flex-col items-center space-y-4">
              <div className="p-4 rounded-full bg-primary/10">
                {isLoading ? (
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                ) : (
                  <Upload className="h-8 w-8 text-primary" />
                )}
              </div>
              
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  {isLoading ? 'Processing File...' : 'Upload CSV or Excel File'}
                </h3>
                <p className="text-muted-foreground mb-4">
                  Drag and drop your file here, or click to browse
                </p>
              </div>

              <Button
                variant="outline"
                disabled={isLoading}
                onClick={() => document.getElementById('file-upload')?.click()}
              >
                <FileText className="mr-2 h-4 w-4" />
                Choose File
              </Button>

              <input
                id="file-upload"
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>
          </div>

          <Alert className="mt-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              The formatter will automatically detect headers, clean special characters (keeping $ and /), 
              and allow you to customize column names and remove unwanted columns.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Header Detection Modal */}
      {showHeaderModal && processedData && (
        <CSVHeaderDetectionModal
          isOpen={showHeaderModal}
          onClose={() => setShowHeaderModal(false)}
          onConfirm={handleHeaderConfiguration}
          sampleData={processedData.sampleData}
          detectedHeaders={processedData.suggestedHeaders}
        />
      )}
    </>
  );
};

export default CSVFormatterUpload;