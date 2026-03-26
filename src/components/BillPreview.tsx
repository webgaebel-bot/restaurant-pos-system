import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/format";
import { ArrowLeft, Printer } from "lucide-react";

interface BillPreviewProps {
  tableName: string;
  items: Array<{ item_name: string; item_price: number | string; quantity: number; notes?: string | null }>;
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  discount: number;
  total: number;
  restaurantName: string;
  onBack: () => void;
  onComplete: () => void;
}

export function BillPreview({
  tableName, items, subtotal, taxPercent, taxAmount, discount, total, restaurantName, onBack, onComplete,
}: BillPreviewProps) {
  const handlePrint = () => window.print();

  return (
    <div>
      <div className="flex gap-2 mb-4 print:hidden">
        <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft className="h-5 w-5" /></Button>
        <Button onClick={handlePrint}><Printer className="h-4 w-4 mr-2" />Print Bill</Button>
        <Button variant="destructive" onClick={onComplete}>Complete & Close</Button>
      </div>

      <div className="print-area max-w-sm mx-auto bg-card p-6 rounded-lg border">
        <div className="text-center mb-4">
          <h2 className="font-display font-bold text-lg">{restaurantName}</h2>
          <p className="text-xs text-muted-foreground">{tableName} • {new Date().toLocaleString()}</p>
        </div>

        <div className="border-t border-dashed pt-3 space-y-1">
          {items.map((item, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span>
                {item.quantity}x {item.item_name}
                {item.notes && <span className="text-xs text-muted-foreground ml-1">({item.notes})</span>}
              </span>
              <span>{formatPKR(Number(item.item_price) * item.quantity)}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-dashed mt-3 pt-3 space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatPKR(subtotal)}</span></div>
          <div className="flex justify-between"><span>Tax ({taxPercent}%)</span><span>{formatPKR(taxAmount)}</span></div>
          {discount > 0 && (
            <div className="flex justify-between"><span>Discount</span><span>-{formatPKR(discount)}</span></div>
          )}
          <div className="flex justify-between font-bold text-base border-t border-dashed pt-2 mt-2">
            <span>Total</span><span>{formatPKR(total)}</span>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">Thank you for dining with us!</p>
      </div>
    </div>
  );
}
