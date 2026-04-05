import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Plus, Minus, Banknote, CreditCard, Smartphone, Receipt, Printer } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface PaymentDialogProps {
  orderId: string;
  total: number;
  amountPaid: number;
  onClose: () => void;
  onComplete: () => void;
}

export function PaymentDialog({ orderId, total, amountPaid, onClose, onComplete }: PaymentDialogProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const remaining = total - amountPaid;
  
  const [amount, setAmount] = useState(remaining.toString());
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const { data: payments } = useQuery({
    queryKey: ["order-payments", orderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const addPayment = useMutation({
    mutationFn: async () => {
      const paymentAmount = Number(amount);
      if (!paymentAmount || paymentAmount <= 0) throw new Error("Invalid amount");
      
      const { error } = await supabase.from("payments").insert({
        order_id: orderId,
        amount: paymentAmount,
        method: method as any,
        reference_number: reference || null,
        created_by: user?.id,
      });
      
      if (error) throw error;
      
      // Update order payment status
      const newTotalPaid = amountPaid + paymentAmount;
      const paymentStatus = newTotalPaid >= total ? "paid" : "partial";
      
      await supabase
        .from("orders")
        .update({
          payment_status: paymentStatus,
          amount_paid: newTotalPaid,
          change_amount: newTotalPaid > total ? newTotalPaid - total : 0,
        })
        .eq("id", orderId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["order-payments", orderId] });
      queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      queryClient.invalidateQueries({ queryKey: ["order-items", orderId] });
      toast.success("Payment recorded");
      setAmount(remaining.toString());
      setReference("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const completeWithPayment = useMutation({
    mutationFn: async () => {
      setIsProcessing(true);
      // First add the payment if there's remaining amount
      if (remaining > 0) {
        await addPayment.mutateAsync();
      }
      onComplete();
    },
    onSettled: () => setIsProcessing(false),
  });

  const currentTotalPaid = payments?.reduce((sum, p) => sum + Number(p.amount), 0) || amountPaid;
  const currentRemaining = total - currentTotalPaid;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Receipt className="w-5 h-5" />
            Payment
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Summary */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Amount</span>
              <span className="font-bold">{formatPKR(total)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Paid</span>
              <span className="font-medium text-success">{formatPKR(currentTotalPaid)}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-medium">Remaining</span>
              <span className="font-bold text-lg text-primary">{formatPKR(Math.max(0, currentRemaining))}</span>
            </div>
          </div>

          {/* Payment History */}
          {payments && payments.length > 0 && (
            <div className="space-y-2">
              <Label>Payment History</Label>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {payments.map((payment) => (
                  <div key={payment.id} className="flex justify-between items-center text-sm bg-muted/50 p-2 rounded">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">{payment.method}</Badge>
                      {payment.reference_number && (
                        <span className="text-xs text-muted-foreground">Ref: {payment.reference_number}</span>
                      )}
                    </div>
                    <span className="font-medium">{formatPKR(Number(payment.amount))}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add Payment */}
          {currentRemaining > 0 && (
            <>
              <div className="space-y-2">
                <Label>Amount Received</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="text-lg"
                    placeholder="0"
                  />
                  <Button 
                    variant="outline" 
                    onClick={() => setAmount(currentRemaining.toString())}
                    className="whitespace-nowrap"
                  >
                    Exact
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Payment Method</Label>
                <RadioGroup value={method} onValueChange={setMethod} className="grid grid-cols-3 gap-2">
                  <div>
                    <RadioGroupItem value="cash" id="cash" className="peer sr-only" />
                    <Label
                      htmlFor="cash"
                      className="flex flex-col items-center justify-center p-3 border rounded-lg cursor-pointer hover:bg-muted peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5"
                    >
                      <Banknote className="w-5 h-5 mb-1" />
                      <span className="text-xs">Cash</span>
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="card" id="card" className="peer sr-only" />
                    <Label
                      htmlFor="card"
                      className="flex flex-col items-center justify-center p-3 border rounded-lg cursor-pointer hover:bg-muted peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5"
                    >
                      <CreditCard className="w-5 h-5 mb-1" />
                      <span className="text-xs">Card</span>
                    </Label>
                  </div>
                  <div>
                    <RadioGroupItem value="mobile_wallet" id="mobile_wallet" className="peer sr-only" />
                    <Label
                      htmlFor="mobile_wallet"
                      className="flex flex-col items-center justify-center p-3 border rounded-lg cursor-pointer hover:bg-muted peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5"
                    >
                      <Smartphone className="w-5 h-5 mb-1" />
                      <span className="text-xs">Wallet</span>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {(method === "card" || method === "mobile_wallet") && (
                <div className="space-y-2">
                  <Label>Reference Number</Label>
                  <Input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Transaction ID"
                  />
                </div>
              )}

              <Button 
                onClick={() => addPayment.mutate()} 
                disabled={addPayment.isPending || !amount}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Payment
              </Button>
            </>
          )}

          {/* Change Display */}
          {Number(amount) > currentRemaining && currentRemaining > 0 && (
            <div className="bg-green-50 border border-green-200 p-3 rounded-lg">
              <p className="text-center text-green-800">
                Change to give: <span className="font-bold text-lg">{formatPKR(Number(amount) - currentRemaining)}</span>
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Close
            </Button>
            {currentRemaining <= 0 && (
              <Button 
                onClick={() => onComplete()} 
                className="flex-1"
                disabled={isProcessing}
              >
                <Printer className="w-4 h-4 mr-2" />
                Print Receipt
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
