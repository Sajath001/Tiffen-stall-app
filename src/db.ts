import Dexie, { type Table } from 'dexie';

export interface Item {
  id?: number;
  name: string;
  category: string;
  price: number;
  stockQuantity: number;
  lowStockAlert: number;
  imageUrl?: string; // Base64 Data URL or remote URL
}

export interface Bill {
  id?: number;
  billNumber: string;
  totalAmount: number;
  date: string; // ISO string
  time: string;
  paymentMethod: 'Cash' | 'Online';
  status: 'Paid' | 'Pending';
}

export interface BillItem {
  id?: number;
  billId: number;
  itemName: string;
  quantity: number;
  itemPrice: number;
  totalPrice: number;
}

export interface ActiveOrder {
  id?: number;
  tableNo: string;
  items: string; // JSON string of items: {name, price, quantity}[]
  updatedAt: number;
}

export interface Expense {
  id?: number;
  name: string;
  amount: number;
  category: string;
  date: string; // ISO string
  notes?: string;
}

export interface DailySummary {
  id?: number;
  date: string; // ISO string (YYYY-MM-DD)
  totalIncome: number;
  totalExpense: number;
  totalProfit: number;
  totalBills: number;
  topSellingItem: string;
}

export class AppDatabase extends Dexie {
  items!: Table<Item>;
  bills!: Table<Bill>;
  billItems!: Table<BillItem>;
  expenses!: Table<Expense>;
  dailySummaries!: Table<DailySummary>;
  activeOrders!: Table<ActiveOrder>;

  constructor() {
    super('TiffenStallDB');
    this.version(1).stores({
      items: '++id, name, category',
      bills: '++id, billNumber, date',
      billItems: '++id, billId, itemName',
      expenses: '++id, name, category, date',
      dailySummaries: '++id, date',
      activeOrders: '++id, tableNo, updatedAt',
    });
  }
}

export const db = new AppDatabase();
