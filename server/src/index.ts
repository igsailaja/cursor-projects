import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

// Simple in-memory mock data for 4 banks
type BankId = 'dcu' | 'citibank' | 'bankofamerica' | 'wellsfargo';

interface Account {
  id: string;
  bankId: BankId;
  name: string;
  type: 'checking' | 'savings' | 'credit' | 'loan';
  currency: string;
  balanceAvailable: number;
  balanceCurrent: number;
  maskedNumber: string;
}

interface Transaction {
  id: string;
  bankId: BankId;
  accountId: string;
  date: string; // ISO date
  description: string;
  amount: number; // negative for debit, positive for credit
  category: string;
}

const banks: { id: BankId; displayName: string }[] = [
  { id: 'dcu', displayName: 'DCU' },
  { id: 'citibank', displayName: 'Citibank' },
  { id: 'bankofamerica', displayName: 'Bank of America' },
  { id: 'wellsfargo', displayName: 'Wells Fargo' },
];

const accounts: Account[] = [
  { id: 'acc_dcu_chk', bankId: 'dcu', name: 'DCU Checking', type: 'checking', currency: 'USD', balanceAvailable: 2450.25, balanceCurrent: 2500.25, maskedNumber: '1234' },
  { id: 'acc_dcu_sav', bankId: 'dcu', name: 'DCU Savings', type: 'savings', currency: 'USD', balanceAvailable: 10250.00, balanceCurrent: 10250.00, maskedNumber: '5678' },
  { id: 'acc_citi_cc', bankId: 'citibank', name: 'Citi Credit Card', type: 'credit', currency: 'USD', balanceAvailable: 3500.00, balanceCurrent: -450.39, maskedNumber: '1122' },
  { id: 'acc_bofa_chk', bankId: 'bankofamerica', name: 'BoA Advantage Checking', type: 'checking', currency: 'USD', balanceAvailable: 5320.41, balanceCurrent: 5320.41, maskedNumber: '3344' },
  { id: 'acc_wf_chk', bankId: 'wellsfargo', name: 'Wells Fargo Everyday Checking', type: 'checking', currency: 'USD', balanceAvailable: 2190.10, balanceCurrent: 2190.10, maskedNumber: '7788' },
];

const transactions: Transaction[] = [
  { id: 'tx1', bankId: 'dcu', accountId: 'acc_dcu_chk', date: '2025-10-01', description: 'Paycheck', amount: 3200, category: 'Income' },
  { id: 'tx2', bankId: 'dcu', accountId: 'acc_dcu_chk', date: '2025-10-02', description: 'Rent', amount: -1800, category: 'Housing' },
  { id: 'tx3', bankId: 'citibank', accountId: 'acc_citi_cc', date: '2025-10-03', description: 'Groceries', amount: -86.45, category: 'Food' },
  { id: 'tx4', bankId: 'bankofamerica', accountId: 'acc_bofa_chk', date: '2025-10-03', description: 'Utilities', amount: -120.12, category: 'Utilities' },
  { id: 'tx5', bankId: 'wellsfargo', accountId: 'acc_wf_chk', date: '2025-10-04', description: 'Gas', amount: -45.30, category: 'Transport' },
  { id: 'tx6', bankId: 'dcu', accountId: 'acc_dcu_sav', date: '2025-10-05', description: 'Interest', amount: 5.12, category: 'Income' },
  { id: 'tx7', bankId: 'citibank', accountId: 'acc_citi_cc', date: '2025-10-06', description: 'Online Purchase', amount: -129.99, category: 'Shopping' },
];

app.get('/api/banks', (req, res) => {
  res.json(banks);
});

app.get('/api/accounts', (req, res) => {
  const { bankId } = req.query as { bankId?: BankId };
  const result = bankId ? accounts.filter(a => a.bankId === bankId) : accounts;
  res.json(result);
});

app.get('/api/transactions', (req, res) => {
  const { bankId, accountId } = req.query as { bankId?: BankId; accountId?: string };
  let result = transactions;
  if (bankId) result = result.filter(t => t.bankId === bankId);
  if (accountId) result = result.filter(t => t.accountId === accountId);
  res.json(result);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Mock API listening on http://localhost:${PORT}`);
});
