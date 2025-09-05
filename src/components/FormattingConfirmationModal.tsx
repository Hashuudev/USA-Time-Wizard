import React from 'react';
import { AlertTriangle, FileText, Trash2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ColumnMapping, STANDARD_COLUMNS } from '@/lib/csvFormatter';

interface FormattingConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  columnMapping: ColumnMapping;
  originalHeaders: string[];
  totalRows: number;
}

const FormattingConfirmationModal: React.FC<FormattingConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  columnMapping,
  originalHeaders,
  totalRows
}) => {
  const mappedColumns = Object.keys(columnMapping);
  const columnsToDelete = originalHeaders.filter(header => !mappedColumns.includes(header));
  const foundStandardColumns = Object.values(columnMapping).filter(col => STANDARD_COLUMNS.includes(col));
  const missingColumns = STANDARD_COLUMNS.filter(col => !foundStandardColumns.includes(col));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <span>Confirm CSV Formatting</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              This action will permanently format your CSV file. Please review the changes below before proceeding.
            </AlertDescription>
          </Alert>

          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-4 p-4 rounded-lg bg-muted/30">
            <div className="text-center">
              <div className="text-xl font-bold text-foreground">{totalRows}</div>
              <div className="text-sm text-muted-foreground">Total Rows</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-green-600">{mappedColumns.length}</div>
              <div className="text-sm text-muted-foreground">Columns Kept</div>
            </div>
            <div className="text-center">
              <div className="text-xl font-bold text-red-600">{columnsToDelete.length}</div>
              <div className="text-sm text-muted-foreground">Columns Deleted</div>
            </div>
          </div>

          {/* What will happen */}
          <div className="space-y-3">
            <h4 className="font-semibold text-foreground">What will happen:</h4>
            
            <div className="space-y-2">
              <div className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <span className="font-medium">Data will be cleaned and standardized</span>
                  <div className="text-muted-foreground">Phone numbers, emails, names, and addresses will be formatted</div>
                </div>
              </div>

              <div className="flex items-start space-x-2">
                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <span className="font-medium">Columns will be renamed to CRM standards</span>
                  <div className="text-muted-foreground">First Name, Last Name, Email, Phone, Address, City, ZIP</div>
                </div>
              </div>

              {missingColumns.length > 0 && (
                <div className="flex items-start space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <div className="text-sm">
                    <span className="font-medium">Missing columns will be added as empty fields</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {missingColumns.map(col => (
                        <Badge key={col} variant="outline" className="text-xs">
                          {col}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {columnsToDelete.length > 0 && (
                <div className="flex items-start space-x-2">
                  <Trash2 className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <div className="text-sm">
                    <span className="font-medium text-red-600">These columns will be permanently deleted</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {columnsToDelete.map(col => (
                        <Badge key={col} variant="destructive" className="text-xs">
                          {col}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Final output structure */}
          <div>
            <h4 className="font-semibold text-foreground mb-2">Final CSV Structure:</h4>
            <div className="p-3 rounded-lg border bg-muted/30">
              <div className="flex items-center space-x-2 mb-2">
                <FileText className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">CRM-Ready CSV</span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs">
                {STANDARD_COLUMNS.map(col => (
                  <div key={col} className="flex items-center space-x-1">
                    <CheckCircle className="h-3 w-3 text-green-500" />
                    <span>{col}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onConfirm} className="bg-primary hover:bg-primary/90">
            Format CSV
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default FormattingConfirmationModal;