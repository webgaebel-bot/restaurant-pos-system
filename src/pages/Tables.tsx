import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function Tables() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  useRealtimeSubscription("restaurant_tables", ["tables"]);
  useRealtimeSubscription("orders", ["tables"]);

  const { data: tables, isLoading } = useQuery({
    queryKey: ["tables"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: activeOrders } = useQuery({
    queryKey: ["active-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, table_id")
        .eq("status", "active");
      if (error) throw error;
      return data;
    },
  });

  const createOrder = useMutation({
    mutationFn: async (tableId: string) => {
      // Update table status
      await supabase.from("restaurant_tables").update({ status: "occupied" }).eq("id", tableId);
      // Create new order
      const { data, error } = await supabase
        .from("orders")
        .insert({ table_id: tableId, created_by: user?.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      queryClient.invalidateQueries({ queryKey: ["active-orders"] });
      navigate(`/order/${data.id}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleTableClick = (tableId: string) => {
    const existingOrder = activeOrders?.find((o) => o.table_id === tableId);
    if (existingOrder) {
      navigate(`/order/${existingOrder.id}`);
    } else {
      createOrder.mutate(tableId);
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "available": return "bg-success/15 border-success/30 hover:border-success/60";
      case "occupied": return "bg-destructive/10 border-destructive/30 hover:border-destructive/60";
      case "reserved": return "bg-warning/10 border-warning/30 hover:border-warning/60";
      default: return "bg-muted";
    }
  };

  const statusBadge = (status: string) => {
    switch (status) {
      case "available": return <Badge className="bg-success text-success-foreground text-xs">Available</Badge>;
      case "occupied": return <Badge className="bg-destructive text-destructive-foreground text-xs">Occupied</Badge>;
      case "reserved": return <Badge className="bg-warning text-warning-foreground text-xs">Reserved</Badge>;
      default: return null;
    }
  };

  if (isLoading) return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading tables...</div>;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-display font-bold">Table Layout</h1>
        <p className="text-muted-foreground text-sm mt-1">Select a table to start or continue an order</p>
      </div>

      {(!tables || tables.length === 0) ? (
        <div className="text-center py-16 text-muted-foreground">
          <p>No tables configured yet.</p>
          <p className="text-sm mt-1">Ask an admin to add tables in the Settings panel.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {tables.map((table) => (
            <Card
              key={table.id}
              className={`cursor-pointer transition-all duration-200 border-2 ${statusColor(table.status)} hover:shadow-md`}
              onClick={() => handleTableClick(table.id)}
            >
              <CardContent className="p-4 text-center space-y-2">
                <h3 className="font-display font-bold text-lg">{table.name}</h3>
                <div className="flex items-center justify-center gap-1 text-muted-foreground text-xs">
                  <Users className="w-3 h-3" />
                  <span>{table.capacity}</span>
                </div>
                {statusBadge(table.status)}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
