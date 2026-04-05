import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/format";
import { ArrowLeft, Printer, CheckCircle } from "lucide-react";

interface BillPreviewProps {
  tableName: string;
  items: Array<{ item_name: string; item_price: number | string; quantity: number; notes?: string | null }>;
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  discount: number;
  total: number;
  restaurantName: string;
  orderId?: string;
  paymentStatus?: string;
  onBack: () => void;
  onComplete: () => void;
}

export function BillPreview({
  tableName, items, subtotal, taxPercent, taxAmount, discount, total, restaurantName, orderId, paymentStatus, onBack, onComplete,
}: BillPreviewProps) {
  const handlePrint = () => window.print();

  return (
    <div className="min-h-screen bg-background">
      {/* Toolbar - hidden when printing */}
      <div className="print:hidden p-4 border-b flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold">Bill Preview</h1>
        <div className="ml-auto flex gap-2">
          <Button onClick={handlePrint} variant="outline">
            <Printer className="h-4 w-4 mr-2" />
            Print Bill
          </Button>
          {paymentStatus === "paid" ? (
            <Button onClick={onComplete} variant="default">
              <CheckCircle className="h-4 w-4 mr-2" />
              Complete Order
            </Button>
          ) : (
            <Button onClick={onComplete} variant="destructive">
              Complete & Pay
            </Button>
          )}
        </div>
      </div>

      {/* Receipt - printable area */}
      <div className="p-4 md:p-8">
        <div className="receipt-paper max-w-xs mx-auto bg-white p-6 shadow-lg">
          {/* Header */}
          <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-4">
            <h2 className="font-bold text-xl uppercase tracking-wide">{restaurantName}</h2>
            <p className="text-xs text-gray-500 mt-1">Thank you for dining with us!</p>
          </div>

          {/* Order Info */}
          <div className="text-sm mb-4 space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-600">Table:</span>
              <span className="font-medium">{tableName}</span>
            </div>
            {orderId && (
              <div className="flex justify-between">
                <span className="text-gray-600">Order #:</span>
                <span className="font-mono text-xs">{orderId.slice(0, 8).toUpperCase()}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-600">Date:</span>
              <span>{new Date().toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Time:</span>
              <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            {paymentStatus && (
              <div className="flex justify-between">
                <span className="text-gray-600">Payment:</span>
                <span className={`font-medium ${paymentStatus === "paid" ? "text-green-600" : "text-orange-500"}`}>
                  {paymentStatus === "paid" ? "PAID" : "PENDING"}
                </span>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="border-t-2 border-dashed border-gray-300 py-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-1 text-gray-600 font-normal">Item</th>
                  <th className="text-center py-1 text-gray-600 font-normal">Qty</th>
                  <th className="text-right py-1 text-gray-600 font-normal">Price</th>
                  <th className="text-right py-1 text-gray-600 font-normal">Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={i} className="border-b border-gray-100 last:border-0">
                    <td className="py-2 align-top">
                      <div>
                        <span className="font-medium">{item.item_name}</span>
                        {item.notes && (
                          <span className="block text-xs text-gray-500 italic">{item.notes}</span>
                        )}
                      </div>
                    </td>
                    <td className="text-center py-2">{item.quantity}</td>
                    <td className="text-right py-2">{formatPKR(Number(item.item_price))}</td>
                    <td className="text-right py-2 font-medium">
                      {formatPKR(Number(item.item_price) * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="border-t-2 border-dashed border-gray-300 pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span>{formatPKR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Tax ({taxPercent}%)</span>
              <span>{formatPKR(taxAmount)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Discount</span>
                <span>-{formatPKR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold border-t border-gray-300 pt-2 mt-2">
              <span>TOTAL</span>
              <span>{formatPKR(total)}</span>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-8 pt-4 border-t-2 border-dashed border-gray-300">
            <p className="text-xs text-gray-500">We appreciate your business!</p>
            <p className="text-xs text-gray-400 mt-1">Please visit again</p>
            <div className="mt-4">
              <div className="h-12 w-32 mx-auto bg-gray-100 flex items-center justify-center text-xs text-gray-400">
                [BARCODE]
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
