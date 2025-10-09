import axios from 'axios';

export type BankId = 'dcu' | 'citibank' | 'bankofamerica' | 'wellsfargo';

export interface Bank {
  id: BankId;
  displayName: string;
}

export interface Account {
  id: string;
  bankId: BankId;
  name: string;
  type: 'checking' | 'savings' | 'credit' | 'loan';
  currency: string;
  balanceAvailable: number;
  balanceCurrent: number;
  maskedNumber: string;
}

export interface Transaction {
  id: string;
  bankId: BankId;
  accountId: string;
  date: string;
  description: string;
  amount: number;
  category: string;
}

const client = axios.create({
  baseURL: (process as any).env.REACT_APP_API_BASE_URL || 'http://localhost:4000',
});

export async function fetchBanks(): Promise<Bank[]> {
  const res = await client.get('/api/banks');
  return res.data;
}

export async function fetchAccounts(params?: { bankId?: BankId }): Promise<Account[]> {
  const res = await client.get('/api/accounts', { params });
  return res.data;
}

export async function fetchTransactions(params?: { bankId?: BankId; accountId?: string }): Promise<Transaction[]> {
  const res = await client.get('/api/transactions', { params });
  return res.data;
}
