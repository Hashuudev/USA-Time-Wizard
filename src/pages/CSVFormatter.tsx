import React, { useState } from 'react';
import { ArrowLeft, FileText, Download, CheckCircle, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import CSVFormatterUpload from '@/components/CSVFormatterUpload';
import ColumnMappingPreview from '@/components/ColumnMappingPreview';
import FormattingConfirmationModal from '@/components/FormattingConfirmationModal';
import { 
  detectColumnMapping, 
  formatCSVData, 
  ColumnMapping, 
  ValidationIssue,
  STANDARD_COLUMNS 
} from '@/lib/csvFormatter';
import Papa from 'papaparse';

const CSVFormatter = () => {
  const [data, setData] = useState<any[]>([]);
  const [originalHeaders, setOriginalHeaders] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  const [validationIssues, setValidationIssues] = useState<ValidationIssue[]>([]);
  const [formattedData, setFormattedData] = useState<any[]>([]);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [currentStep, setCurrentStep] = useState<'upload' | 'mapping' | 'validation' | 'complete'>('upload');
  const { toast } = useToast();

  const handleDataLoaded = (loadedData: any[], headers: string[]) => {
    setData(loadedData);
    setOriginalHeaders(headers);
    
    // Auto-detect column mapping
    const mapping = detectColumnMapping(headers, loadedData.slice(0, 10));
    setColumnMapping(mapping);
    setCurrentStep('mapping');
  };

  const handleStartFormatting = () => {
    // Format the data and check for validation issues
    const result = formatCSVData(data, columnMapping);
    
    if (result.issues.length > 0) {
      setValidationIssues(result.issues);
      setShowValidationModal(true);
    } else {
      setShowConfirmationModal(true);
    }
  };

  const handleValidationResolved = (resolutions: { [key: string]: string }) => {
    // Apply user resolutions to the data
    const updatedData = [...data];
    
    validationIssues.forEach(issue => {
      const issueKey = `${issue.row}-${issue.column}`;
      const resolution = resolutions[issueKey];
      if (resolution !== undefined) {
        updatedData[issue.row][issue.column] = resolution;
      }
    });
    
    setData(updatedData);
    setValidationIssues([]);
    setShowValidationModal(false);
    setShowConfirmationModal(true);
  };

  const handleConfirmFormatting = () => {
    // Final formatting with resolved data
    const result = formatCSVData(data, columnMapping);
    
    // Use only the columns that exist in the formatted data (don't add missing ones)
    const finalData = result.data;
    
    setFormattedData(finalData);
    setShowConfirmationModal(false);
    setCurrentStep('complete');
    
    const actualColumns = Object.keys(finalData[0] || {});
    toast({
      title: "CSV Formatted Successfully",
      description: `Processed ${finalData.length} rows with ${actualColumns.length} columns.`,
    });
  };

  const handleDownload = () => {
    if (formattedData.length === 0) return;
    
    // Use only the columns that actually exist in the formatted data
    const actualColumns = Object.keys(formattedData[0] || {});
    const csv = Papa.unparse(formattedData, {
      header: true,
      columns: actualColumns
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'formatted_data.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "Download Started",
      description: "Your formatted CSV file is being downloaded.",
    });
  };

  const handleStartOver = () => {
    setData([]);
    setOriginalHeaders([]);
    setColumnMapping({});
    setValidationIssues([]);
    setFormattedData([]);
    setCurrentStep('upload');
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
              <FileText className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">CSV Formatter</h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Format and clean your CSV files with advanced parsing and validation options.
          </p>
        </div>

        {/* Progress Steps */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="flex items-center justify-between">
            {[
              { key: 'upload', label: 'Upload' },
              { key: 'mapping', label: 'Column Detection' },
              { key: 'validation', label: 'Data Validation' },
              { key: 'complete', label: 'Complete' }
            ].map((step, index) => (
              <div key={step.key} className="flex items-center">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                  currentStep === step.key 
                    ? 'bg-primary text-primary-foreground' 
                    : index < ['upload', 'mapping', 'validation', 'complete'].indexOf(currentStep)
                      ? 'bg-green-500 text-white'
                      : 'bg-muted text-muted-foreground'
                }`}>
                  {index < ['upload', 'mapping', 'validation', 'complete'].indexOf(currentStep) ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    index + 1
                  )}
                </div>
                <span className={`ml-2 text-sm ${
                  currentStep === step.key ? 'text-foreground font-medium' : 'text-muted-foreground'
                }`}>
                  {step.label}
                </span>
                {index < 3 && <div className="flex-1 h-px bg-muted mx-4" />}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto space-y-6">
          {currentStep === 'upload' && (
            <CSVFormatterUpload onDataLoaded={handleDataLoaded} />
          )}

          {currentStep === 'mapping' && (
            <>
              <ColumnMappingPreview
                originalHeaders={originalHeaders}
                columnMapping={columnMapping}
                onMappingChange={setColumnMapping}
              />
              
              <div className="flex justify-center space-x-4">
                <Button variant="outline" onClick={handleStartOver}>
                  Upload Different File
                </Button>
                <Button onClick={handleStartFormatting} className="bg-primary hover:bg-primary/90">
                  Start Formatting
                </Button>
              </div>
            </>
          )}

          {currentStep === 'complete' && (
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <span>Formatting Complete</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Your CSV has been successfully formatted for CRM import. 
                    {formattedData.length} rows processed with standardized columns.
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-muted/30">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{formattedData.length}</div>
                    <div className="text-sm text-muted-foreground">Formatted Rows</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{Object.keys(formattedData[0] || {}).length}</div>
                    <div className="text-sm text-muted-foreground">Actual Columns</div>
                  </div>
                </div>

                <div className="flex justify-center space-x-4">
                  <Button variant="outline" onClick={handleStartOver}>
                    Format Another File
                  </Button>
                  <Button onClick={handleDownload} className="bg-primary hover:bg-primary/90">
                    <Download className="mr-2 h-4 w-4" />
                    Download Formatted CSV
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Modals */}

        <FormattingConfirmationModal
          isOpen={showConfirmationModal}
          onClose={() => setShowConfirmationModal(false)}
          onConfirm={handleConfirmFormatting}
          columnMapping={columnMapping}
          originalHeaders={originalHeaders}
          totalRows={data.length}
        />
      </div>
    </div>
  );
};

export default CSVFormatter;