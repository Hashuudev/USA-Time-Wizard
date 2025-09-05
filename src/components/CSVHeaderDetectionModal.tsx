import React, { useState } from 'react';
import { AlertTriangle, Check, X, Edit3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface CSVHeaderDetectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (hasHeaders: boolean, columnNames: string[], columnsToKeep: boolean[]) => void;
  sampleData: any[][];
  detectedHeaders: string[];
}

const COLUMN_TYPES = [
  'First Name',
  'Last Name', 
  'Email',
  'Phone',
  'Business Name',
  'Zip Code',
  'City',
  'State',
  'Custom'
];

const CSVHeaderDetectionModal: React.FC<CSVHeaderDetectionModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  sampleData,
  detectedHeaders
}) => {
  const [hasHeaders, setHasHeaders] = useState(true);
  const [columnNames, setColumnNames] = useState<string[]>([]);
  const [columnTypes, setColumnTypes] = useState<string[]>([]);
  const [columnsToKeep, setColumnsToKeep] = useState<boolean[]>([]);

  // Initialize state when detectedHeaders changes
  React.useEffect(() => {
    if (detectedHeaders.length > 0) {
      setColumnNames(detectedHeaders);
      setColumnTypes(new Array(detectedHeaders.length).fill('Custom'));
      setColumnsToKeep(new Array(detectedHeaders.length).fill(true));
    }
  }, [detectedHeaders]);

  const updateColumnName = (index: number, name: string) => {
    const newNames = [...columnNames];
    newNames[index] = name;
    setColumnNames(newNames);
  };

  const updateColumnType = (index: number, type: string) => {
    const newTypes = [...columnTypes];
    newTypes[index] = type;
    setColumnTypes(newTypes);
    
    // Auto-update column name based on type selection
    if (type !== 'Custom') {
      updateColumnName(index, type);
    }
  };

  const toggleColumn = (index: number) => {
    const newKeep = [...columnsToKeep];
    newKeep[index] = !newKeep[index];
    setColumnsToKeep(newKeep);
  };

  const handleConfirm = () => {
    onConfirm(hasHeaders, columnNames, columnsToKeep);
  };

  const getPreviewValue = (columnIndex: number) => {
    const rowIndex = hasHeaders ? 1 : 0;
    return sampleData[rowIndex]?.[columnIndex] || '';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh]" aria-describedby="dialog-description">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Edit3 className="h-5 w-5 text-primary" />
            <span>Configure CSV Columns</span>
          </DialogTitle>
        </DialogHeader>

        <div id="dialog-description" className="space-y-6">
          {/* Header Detection */}
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Does your CSV file have column headers in the first row?
            </AlertDescription>
          </Alert>

          <div className="flex items-center space-x-3">
            <Switch
              checked={hasHeaders}
              onCheckedChange={setHasHeaders}
              id="has-headers"
            />
            <Label htmlFor="has-headers" className="text-sm font-medium">
              First row contains column headers
            </Label>
          </div>

          {/* Column Configuration */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Column Configuration</h3>
            <p className="text-sm text-muted-foreground">
              Configure column names and choose which columns to keep. Uncheck columns you want to remove completely.
            </p>

            <div className="grid gap-4 max-h-[40vh] overflow-y-auto pr-2">
              {columnNames.map((name, index) => (
                <Card key={index} className={`${!columnsToKeep[index] ? 'opacity-50' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-4">
                      {/* Keep/Remove Toggle */}
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={columnsToKeep[index]}
                          onCheckedChange={() => toggleColumn(index)}
                          id={`keep-${index}`}
                        />
                        <Label htmlFor={`keep-${index}`} className="sr-only">
                          Keep column {index + 1}
                        </Label>
                      </div>

                      <div className="flex-1 space-y-2">
                        {/* Column Type Selection */}
                        <div>
                          <Label className="text-xs text-muted-foreground">
                            Column Type
                          </Label>
                          <Select
                            value={columnTypes[index]}
                            onValueChange={(value) => updateColumnType(index, value)}
                            disabled={!columnsToKeep[index]}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-background border z-50">
                              {COLUMN_TYPES.map((type) => (
                                <SelectItem key={type} value={type}>
                                  {type}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Column Name Input */}
                        <div>
                          <Label className="text-xs text-muted-foreground">
                            Column {index + 1} Name
                          </Label>
                          <Input
                            value={name}
                            onChange={(e) => updateColumnName(index, e.target.value)}
                            placeholder={`Column ${index + 1}`}
                            disabled={!columnsToKeep[index] || columnTypes[index] !== 'Custom'}
                            className="h-8"
                          />
                        </div>

                        {/* Sample Data Preview */}
                        <div>
                          <Label className="text-xs text-muted-foreground">
                            Sample Data
                          </Label>
                          <div className="p-2 bg-muted rounded text-sm font-mono text-muted-foreground">
                            {getPreviewValue(index) || 'No data'}
                          </div>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div>
                        {columnsToKeep[index] ? (
                          <Badge variant="default" className="bg-green-100 text-green-800">
                            <Check className="h-3 w-3 mr-1" />
                            Keep
                          </Badge>
                        ) : (
                          <Badge variant="destructive">
                            <X className="h-3 w-3 mr-1" />
                            Remove
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Summary */}
          <Alert>
            <AlertDescription>
              <strong>Summary:</strong> {columnsToKeep.filter(Boolean).length} of {columnNames.length} columns will be kept.
              Special characters will be automatically removed (except $ and /).
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} className="bg-primary hover:bg-primary/90">
            Continue with Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CSVHeaderDetectionModal;
