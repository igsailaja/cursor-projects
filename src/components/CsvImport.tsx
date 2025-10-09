import React, { useRef, useState } from 'react';
import * as Papa from 'papaparse';
import { Box, Button, Typography } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { Transaction, BankId } from '../services/api';

export interface CsvImportProps {
  defaultBankId?: BankId;
  onImported: (transactions: Transaction[]) => void;
}

// Expected CSV columns: date, description, amount, category, accountId, bankId(optional)
// date: YYYY-MM-DD, amount: negative for debits, positive for credits

const CsvImport: React.FC<CsvImportProps> = ({ defaultBankId, onImported }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handlePick() {
    inputRef.current?.click();
  }

  function normalizeAmount(value: any): number {
    if (typeof value === 'number') return value;
    const num = parseFloat(String(value).replace(/[^0-9.-]/g, ''));
    return isNaN(num) ? 0 : num;
  }

  function parseFile(file: File) {
    setParsing(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        Papa.parse(text, {
          header: true,
          skipEmptyLines: true,
          complete: (results: Papa.ParseResult<Record<string, unknown>>) => {
            try {
              const rows = results.data as any[];
              const txs: Transaction[] = rows.map((r, idx) => ({
                id: `csv_${Date.now()}_${idx}`,
                bankId: (r.bankId as BankId) || defaultBankId || 'dcu',
                accountId: String(r.accountId || 'csv_account'),
                date: String(r.date),
                description: String(r.description || 'Imported'),
                amount: normalizeAmount(r.amount),
                category: String(r.category || 'Uncategorized'),
              }));
              onImported(txs);
            } catch (e: any) {
              setError(e?.message || 'Failed to parse CSV');
            } finally {
              setParsing(false);
            }
          },
          error: (err: Papa.ParseError | Error) => {
            const message = (err as any)?.message || 'Failed to read file';
            setError(message);
            setParsing(false);
          },
        });
      } catch (e: any) {
        setError(e?.message || 'Failed to read file');
        setParsing(false);
      }
    };
    reader.onerror = () => {
      setError('Failed to read file');
      setParsing(false);
    };
    reader.readAsText(file);
  }

  return (
    <Box>
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) parseFile(file);
          if (e.target) e.target.value = '';
        }}
      />
      <Button variant="contained" startIcon={<CloudUploadIcon />} onClick={handlePick} disabled={parsing}>
        {parsing ? 'Importing...' : 'Import CSV'}
      </Button>
      {error && (
        <Typography color="error" variant="body2" sx={{ mt: 1 }}>
          {error}
        </Typography>
      )}
    </Box>
  );
};

export default CsvImport;
