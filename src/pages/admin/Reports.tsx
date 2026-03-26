import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPKR } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { DollarSign, ShoppingCart, TrendingUp } from "lucide-react";
import { format, startOfDay, endOfDay } from "date-fns";

const COLORS = ["hsl(243,75%,59%)", "hsl(142,71%,45%)", "hsl(38,92%,50%)", "hsl(0,84%,60%)", "hsl(200,70%,50%)"];

export default function Reports() {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const { data: orders } = useQuery({
    queryKey: ["report-orders", date],
    queryFn: async () => {
      const start = startOfDay(new Date(date)).toISOString();
      const end = endOfDay(new Date(date)).toISOString();
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("status", "completed")
        .gte("completed_at", start)
        .lte("completed_at", end);
      if (error) throw error;
      return data;
    },
  });

  const { data: topItems } = useQuery({
    queryKey: ["top-items", date],
    queryFn: async () => {
      const start = startOfDay(new Date(date)).toISOString();
      const end = endOfDay(new Date(date)).toISOString();
      // Get order ids for the day
      const { data: dayOrders } = await supabase
        .from("orders")
        .select("id")
        .eq("status", "completed")
        .gte("completed_at", start)
        .lte("completed_at", end);
      if (!dayOrders?.length) return [];
      const ids = dayOrders.map((o) => o.id);
      const { data, error } = await supabase
        .from("order_items")
        .select("item_name, quantity")
        .in("order_id", ids);
      if (error) throw error;
      // Aggregate
      const map = new Map<string, number>();
      data?.forEach((i) => map.set(i.item_name, (map.get(i.item_name) ?? 0) + i.quantity));
      return Array.from(map.entries())
        .map(([name, qty]) => ({ name, qty }))
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 10);
    },
  });

  const totalRevenue = orders?.reduce((s, o) => s + Number(o.total), 0) ?? 0;
  const totalOrders = orders?.length ?? 0;
  const avgOrder = totalOrders ? totalRevenue / totalOrders : 0;

  // Hourly chart data
  const hourlyData = Array.from({ length: 24 }, (_, h) => ({
    hour: `${h}:00`,
    revenue: orders
      ?.filter((o) => new Date(o.completed_at!).getHours() === h)
      .reduce((s, o) => s + Number(o.total), 0) ?? 0,
  })).filter((d) => d.revenue > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold">Reports</h1>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Revenue</p>
              <p className="text-xl font-display font-bold">{formatPKR(totalRevenue)}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
              <ShoppingCart className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Orders</p>
              <p className="text-xl font-display font-bold">{totalOrders}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Avg Order</p>
              <p className="text-xl font-display font-bold">{formatPKR(avgOrder)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Hourly Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {hourlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={hourlyData}>
                  <XAxis dataKey="hour" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v: number) => formatPKR(v)} />
                  <Bar dataKey="revenue" fill="hsl(243,75%,59%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-8">No data for this date</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Selling Items</CardTitle>
          </CardHeader>
          <CardContent>
            {topItems && topItems.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={topItems} dataKey="qty" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, qty }) => `${name} (${qty})`}>
                    {topItems.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-sm text-center py-8">No data for this date</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
