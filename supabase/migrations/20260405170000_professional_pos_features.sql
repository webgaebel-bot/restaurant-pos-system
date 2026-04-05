-- Migration: Add professional POS features
-- Created: 2026-04-05

-- Order item status enum for kitchen tracking
CREATE TYPE public.item_status AS ENUM ('pending', 'preparing', 'ready', 'served', 'cancelled');

-- Payment method enum
CREATE TYPE public.payment_method AS ENUM ('cash', 'card', 'mobile_wallet', 'split');

-- Payment status enum
CREATE TYPE public.payment_status AS ENUM ('pending', 'partial', 'paid', 'refunded');

-- Add status tracking to order_items
ALTER TABLE public.order_items ADD COLUMN status public.item_status NOT NULL DEFAULT 'pending';
ALTER TABLE public.order_items ADD COLUMN prepared_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.order_items ADD COLUMN prepared_at TIMESTAMPTZ;

-- Create payments table for detailed payment tracking
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL,
  method public.payment_method NOT NULL DEFAULT 'cash',
  reference_number TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view payments" ON public.payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert payments" ON public.payments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admins can manage payments" ON public.payments FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Add payment tracking to orders
ALTER TABLE public.orders ADD COLUMN payment_status public.payment_status NOT NULL DEFAULT 'pending';
ALTER TABLE public.orders ADD COLUMN amount_paid NUMERIC(10,2) NOT NULL DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN change_amount NUMERIC(10,2) NOT NULL DEFAULT 0;

-- Inventory tracking for menu items
ALTER TABLE public.menu_items ADD COLUMN stock_quantity INTEGER DEFAULT NULL;
ALTER TABLE public.menu_items ADD COLUMN track_stock BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.menu_items ADD COLUMN low_stock_threshold INTEGER DEFAULT 10;

-- Inventory transactions table
CREATE TABLE public.inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id UUID NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  quantity_change INTEGER NOT NULL,
  reason TEXT NOT NULL,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view inventory transactions" ON public.inventory_transactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert inventory transactions" ON public.inventory_transactions FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Admins can manage inventory transactions" ON public.inventory_transactions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Table reservations
CREATE TABLE public.reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_id UUID NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  party_size INTEGER NOT NULL DEFAULT 1,
  reservation_date DATE NOT NULL,
  reservation_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 120,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'confirmed',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view reservations" ON public.reservations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage reservations" ON public.reservations FOR ALL TO authenticated USING (true);

-- Expenses tracking
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view expenses" ON public.expenses FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage expenses" ON public.expenses FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Trigger for reservation updated_at
CREATE TRIGGER update_reservations_updated_at BEFORE UPDATE ON public.reservations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update menu item stock on order
CREATE OR REPLACE FUNCTION public.update_stock_on_order()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  item_record RECORD;
BEGIN
  -- Only process if order is being completed
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    -- Loop through order items that track stock
    FOR item_record IN 
      SELECT oi.item_id, oi.quantity 
      FROM public.order_items oi
      JOIN public.menu_items mi ON oi.item_id = mi.id
      WHERE oi.order_id = NEW.id AND mi.track_stock = true
    LOOP
      -- Decrease stock
      UPDATE public.menu_items 
      SET stock_quantity = GREATEST(0, stock_quantity - item_record.quantity)
      WHERE id = item_record.item_id;
      
      -- Log transaction
      INSERT INTO public.inventory_transactions (menu_item_id, quantity_change, reason, notes, created_by)
      VALUES (item_record.item_id, -item_record.quantity, 'order_sale', 'Order #' || NEW.id, NEW.created_by);
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_order_completed_update_stock
  AFTER UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_stock_on_order();

-- Enable realtime for new tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.reservations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;

-- Add default expense categories to settings
INSERT INTO public.settings (key, value) VALUES ('expense_categories', '["Ingredients","Utilities","Rent","Salaries","Maintenance","Marketing","Other"]');
INSERT INTO public.settings (key, value) VALUES ('kitchen_display_enabled', 'true');
