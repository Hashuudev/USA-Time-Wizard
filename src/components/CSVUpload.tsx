import { useState, useCallback } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

interface CSVUploadProps {
  onFileUpload: (data: any[], headers: string[]) => void;
}

export const CSVUpload = ({ onFileUpload }: CSVUploadProps) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const processFile = useCallback((file: File) => {
    setIsProcessing(true);
    setUploadedFile(file);

    const fileExtension = file.name.split('.').pop()?.toLowerCase();

    if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      // Handle Excel files
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          
          console.log('Excel parsing - Raw data length:', jsonData.length);
          console.log('Excel parsing - First few rows:', jsonData.slice(0, 3));
          
          if (jsonData.length > 0) {
            const headers = jsonData[0] as string[];
            const dataRows = jsonData.slice(1);
            
            // Filter out completely empty rows
            const rows = dataRows
              .filter(row => row && (row as any[]).some(cell => cell !== null && cell !== undefined && cell !== ''))
              .map(row => {
                const obj: any = {};
                headers.forEach((header, index) => {
                  obj[header] = (row as any[])[index] || '';
                });
                return obj;
              });
            
            console.log('Excel parsing - Headers:', headers);
            console.log('Excel parsing - Processed rows:', rows.length);
            
            onFileUpload(rows, headers);
          }
          setIsProcessing(false);
        } catch (error) {
          console.error('Error parsing Excel file:', error);
          setIsProcessing(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      // Handle CSV files
      Papa.parse(file, {
        header: true,
        complete: (results) => {
          const headers = results.meta.fields || [];
          const data = results.data;
          onFileUpload(data, headers);
          setIsProcessing(false);
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          setIsProcessing(false);
        }
      });
    }
  }, [onFileUpload]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const supportedFile = files.find(file => 
      file.type === 'text/csv' || 
      file.name.endsWith('.csv') || 
      file.name.endsWith('.xlsx') || 
      file.name.endsWith('.xls') ||
      file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.type === 'application/vnd.ms-excel'
    );
    
    if (supportedFile) {
      processFile(supportedFile);
    }
  }, [processFile]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const removeFile = useCallback(() => {
    setUploadedFile(null);
    onFileUpload([], []);
  }, [onFileUpload]);

  return (
    <Card className="p-8">
      {!uploadedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`
            border-2 border-dashed rounded-lg p-12 text-center transition-all duration-200
            ${isDragOver 
              ? 'border-primary bg-upload-bg' 
              : 'border-upload-border bg-upload-bg/50'
            }
            hover:border-primary hover:bg-upload-bg cursor-pointer
          `}
        >
          <div className="flex flex-col items-center space-y-4">
            <div className="p-4 rounded-full bg-primary/10">
              <Upload className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Upload CSV or Excel File
              </h3>
              <p className="text-muted-foreground mb-4">
                Drag and drop your CSV or Excel file here, or click to browse
              </p>
              <Button variant="outline" asChild>
                <label htmlFor="file-upload" className="cursor-pointer">
                  Choose File
                </label>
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
        </div>
      ) : (
        <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
          <div className="flex items-center space-x-3">
            <FileText className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium text-foreground">{uploadedFile.name}</p>
              <p className="text-sm text-muted-foreground">
                {(uploadedFile.size / 1024).toFixed(1)} KB
                {isProcessing && ' • Processing...'}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={removeFile}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
    </Card>
  );
};