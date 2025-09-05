import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Phone, Trash2, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { CSVUpload } from '@/components/CSVUpload';
import { DataPreview } from '@/components/DataPreview';
import Papa from 'papaparse';
import { useToast } from '@/hooks/use-toast';

const TEXAS_AREA_CODES = new Set([
  '210', '214', '254', '281', '325', '346', '361', '409', '430', '432', '469', '512',
  '621', '682', '713', '726', '737', '806', '817', '830', '832', '903', '915', '936',
  '940', '945', '956', '972', '979'
]);

const TexasNumberRemover = () => {
  const { toast } = useToast();
  const [data, setData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    // SEO: title and meta description
    document.title = 'Texas Number Remover | Detect & Remove Texas Area Codes';
    const desc = 'Upload a CSV/XLSX and remove rows containing Texas area code phone numbers.';
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', desc);
  }, []);

  const handleFileUpload = (rows: any[], cols: string[]) => {
    setData(rows || []);
    setHeaders(cols || []);
  };

  const detection = useMemo(() => {
    if (!data.length || !headers.length) return { rowIndices: [] as number[], matchCount: 0 };

    const rowSet = new Set<number>();
    let matchCount = 0;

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
          matchCount += 1;
          rowHasMatch = true;
        }
      }
      if (rowHasMatch) rowSet.add(rowIndex);
    });

    return { rowIndices: Array.from(rowSet.values()), matchCount };
  }, [data, headers]);

  const removeRows = () => {
    const toRemove = new Set(detection.rowIndices);
    const cleaned = data.filter((_, idx) => !toRemove.has(idx));
    setData(cleaned);
    setConfirmOpen(false);
    toast({ title: 'Rows removed', description: `${toRemove.size} row(s) containing Texas numbers were removed.` });
  };

  const downloadCSV = () => {
    if (!data.length) return;
    const csv = Papa.unparse({
      fields: headers,
      data: data.map(row => headers.map(h => row?.[h] ?? '')),
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'cleaned.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
        <header className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <Phone className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl font-bold text-foreground">Texas Number Remover</h1>
          </div>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Upload a file to detect rows with Texas phone area codes and remove them in one click.
          </p>
        </header>

        <main className="max-w-5xl mx-auto space-y-6">
          {/* Uploader */}
          <CSVUpload onFileUpload={handleFileUpload} />

          {/* Detection summary and actions */}
          {headers.length > 0 && (
            <Card className="shadow-soft">
              <CardHeader>
                <CardTitle className="text-foreground">Texas Number Detection</CardTitle>
                <CardDescription>
                  Scans all columns for phone numbers starting with Texas area codes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap items-center gap-4">
                  <Badge variant="secondary">
                    {detection.rowIndices.length} row(s) flagged
                  </Badge>
                  <Badge variant="outline">
                    {detection.matchCount} match(es) found across all cells
                  </Badge>

                  <div className="ml-auto flex gap-3">
                    <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="destructive"
                          disabled={detection.rowIndices.length === 0}
                        >
                          <Trash2 className="h-4 w-4 mr-2" /> Remove {detection.rowIndices.length} row(s)
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove rows containing Texas numbers?</AlertDialogTitle>
                          <AlertDialogDescription>
                            We found {detection.matchCount} occurrence(s) across {detection.rowIndices.length} row(s).
                            This action will permanently remove those rows from the current dataset.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={removeRows}>Remove</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <Button variant="outline" onClick={downloadCSV} disabled={!data.length}>
                      <Download className="h-4 w-4 mr-2" /> Download Cleaned CSV
                    </Button>
                  </div>
                </div>

                {/* Preview */}
                <div className="mt-6">
                  <DataPreview data={data} headers={headers} />
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
};

export default TexasNumberRemover;