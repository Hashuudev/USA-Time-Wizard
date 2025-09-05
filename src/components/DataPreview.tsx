import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface DataPreviewProps {
  data: any[];
  headers: string[];
  timezoneColumn?: string;
}

export const DataPreview = ({ data, headers, timezoneColumn }: DataPreviewProps) => {
  if (data.length === 0) {
    return null;
  }

  const displayHeaders = timezoneColumn 
    ? [...headers, timezoneColumn]
    : headers;

  const previewData = data.slice(0, 10);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Data Preview</h3>
          <p className="text-sm text-muted-foreground">
            Showing {previewData.length} of {data.length} rows
          </p>
        </div>
        <Badge variant="secondary" className="text-sm">
          {displayHeaders.length} columns
        </Badge>
      </div>

      <ScrollArea className="w-full whitespace-nowrap rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {displayHeaders.map((header, index) => (
                <TableHead 
                  key={index} 
                  className={`min-w-[120px] ${header === timezoneColumn ? 'bg-primary/5 font-semibold' : ''}`}
                >
                  {header}
                  {header === timezoneColumn && (
                    <Badge variant="outline" className="ml-2 text-xs">
                      NEW
                    </Badge>
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {previewData.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {displayHeaders.map((header, colIndex) => (
                  <TableCell 
                    key={colIndex}
                    className={`${header === timezoneColumn ? 'bg-primary/5 font-medium' : ''}`}
                  >
                    {header === timezoneColumn ? row[header] || '-' : row[header] || ''}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollArea>
    </Card>
  );
};