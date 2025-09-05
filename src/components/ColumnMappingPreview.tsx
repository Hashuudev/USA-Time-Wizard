import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, Trash2 } from 'lucide-react';
import { ColumnMapping, STANDARD_COLUMNS } from '@/lib/csvFormatter';

interface ColumnMappingPreviewProps {
  originalHeaders: string[];
  columnMapping: ColumnMapping;
  onMappingChange: (mapping: ColumnMapping) => void;
}

const ColumnMappingPreview: React.FC<ColumnMappingPreviewProps> = ({
  originalHeaders,
  columnMapping,
  onMappingChange
}) => {
  const mappedColumns = Object.keys(columnMapping);
  const unmappedColumns = originalHeaders.filter(header => !mappedColumns.includes(header));
  const foundStandardColumns = Object.values(columnMapping).filter(col => STANDARD_COLUMNS.includes(col));
  const missingColumns = STANDARD_COLUMNS.filter(col => !foundStandardColumns.includes(col));

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <CheckCircle className="h-5 w-5 text-green-500" />
          <span>Column Detection Results</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Detected Columns */}
        <div>
          <h4 className="font-semibold text-foreground mb-3">Detected CRM Columns</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.entries(columnMapping).map(([original, standard]) => (
              <div key={original} className="flex items-center space-x-2 p-3 rounded-lg border">
                <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">
                    {original}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    → {standard}
                  </div>
                </div>
                <Badge variant="secondary" className="text-xs">
                  {standard}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Missing Columns */}
        {missingColumns.length > 0 && (
          <div>
            <h4 className="font-semibold text-foreground mb-3 flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span>Missing Columns</span>
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {missingColumns.map((column) => (
                <Badge key={column} variant="outline" className="justify-center text-amber-600 border-amber-300">
                  {column}
                </Badge>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              These columns will be added as empty fields in the formatted CSV.
            </p>
          </div>
        )}

        {/* Columns to be Deleted */}
        {unmappedColumns.length > 0 && (
          <div>
            <h4 className="font-semibold text-foreground mb-3 flex items-center space-x-2">
              <Trash2 className="h-4 w-4 text-red-500" />
              <span>Columns to be Deleted</span>
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {unmappedColumns.map((column) => (
                <Badge key={column} variant="destructive" className="justify-center">
                  {column}
                </Badge>
              ))}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              These columns don't match CRM requirements and will be removed.
            </p>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{mappedColumns.length}</div>
            <div className="text-sm text-muted-foreground">Mapped</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-amber-600">{missingColumns.length}</div>
            <div className="text-sm text-muted-foreground">Missing</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{unmappedColumns.length}</div>
            <div className="text-sm text-muted-foreground">To Delete</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ColumnMappingPreview;