import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { Download, TrendingUp, Users, Wrench, XCircle, Radio, Coins } from 'lucide-react';
import { api, API_BASE_URL, getAccessToken } from '@/lib/api';
import { DashboardSummary } from '@/lib/types';
import { Card, Skeleton } from '@/components/ui';

const STAT_CARDS = [
  { key: 'todayRequests', label: "Today's Requests", icon: TrendingUp, tone: 'text-volt' },
  { key: 'completedJobs', label: 'Completed Jobs', icon: Wrench, tone: 'text-charge-600' },
  { key: 'cancelledJobs', label: 'Cancelled Jobs', icon: XCircle, tone: 'text-signal-red' },
  { key: 'onlineMechanics', label: 'Online Mechanics', icon: Radio, tone: 'text-signal-amber' },
  { key: 'totalCustomers', label: 'Total Customers', icon: Users, tone: 'text-volt' },
] as const;

function downloadReport(path: string) {
  const token = getAccessToken();
  // Browser-native download preserving the auth header via a fetch->blob trick
  fetch(`${API_BASE_URL}${path}`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' })
    .then((res) => res.blob())
    .then((blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = path.split('/').pop() ?? 'report.csv';
      a.click();
      URL.revokeObjectURL(url);
    });
}

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get<DashboardSummary>('/admin/dashboard')).data,
  });

  const chartData = data
    ? [
        { name: 'Completed', value: data.completedJobs },
        { name: 'Cancelled', value: data.cancelledJobs },
        { name: "Today's", value: data.todayRequests },
      ]
    : [];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display font-bold text-2xl">Dashboard</h1>
        <div className="flex gap-2">
          <button onClick={() => downloadReport('/admin/reports/requests.csv')} className="btn-secondary text-sm">
            <Download size={14} /> Requests CSV
          </button>
          <button onClick={() => downloadReport('/admin/reports/payments.csv')} className="btn-secondary text-sm">
            <Download size={14} /> Payments CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24" />)
          : STAT_CARDS.map(({ key, label, icon: Icon, tone }) => (
              <Card key={key}>
                <Icon size={18} className={tone} />
                <p className="font-display font-bold text-2xl mt-3">{data?.[key] ?? 0}</p>
                <p className="text-xs text-slate-500 mt-0.5">{label}</p>
              </Card>
            ))}
      </div>

      <Card className="mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Coins size={18} className="text-signal-amber" />
          <div>
            <p className="text-xs text-slate-500">Total Volt Coin revenue</p>
            <p className="font-display font-mono font-bold text-xl">{data?.totalCoinRevenueBirr ?? 0} Birr</p>
          </div>
        </div>
      </Card>

      <Card>
        <p className="font-display font-semibold mb-4">Request overview</p>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.1} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#2F6FED" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
