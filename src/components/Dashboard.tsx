import React, { useEffect, useMemo, useState } from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  fetchAccounts,
  fetchTransactions,
  Account,
  Transaction,
} from '../services/api';
import CsvImport from './CsvImport';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const IMPORT_KEY = 'importedTransactions';

type DataSource = 'api' | 'csv' | 'combined';

const Dashboard = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [apiTransactions, setApiTransactions] = useState<Transaction[]>([]);
  const [csvTransactions, setCsvTransactions] = useState<Transaction[]>([]);
  const [dataSource, setDataSource] = useState<DataSource>('combined');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  function loadImported(): Transaction[] {
    try {
      const raw = localStorage.getItem(IMPORT_KEY);
      return raw ? (JSON.parse(raw) as Transaction[]) : [];
    } catch {
      return [];
    }
  }

  function saveImported(next: Transaction[]) {
    localStorage.setItem(IMPORT_KEY, JSON.stringify(next));
  }

  function handleImported(newTxs: Transaction[]) {
    const merged = [...csvTransactions, ...newTxs];
    saveImported(merged);
    setCsvTransactions(merged);
  }

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        setLoading(true);
        const [accs, txs] = await Promise.all([
          fetchAccounts(),
          fetchTransactions(),
        ]);
        if (!isMounted) return;
        const imported = loadImported();
        setAccounts(accs);
        setApiTransactions(txs);
        setCsvTransactions(imported);
        setError(null);
      } catch (e: any) {
        setError(e?.message || 'Failed to load data');
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const visibleTransactions = useMemo<Transaction[]>(() => {
    if (dataSource === 'api') return apiTransactions;
    if (dataSource === 'csv') return csvTransactions;
    return [...apiTransactions, ...csvTransactions];
  }, [apiTransactions, csvTransactions, dataSource]);

  const totalBalance = useMemo(() => {
    const base = accounts.reduce((sum, a) => sum + a.balanceCurrent, 0);
    // API transactions are already reflected in the account balances.
    const csvNet = csvTransactions.reduce((sum, t) => sum + t.amount, 0);
    if (dataSource === 'api') return base;
    if (dataSource === 'csv') return base + csvNet; // treat CSV as adjustments on top of base
    return base + csvNet; // combined
  }, [accounts, csvTransactions, dataSource]);

  // Spending by category (sum of debits in last 30 days) from visible transactions
  const spendingByCategory = useMemo(() => {
    const now = new Date();
    const days30Ago = new Date(now);
    days30Ago.setDate(now.getDate() - 30);
    const categoryToAmount = new Map<string, number>();
    for (const t of visibleTransactions) {
      const d = new Date(t.date);
      if (d < days30Ago) continue;
      if (t.amount < 0) {
        categoryToAmount.set(
          t.category,
          (categoryToAmount.get(t.category) || 0) + Math.abs(t.amount)
        );
      }
    }
    const entries = Array.from(categoryToAmount.entries());
    if (entries.length === 0) {
      return {
        labels: ['No Data'],
        datasets: [
          { data: [1], backgroundColor: ['rgb(200,200,200)'] },
        ],
      };
    }
    const palette = [
      'rgb(255, 99, 132)',
      'rgb(54, 162, 235)',
      'rgb(255, 206, 86)',
      'rgb(75, 192, 192)',
      'rgb(153, 102, 255)',
      'rgb(255, 159, 64)',
      'rgb(99, 255, 132)',
    ];
    return {
      labels: entries.map(([cat]) => cat),
      datasets: [
        {
          data: entries.map(([, amt]) => Number(amt.toFixed(2))),
          backgroundColor: entries.map((_, i) => palette[i % palette.length]),
        },
      ],
    };
  }, [visibleTransactions]);

  // Balance history based on visible transactions
  const balanceHistoryData = useMemo(() => {
    const now = new Date();
    const days: string[] = [];
    const format = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
    const start = new Date(now);
    start.setDate(now.getDate() - 29);
    const dailyNet = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      days.push(format(d));
      dailyNet.set(key, 0);
    }
    for (const t of visibleTransactions) {
      const key = new Date(t.date).toISOString().slice(0, 10);
      if (dailyNet.has(key)) {
        dailyNet.set(key, (dailyNet.get(key) || 0) + t.amount);
      }
    }
    let running = totalBalance;
    const values: number[] = [];
    const keys = Array.from(dailyNet.keys());
    for (let i = keys.length - 1; i >= 0; i--) {
      running -= dailyNet.get(keys[i]) || 0;
      values.unshift(Number(running.toFixed(2)));
    }
    return {
      labels: days,
      datasets: [
        {
          label: 'Total Balance',
          data: values,
          borderColor: 'rgb(75, 192, 192)',
          tension: 0.2,
        },
      ],
    };
  }, [visibleTransactions, totalBalance]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error" variant="h6">{error}</Typography>
        <Typography variant="body2">Ensure the mock API is running at http://localhost:4000</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ flexGrow: 1 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h4">Financial Dashboard</Typography>
        <Stack direction="row" spacing={2} alignItems="center">
          <ToggleButtonGroup
            size="small"
            exclusive
            value={dataSource}
            onChange={(_, v: DataSource | null) => {
              if (v) setDataSource(v);
            }}
          >
            <ToggleButton value="api">API</ToggleButton>
            <ToggleButton value="csv">CSV</ToggleButton>
            <ToggleButton value="combined">Combined</ToggleButton>
          </ToggleButtonGroup>
          <CsvImport defaultBankId={'dcu'} onImported={handleImported} />
        </Stack>
      </Stack>
      <Grid container spacing={3}>
        {/* Balance Overview */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Balance History (30 days)
            </Typography>
            <Line data={balanceHistoryData} />
          </Paper>
        </Grid>

        {/* Spending Breakdown */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Spending Breakdown (last 30 days)
            </Typography>
            <Doughnut data={spendingByCategory} />
          </Paper>
        </Grid>

        {/* Quick Stats */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Total Balance {dataSource !== 'api' ? '(incl. CSV)' : ''}
            </Typography>
            <Typography variant="h4">${totalBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })}</Typography>
          </Paper>
        </Grid>

        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Accounts
            </Typography>
            <List>
              {accounts.map((a) => (
                <ListItem key={a.id} divider>
                  <ListItemText
                    primary={`${a.name} ••••${a.maskedNumber}`}
                    secondary={`${a.bankId.toUpperCase()} • ${a.type} • ${a.currency}`}
                  />
                  <Typography variant="body1" sx={{ minWidth: 120, textAlign: 'right' }}>
                    ${a.balanceCurrent.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                  </Typography>
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard; 