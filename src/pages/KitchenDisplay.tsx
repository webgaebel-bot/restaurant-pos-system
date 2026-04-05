import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, ChefHat, CheckCircle, Utensils } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface OrderItem {
  id: string;
  item_name: string;
  quantity: number;
  notes: string | null;
  status: string;
  created_at: string;
  order_id: string;
  orders: {
    restaurant_tables: {
      name: string;
    };
  };
}

export default function KitchenDisplay() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  useRealtimeSubscription("order_items", ["kitchen-orders"]);

  const { data: pendingItems, isLoading } = useQuery({
    queryKey: ["kitchen-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_items")
        .select(`
          *,
          orders!inner(
            restaurant_tables(name)
          )
        `)
        .in("status", ["pending", "preparing", "ready"])
        .order("created_at", { ascending: true });
      
      if (error) throw error;
      return data as unknown as OrderItem[];
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status };
      if (status === "preparing") {
        updates.prepared_by = user?.id;
      }
      if (status === "ready") {
        updates.prepared_at = new Date().toISOString();
      }
      
      const { error } = await supabase
        .from("order_items")
        .update(updates)
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kitchen-orders"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-500/20 text-yellow-700 border-yellow-500/50";
      case "preparing": return "bg-blue-500/20 text-blue-700 border-blue-500/50";
      case "ready": return "bg-green-500/20 text-green-700 border-green-500/50";
      default: return "bg-gray-500/20 text-gray-700";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending": return <Clock className="w-4 h-4" />;
      case "preparing": return <ChefHat className="w-4 h-4" />;
      case "ready": return <CheckCircle className="w-4 h-4" />;
      default: return <Utensils className="w-4 h-4" />;
    }
  };

  const getNextStatus = (current: string) => {
    switch (current) {
      case "pending": return "preparing";
      case "preparing": return "ready";
      case "ready": return "served";
      default: return "pending";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending": return "Start Cooking";
      case "preparing": return "Mark Ready";
      case "ready": return "Mark Served";
      default: return "Update";
    }
  };

  const itemsByStatus = {
    pending: pendingItems?.filter(i => i.status === "pending") || [],
    preparing: pendingItems?.filter(i => i.status === "preparing") || [],
    ready: pendingItems?.filter(i => i.status === "ready") || [],
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-muted-foreground">Loading kitchen display...</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-background p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <ChefHat className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-2xl font-display font-bold">Kitchen Display</h1>
            <p className="text-sm text-muted-foreground">
              {pendingItems?.length || 0} items pending
            </p>
          </div>
        </div>
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <span>Pending ({itemsByStatus.pending.length})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <span>Cooking ({itemsByStatus.preparing.length})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span>Ready ({itemsByStatus.ready.length})</span>
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-3 gap-4 overflow-hidden">
        {/* Pending Column */}
        <div className="flex flex-col bg-yellow-50/50 rounded-lg border border-yellow-200/50">
          <div className="p-3 bg-yellow-100/50 border-b border-yellow-200/50 rounded-t-lg">
            <h2 className="font-semibold text-yellow-800 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Pending
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {itemsByStatus.pending.map((item) => (
              <OrderItemCard
                key={item.id}
                item={item}
                statusColor={getStatusColor(item.status)}
                statusIcon={getStatusIcon(item.status)}
                onStatusChange={() => updateStatus.mutate({ id: item.id, status: getNextStatus(item.status) })}
                actionLabel={getStatusLabel(item.status)}
              />
            ))}
            {itemsByStatus.pending.length === 0 && (
              <p className="text-center text-muted-foreground text-sm py-8">No pending items</p>
            )}
          </div>
        </div>

        {/* Preparing Column */}
        <div className="flex flex-col bg-blue-50/50 rounded-lg border border-blue-200/50">
          <div className="p-3 bg-blue-100/50 border-b border-blue-200/50 rounded-t-lg">
            <h2 className="font-semibold text-blue-800 flex items-center gap-2">
              <ChefHat className="w-4 h-4" />
              Cooking
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {itemsByStatus.preparing.map((item) => (
              <OrderItemCard
                key={item.id}
                item={item}
                statusColor={getStatusColor(item.status)}
                statusIcon={getStatusIcon(item.status)}
                onStatusChange={() => updateStatus.mutate({ id: item.id, status: getNextStatus(item.status) })}
                actionLabel={getStatusLabel(item.status)}
              />
            ))}
            {itemsByStatus.preparing.length === 0 && (
              <p className="text-center text-muted-foreground text-sm py-8">No items being prepared</p>
            )}
          </div>
        </div>

        {/* Ready Column */}
        <div className="flex flex-col bg-green-50/50 rounded-lg border border-green-200/50">
          <div className="p-3 bg-green-100/50 border-b border-green-200/50 rounded-t-lg">
            <h2 className="font-semibold text-green-800 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Ready to Serve
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {itemsByStatus.ready.map((item) => (
              <OrderItemCard
                key={item.id}
                item={item}
                statusColor={getStatusColor(item.status)}
                statusIcon={getStatusIcon(item.status)}
                onStatusChange={() => updateStatus.mutate({ id: item.id, status: getNextStatus(item.status) })}
                actionLabel={getStatusLabel(item.status)}
                variant="ready"
              />
            ))}
            {itemsByStatus.ready.length === 0 && (
              <p className="text-center text-muted-foreground text-sm py-8">No items ready</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function OrderItemCard({
  item,
  statusColor,
  statusIcon,
  onStatusChange,
  actionLabel,
  variant = "default"
}: {
  item: OrderItem;
  statusColor: string;
  statusIcon: React.ReactNode;
  onStatusChange: () => void;
  actionLabel: string;
  variant?: "default" | "ready";
}) {
  const waitTime = Math.floor((Date.now() - new Date(item.created_at).getTime()) / 60000);
  const isDelayed = waitTime > 15;

  return (
    <Card className={`border-2 ${variant === "ready" ? "border-green-400 shadow-lg animate-pulse" : ""}`}>
      <CardHeader className="p-3 pb-2">
        <div className="flex items-start justify-between">
          <div>
            <Badge variant="outline" className={`${statusColor} mb-1`}>
              {statusIcon}
              <span className="ml-1 capitalize">{item.status}</span>
            </Badge>
            <p className="text-xs text-muted-foreground">
              {item.orders?.restaurant_tables?.name || "Unknown Table"}
            </p>
          </div>
          <div className={`text-xs font-mono ${isDelayed ? "text-red-500 font-bold" : "text-muted-foreground"}`}>
            {waitTime}m ago
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-3 pt-0">
        <div className="flex items-start justify-between mb-2">
          <div>
            <p className="font-bold text-lg">{item.quantity}x {item.item_name}</p>
            {item.notes && (
              <p className="text-sm text-primary italic mt-1">📝 {item.notes}</p>
            )}
          </div>
        </div>
        <Button 
          onClick={onStatusChange} 
          size="sm" 
          className="w-full"
          variant={variant === "ready" ? "default" : "outline"}
        >
          {actionLabel}
        </Button>
      </CardContent>
    </Card>
  );
}
