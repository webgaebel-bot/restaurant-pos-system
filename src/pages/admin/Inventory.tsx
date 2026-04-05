import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Minus, Package, AlertTriangle, History, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function InventoryManagement() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [adjustQuantity, setAdjustQuantity] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);

  useRealtimeSubscription("menu_items", ["inventory"]);
  useRealtimeSubscription("inventory_transactions", ["inventory-transactions"]);

  const { data: items, isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, categories(name)")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: transactions } = useQuery({
    queryKey: ["inventory-transactions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_transactions")
        .select("*, menu_items(name)")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

  const updateStockTracking = useMutation({
    mutationFn: async ({ id, track_stock }: { id: string; track_stock: boolean }) => {
      const { error } = await supabase
        .from("menu_items")
        .update({ track_stock })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      toast.success("Stock tracking updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const adjustStock = useMutation({
    mutationFn: async () => {
      if (!selectedItem || !adjustQuantity) throw new Error("Invalid input");
      
      const qtyChange = Number(adjustQuantity);
      const newStock = (selectedItem.stock_quantity || 0) + qtyChange;
      
      if (newStock < 0) throw new Error("Stock cannot be negative");
      
      // Update stock
      const { error: updateError } = await supabase
        .from("menu_items")
        .update({ stock_quantity: newStock })
        .eq("id", selectedItem.id);
      
      if (updateError) throw updateError;
      
      // Log transaction
      const { error: transError } = await supabase.from("inventory_transactions").insert({
        menu_item_id: selectedItem.id,
        quantity_change: qtyChange,
        reason: adjustReason || "manual_adjustment",
        notes: `Manual adjustment by staff`,
        created_by: user?.id,
      });
      
      if (transError) throw transError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-transactions"] });
      setShowAdjustDialog(false);
      setAdjustQuantity("");
      setAdjustReason("");
      setSelectedItem(null);
      toast.success("Stock adjusted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openAdjustDialog = (item: any) => {
    setSelectedItem(item);
    setShowAdjustDialog(true);
  };

  const getStockStatus = (item: any) => {
    if (!item.track_stock) return { label: "Not Tracked", color: "bg-gray-100 text-gray-600" };
    if (item.stock_quantity === null || item.stock_quantity === undefined) return { label: "Unknown", color: "bg-gray-100 text-gray-600" };
    if (item.stock_quantity <= 0) return { label: "Out of Stock", color: "bg-red-100 text-red-700" };
    if (item.stock_quantity <= (item.low_stock_threshold || 10)) return { label: "Low Stock", color: "bg-yellow-100 text-yellow-700" };
    return { label: "In Stock", color: "bg-green-100 text-green-700" };
  };

  const lowStockItems = items?.filter(item => 
    item.track_stock && 
    item.stock_quantity !== null && 
    item.stock_quantity <= (item.low_stock_threshold || 10)
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold">Inventory Management</h1>
        <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adjust Stock</DialogTitle>
            </DialogHeader>
            {selectedItem && (
              <div className="space-y-4">
                <p className="font-medium">{selectedItem.name}</p>
                <p className="text-sm text-muted-foreground">
                  Current Stock: {selectedItem.stock_quantity || 0}
                </p>
                <div className="space-y-2">
                  <Label>Quantity Change (+ to add, - to remove)</Label>
                  <Input
                    type="number"
                    value={adjustQuantity}
                    onChange={(e) => setAdjustQuantity(e.target.value)}
                    placeholder="e.g., 10 or -5"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Reason</Label>
                  <Input
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="e.g., new delivery, spoilage"
                  />
                </div>
                <Button 
                  onClick={() => adjustStock.mutate()} 
                  disabled={adjustStock.isPending || !adjustQuantity}
                  className="w-full"
                >
                  <ArrowUpDown className="w-4 h-4 mr-2" />
                  Adjust Stock
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <Card className="border-yellow-400 bg-yellow-50/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="w-5 h-5" />
              Low Stock Alert ({lowStockItems.length} items)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {lowStockItems.map(item => (
                <Badge key={item.id} variant="outline" className="bg-yellow-100 text-yellow-800">
                  {item.name} ({item.stock_quantity} left)
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5" />
            Menu Items Stock
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Track Stock</TableHead>
                <TableHead>Stock Level</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items?.map((item) => {
                const status = getStockStatus(item);
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {(item as any).categories?.name || "—"}
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={item.track_stock}
                        onCheckedChange={(v) => updateStockTracking.mutate({ id: item.id, track_stock: v })}
                      />
                    </TableCell>
                    <TableCell>
                      {item.track_stock ? (
                        <span className="font-mono">{item.stock_quantity || 0}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={status.color}>
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openAdjustDialog(item)}
                        disabled={!item.track_stock}
                      >
                        <ArrowUpDown className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <History className="w-5 h-5" />
            Recent Transactions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-h-64 overflow-y-auto space-y-2">
            {transactions?.map((trans) => (
              <div key={trans.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg text-sm">
                <div className="flex items-center gap-3">
                  <Badge variant={trans.quantity_change > 0 ? "default" : "destructive"} className="text-xs">
                    {trans.quantity_change > 0 ? <Plus className="w-3 h-3 mr-1" /> : <Minus className="w-3 h-3 mr-1" />}
                    {Math.abs(trans.quantity_change)}
                  </Badge>
                  <span className="font-medium">{(trans as any).menu_items?.name}</span>
                  <span className="text-muted-foreground text-xs capitalize">{trans.reason.replace(/_/g, " ")}</span>
                </div>
                <span className="text-muted-foreground text-xs">
                  {new Date(trans.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
            {(!transactions || transactions.length === 0) && (
              <p className="text-center text-muted-foreground text-sm py-4">No transactions yet</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
