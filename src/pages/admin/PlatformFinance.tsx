import { AdminLayout } from '@/components/admin/AdminLayout';
import { PlatformWalletCard } from '@/components/admin/PlatformWalletCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { usePlatformWalletBalance, usePlatformWalletStatement } from '@/hooks/useAdminPlatformWallet';
import { 
  Wallet, 
  TrendingUp, 
  ArrowDownLeft, 
  ArrowUpRight,
  Activity,
  Calendar,
} from 'lucide-react';
import { format, subDays, isAfter } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 0,
  }).format(value);
};

const PlatformFinance = () => {
  const { data: balanceData, isLoading: balanceLoading } = usePlatformWalletBalance();
  const { data: statementData, isLoading: statementLoading } = usePlatformWalletStatement(50, 1);

  const transactions = statementData?.transactions || [];

  // Calculate stats from transactions
  const last30Days = subDays(new Date(), 30);
  const recentTransactions = transactions.filter(tx => 
    tx.createdAt && isAfter(new Date(tx.createdAt), last30Days)
  );

  const totalCredits = recentTransactions
    .filter(tx => tx.type.toLowerCase().includes('credit') || tx.type.toLowerCase().includes('fee'))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalDebits = recentTransactions
    .filter(tx => tx.type.toLowerCase().includes('debit') || tx.type.toLowerCase().includes('withdraw'))
    .reduce((sum, tx) => sum + tx.amount, 0);

  // Group transactions by date for chart
  const transactionsByDate = transactions.reduce((acc, tx) => {
    if (!tx.createdAt) return acc;
    const date = format(new Date(tx.createdAt), 'yyyy-MM-dd');
    if (!acc[date]) {
      acc[date] = { date, credits: 0, debits: 0 };
    }
    if (tx.type.toLowerCase().includes('credit') || tx.type.toLowerCase().includes('fee')) {
      acc[date].credits += tx.amount;
    } else if (tx.type.toLowerCase().includes('debit') || tx.type.toLowerCase().includes('withdraw')) {
      acc[date].debits += tx.amount;
    }
    return acc;
  }, {} as Record<string, { date: string; credits: number; debits: number }>);

  const chartData = Object.values(transactionsByDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14); // Last 14 days with data

  // Transaction type breakdown
  const typeBreakdown = transactions.reduce((acc, tx) => {
    const type = tx.type;
    if (!acc[type]) {
      acc[type] = { type, count: 0, amount: 0 };
    }
    acc[type].count++;
    acc[type].amount += tx.amount;
    return acc;
  }, {} as Record<string, { type: string; count: number; amount: number }>);

  const breakdownData = Object.values(typeBreakdown)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Platform Finance</h1>
          <p className="text-muted-foreground">
            TradeSafe Agent account overview and reporting
          </p>
        </div>

        {/* Main Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Platform Wallet Card */}
          <PlatformWalletCard />

          {/* Recent Activity Stats */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <ArrowDownLeft className="h-5 w-5 text-green-500" />
                </div>
                <div>
                  <CardTitle className="text-lg">Credits (30d)</CardTitle>
                  <CardDescription className="text-xs">Fees collected</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {statementLoading ? (
                <Skeleton className="h-10 w-32" />
              ) : (
                <p className="text-3xl font-bold text-green-600">
                  {formatCurrency(totalCredits)}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-red-500/10">
                  <ArrowUpRight className="h-5 w-5 text-red-500" />
                </div>
                <div>
                  <CardTitle className="text-lg">Debits (30d)</CardTitle>
                  <CardDescription className="text-xs">Withdrawals & payouts</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {statementLoading ? (
                <Skeleton className="h-10 w-32" />
              ) : (
                <p className="text-3xl font-bold text-red-600">
                  {formatCurrency(totalDebits)}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Transaction Trend */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Transaction Trend
              </CardTitle>
              <CardDescription>Credits vs Debits over time</CardDescription>
            </CardHeader>
            <CardContent>
              {statementLoading ? (
                <Skeleton className="h-[250px] w-full" />
              ) : chartData.length === 0 ? (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  No transaction data available
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(val) => format(new Date(val), 'MMM d')}
                      className="text-xs"
                    />
                    <YAxis 
                      className="text-xs"
                      tickFormatter={(val) => `R${(val / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                      labelFormatter={(val) => format(new Date(val), 'PPP')}
                      formatter={(value: number) => [formatCurrency(value)]}
                    />
                    <Line
                      type="monotone"
                      dataKey="credits"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={false}
                      name="Credits"
                    />
                    <Line
                      type="monotone"
                      dataKey="debits"
                      stroke="#ef4444"
                      strokeWidth={2}
                      dot={false}
                      name="Debits"
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Transaction Type Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Transaction Types
              </CardTitle>
              <CardDescription>Breakdown by transaction type</CardDescription>
            </CardHeader>
            <CardContent>
              {statementLoading ? (
                <Skeleton className="h-[250px] w-full" />
              ) : breakdownData.length === 0 ? (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  No transaction data available
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={breakdownData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis 
                      type="number" 
                      className="text-xs"
                      tickFormatter={(val) => `R${(val / 1000).toFixed(0)}k`}
                    />
                    <YAxis 
                      dataKey="type" 
                      type="category" 
                      className="text-xs"
                      width={100}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px',
                      }}
                      formatter={(value: number, name: string) => [
                        formatCurrency(value),
                        name === 'amount' ? 'Total' : name
                      ]}
                    />
                    <Bar 
                      dataKey="amount" 
                      fill="hsl(var(--primary))" 
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Wallet className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Current Balance</p>
                  {balanceLoading ? (
                    <Skeleton className="h-6 w-20" />
                  ) : (
                    <p className="text-xl font-bold">{formatCurrency(balanceData?.balance || 0)}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <Activity className="h-4 w-4 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Transactions</p>
                  {statementLoading ? (
                    <Skeleton className="h-6 w-12" />
                  ) : (
                    <p className="text-xl font-bold">{statementData?.pagination?.total || 0}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Net Flow (30d)</p>
                  {statementLoading ? (
                    <Skeleton className="h-6 w-20" />
                  ) : (
                    <p className={`text-xl font-bold ${totalCredits - totalDebits >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(totalCredits - totalDebits)}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/10">
                  <Calendar className="h-4 w-4 text-purple-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Recent (30d)</p>
                  {statementLoading ? (
                    <Skeleton className="h-6 w-12" />
                  ) : (
                    <p className="text-xl font-bold">{recentTransactions.length} txns</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
};

export default PlatformFinance;
