import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Plus, Minus, Trash2, StickyNote, Receipt, CreditCard, Clock, ChefHat, CheckCircle, Utensils } from "lucide-react";
import { toast } from "sonner";
import { BillPreview } from "@/components/BillPreview";
import { PaymentDialog } from "@/components/PaymentDialog";

export default function OrderSession() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [noteItemId, setNoteItemId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [discount, setDiscount] = useState(0);
  const [showBill, setShowBill] = useState(false);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);

  useRealtimeSubscription("order_items", ["order-items", orderId!]);

  const { data: order } = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, restaurant_tables(name)")
        .eq("id", orderId!)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: orderItems } = useQuery({
    queryKey: ["order-items", orderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", orderId!)
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: menuItems } = useQuery({
    queryKey: ["menu-items", selectedCategory],
    queryFn: async () => {
      let q = supabase.from("menu_items").select("*").eq("is_available", true);
      if (selectedCategory) q = q.eq("category_id", selectedCategory);
      const { data, error } = await q.order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("settings").select("*");
      if (error) throw error;
      return Object.fromEntries((data || []).map((s) => [s.key, s.value]));
    },
  });

  const taxPercent = Number(settings?.tax_percent ?? 17);

  const addItem = useMutation({
    mutationFn: async (item: { id: string; name: string; price: number }) => {
      const existing = orderItems?.find((oi) => oi.item_id === item.id);
      if (existing) {
        const { error } = await supabase
          .from("order_items")
          .update({ quantity: existing.quantity + 1 })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("order_items").insert({
          order_id: orderId!,
          item_id: item.id,
          item_name: item.name,
          item_price: item.price,
          quantity: 1,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["order-items", orderId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const updateQuantity = useMutation({
    mutationFn: async ({ id, quantity }: { id: string; quantity: number }) => {
      if (quantity <= 0) {
        const { error } = await supabase.from("order_items").delete().eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("order_items").update({ quantity }).eq("id", id);
        if (error) throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["order-items", orderId] }),
  });

  const updateNote = useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes: string }) => {
      const { error } = await supabase.from("order_items").update({ notes }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order-items", orderId] });
      setNoteItemId(null);
      setNoteText("");
    },
  });

  const completeOrder = useMutation({
    mutationFn: async () => {
      const subtotal = orderItems?.reduce((s, i) => s + Number(i.item_price) * i.quantity, 0) ?? 0;
      const taxAmount = subtotal * (taxPercent / 100);
      const total = subtotal + taxAmount - discount;
      await supabase
        .from("orders")
        .update({
          status: "completed" as const,
          subtotal,
          tax_percent: taxPercent,
          tax_amount: taxAmount,
          discount_amount: discount,
          total,
          completed_at: new Date().toISOString(),
        })
        .eq("id", orderId!);
      if (order?.table_id) {
        await supabase.from("restaurant_tables").update({ status: "available" as const }).eq("id", order.table_id);
      }
    },
    onSuccess: () => {
      toast.success("Order completed!");
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      navigate("/");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const subtotal = orderItems?.reduce((s, i) => s + Number(i.item_price) * i.quantity, 0) ?? 0;
  const taxAmount = subtotal * (taxPercent / 100);
  const total = subtotal + taxAmount - discount;

  const tableName = (order as any)?.restaurant_tables?.name ?? "Unknown";

  if (showBill) {
    return (
      <BillPreview
        tableName={tableName}
        items={orderItems ?? []}
        subtotal={subtotal}
        taxPercent={taxPercent}
        taxAmount={taxAmount}
        discount={discount}
        total={total}
        restaurantName={settings?.restaurant_name ?? "Restaurant"}
        orderId={orderId}
        paymentStatus={order?.payment_status}
        onBack={() => setShowBill(false)}
        onComplete={() => completeOrder.mutate()}
      />
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-5rem)]">
      {/* Left: Menu */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-display font-bold">{tableName}</h1>
            <p className="text-xs text-muted-foreground">Order #{orderId?.slice(0, 8)}</p>
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 mb-4 flex-wrap">
          <Badge
            variant={selectedCategory === null ? "default" : "outline"}
            className="cursor-pointer"
            onClick={() => setSelectedCategory(null)}
          >
            All
          </Badge>
          {categories?.map((c) => (
            <Badge
              key={c.id}
              variant={selectedCategory === c.id ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => setSelectedCategory(c.id)}
            >
              {c.name}
            </Badge>
          ))}
        </div>

        {/* Menu grid */}
        <ScrollArea className="flex-1">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {menuItems?.map((item) => (
              <Card
                key={item.id}
                className="cursor-pointer hover:shadow-md transition-shadow border hover:border-primary/30"
                onClick={() => addItem.mutate({ id: item.id, name: item.name, price: Number(item.price) })}
              >
                <CardContent className="p-3">
                  <p className="font-medium text-sm truncate">{item.name}</p>
                  <p className="text-primary font-bold text-sm mt-1">{formatPKR(Number(item.price))}</p>
                </CardContent>
              </Card>
            ))}
            {(!menuItems || menuItems.length === 0) && (
              <p className="col-span-full text-center text-muted-foreground py-8 text-sm">
                No menu items found. Admin needs to add items first.
              </p>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Right: Order summary */}
      <Card className="w-full lg:w-96 flex flex-col shrink-0">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-display flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            Order Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 flex flex-col overflow-hidden">
          {/* Payment Status */}
          {order && (
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Payment:</span>
                <Badge 
                  variant={order.payment_status === "paid" ? "default" : order.payment_status === "partial" ? "secondary" : "outline"}
                  className={order.payment_status === "paid" ? "bg-green-100 text-green-700 hover:bg-green-100" : ""}
                >
                  {order.payment_status === "paid" ? "Paid" : order.payment_status === "partial" ? "Partial" : "Pending"}
                </Badge>
              </div>
              {order.amount_paid > 0 && (
                <span className="text-sm text-muted-foreground">
                  Paid: {formatPKR(Number(order.amount_paid))}
                </span>
              )}
            </div>
          )}

          <ScrollArea className="flex-1 -mx-1 px-1">
            {(!orderItems || orderItems.length === 0) ? (
              <p className="text-sm text-muted-foreground text-center py-8">No items added yet</p>
            ) : (
              <div className="space-y-2">
                {orderItems.map((item) => (
                  <div key={item.id} className="flex items-start gap-2 p-2 rounded-md bg-muted/50">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{item.item_name}</p>
                        <ItemStatusBadge status={item.status || "pending"} />
                      </div>
                      <p className="text-xs text-muted-foreground">{formatPKR(Number(item.item_price))} each</p>
                      {item.notes && (
                        <p className="text-xs text-primary mt-0.5 italic">📝 {item.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => { setNoteItemId(item.id); setNoteText(item.notes || ""); }}
                      >
                        <StickyNote className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => updateQuantity.mutate({ id: item.id, quantity: item.quantity - 1 })}
                      >
                        {item.quantity === 1 ? <Trash2 className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                      </Button>
                      <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => updateQuantity.mutate({ id: item.id, quantity: item.quantity + 1 })}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          {/* Note input */}
          {noteItemId && (
            <div className="flex gap-2 mt-2">
              <Input
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="e.g., no spice"
                className="text-sm"
              />
              <Button size="sm" onClick={() => updateNote.mutate({ id: noteItemId, notes: noteText })}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setNoteItemId(null)}>✕</Button>
            </div>
          )}

          <Separator className="my-3" />

          {/* Totals */}
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax ({taxPercent}%)</span>
              <span>{formatPKR(taxAmount)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Discount</span>
              <Input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
                className="w-24 h-7 text-sm text-right"
              />
            </div>
            <Separator className="my-2" />
            <div className="flex justify-between font-bold text-base">
              <span>Total</span>
              <span className="text-primary">{formatPKR(total)}</span>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <Button className="flex-1" onClick={() => setShowBill(true)} disabled={!orderItems?.length}>
              <Receipt className="w-4 h-4 mr-2" />
              Bill
            </Button>
            <Button 
              variant="secondary" 
              className="flex-1" 
              onClick={() => setShowPaymentDialog(true)} 
              disabled={!orderItems?.length}
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Pay
            </Button>
            <Button 
              variant="destructive" 
              className="flex-1" 
              onClick={() => completeOrder.mutate()} 
              disabled={!orderItems?.length || order?.payment_status !== "paid"}
            >
              Complete
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Payment Dialog */}
      {showPaymentDialog && order && (
        <PaymentDialog
          orderId={orderId!}
          total={total}
          amountPaid={Number(order.amount_paid || 0)}
          onClose={() => setShowPaymentDialog(false)}
          onComplete={() => {
            setShowPaymentDialog(false);
            completeOrder.mutate();
          }}
        />
      )}
    </div>
  );
}

function ItemStatusBadge({ status }: { status: string }) {
  const getStatusConfig = (s: string) => {
    switch (s) {
      case "pending":
        return { icon: Clock, color: "bg-yellow-100 text-yellow-700", label: "Pending" };
      case "preparing":
        return { icon: ChefHat, color: "bg-blue-100 text-blue-700", label: "Preparing" };
      case "ready":
        return { icon: CheckCircle, color: "bg-green-100 text-green-700", label: "Ready" };
      case "served":
        return { icon: Utensils, color: "bg-gray-100 text-gray-700", label: "Served" };
      default:
        return { icon: Clock, color: "bg-yellow-100 text-yellow-700", label: "Pending" };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <Badge variant="outline" className={`${config.color} text-xs px-1.5 py-0`}>
      <Icon className="w-3 h-3 mr-1" />
      {config.label}
    </Badge>
  );
}
