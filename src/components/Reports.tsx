import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, subMonths } from 'date-fns';
import { 
  FileText, 
  Download, 
  TrendingUp, 
  TrendingDown, 
  IndianRupee,
  PieChartIcon,
  BarChart3Icon
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const COLORS = ['#2563EB', '#7C3AED', '#DB2777', '#EA580C', '#16A34A', '#475569'];

export default function Reports() {
  const data = useLiveQuery(async () => {
    const allBills = await db.bills.toArray();
    const allExpenses = await db.expenses.toArray();
    const allBillItems = await db.billItems.toArray();

    // Last 30 days data
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 29);

    const interval = eachDayOfInterval({ start: thirtyDaysAgo, end: today });
    
    const dailyStats = interval.map(date => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayBills = allBills.filter(b => b.date === dateStr);
      const dayExpenses = allExpenses.filter(e => e.date === dateStr);
      
      return {
        date: format(date, 'dd MMM'),
        income: dayBills.reduce((sum, b) => sum + b.totalAmount, 0),
        expense: dayExpenses.reduce((sum, e) => sum + e.amount, 0),
      };
    });

    // Expenses by Category
    const expenseByCat = allExpenses.reduce((acc: any, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {});

    const pieData = Object.entries(expenseByCat).map(([name, value]) => ({ name, value }));

    // Top Selling Items (all time)
    const itemSales = allBillItems.reduce((acc: any, item) => {
      acc[item.itemName] = (acc[item.itemName] || 0) + item.quantity;
      return acc;
    }, {});

    const topItems = Object.entries(itemSales)
      .map(([name, value]) => ({ name, value: value as number }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const totalIncome = allBills.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalExpenses = allExpenses.reduce((sum, e) => sum + e.amount, 0);

    return {
      dailyStats,
      pieData,
      topItems,
      totalIncome,
      totalExpenses,
      allBills,
      allExpenses
    };
  }, []);

  const exportPDF = () => {
    if (!data) return;
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(37, 99, 235);
    doc.text('Tiffen Manager - Business Report', 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${format(new Date(), 'dd MMMM yyyy, hh:mm a')}`, 14, 28);
    
    // Summary Box
    doc.setFillColor(248, 250, 252);
    doc.rect(14, 35, 182, 30, 'F');
    doc.setFontSize(12);
    doc.setTextColor(30);
    doc.text('Performance Summary', 20, 45);
    doc.setFontSize(11);
    doc.text(`Total Sales: Rs. ${data.totalIncome}`, 20, 55);
    doc.text(`Total Expenses: Rs. ${data.totalExpenses}`, 80, 55);
    doc.setTextColor(22, 163, 74);
    doc.text(`Net Profit: Rs. ${data.totalIncome - data.totalExpenses}`, 140, 55);

    // Sales Table
    doc.setFontSize(14);
    doc.setTextColor(30);
    doc.text('Recent Transactions', 14, 80);
    
    autoTable(doc, {
      startY: 85,
      head: [['Date', 'Bill No.', 'Amount']],
      body: data.allBills.slice(-15).reverse().map(b => [b.date, b.billNumber, `Rs. ${b.totalAmount}`]),
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235] }
    });

    // Expenses Table
    doc.addPage();
    doc.text('Recent Expenses', 14, 20);
    autoTable(doc, {
      startY: 25,
      head: [['Date', 'Description', 'Category', 'Amount']],
      body: data.allExpenses.slice(-15).reverse().map(e => [e.date, e.name, e.category, `Rs. ${e.amount}`]),
      theme: 'grid',
      headStyles: { fillColor: [220, 38, 38] }
    });

    doc.save(`Tiffen_Report_${format(new Date(), 'yyyyMMdd_HHmm')}.pdf`);
  };

  if (!data) return null;

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Business Reports</h1>
          <p className="text-sm font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <BarChart3Icon className="w-4 h-4 text-purple-500" />
            Performance & Analytics Insights
          </p>
        </div>
        <button 
          onClick={exportPDF}
          className="bg-slate-800 text-white px-5 py-3 rounded-2xl font-black flex items-center gap-2 shadow-lg hover:bg-slate-900 active:scale-95 transition-all text-sm"
        >
          <Download className="w-5 h-5" />
          EXPORT FULL PDF
        </button>
      </div>

      {/* Main Income vs Expense Chart */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-8">
           <h2 className="font-black text-slate-800 uppercase tracking-tight flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Cash Flow (Last 30 Days)
           </h2>
           <div className="flex gap-4">
             <div className="flex items-center gap-2">
               <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Income</span>
             </div>
             <div className="flex items-center gap-2">
               <div className="w-3 h-3 bg-rose-500 rounded-full"></div>
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Expense</span>
             </div>
           </div>
        </div>
        <div className="h-[350px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.dailyStats}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
              <XAxis 
                dataKey="date" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748B', fontSize: 10, fontWeight: 700 }} 
                interval={3}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748B', fontSize: 10, fontWeight: 700 }}
                tickFormatter={(val) => `₹${val}`}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
              />
              <Line type="monotone" dataKey="income" stroke="#2563EB" strokeWidth={4} dot={false} activeDot={{ r: 8 }} />
              <Line type="monotone" dataKey="expense" stroke="#F43F5E" strokeWidth={2} strokeDasharray="5 5" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Categories */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="font-black text-slate-800 uppercase tracking-tight mb-6 flex items-center gap-2">
            <PieChartIcon className="w-5 h-5 text-purple-600" />
            Expense Breakdown
          </h2>
          <div className="h-[300px]">
             {data.pieData.length > 0 ? (
               <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {data.pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
             ) : (
                <div className="h-full flex items-center justify-center text-slate-400 font-bold italic">No data available</div>
             )}
          </div>
        </div>

        {/* Top Selling Items */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="font-black text-slate-800 uppercase tracking-tight mb-6 flex items-center gap-2">
            <BarChart3Icon className="w-5 h-5 text-green-600" />
            Top Selling Products
          </h2>
          <div className="h-[300px]">
            {data.topItems.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topItems} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={100} 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fill: '#334155', fontSize: 11, fontWeight: 700 }}
                  />
                  <Tooltip />
                  <Bar dataKey="value" fill="#22C55E" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 font-bold italic">No sales recorded yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
