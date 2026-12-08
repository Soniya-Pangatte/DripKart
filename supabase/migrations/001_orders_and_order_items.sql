-- DripKart Phase 4: Orders & Order Items Schema + Secure COD Order RPC
-- Apply this migration safely via the Supabase SQL Editor or Supabase CLI (`supabase db push`).
-- Do not run destructive commands against production tables.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Orders table
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_number text NOT NULL UNIQUE,
  idempotency_key text NOT NULL,
  customer_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  shipping_address jsonb NOT NULL,
  subtotal numeric(12, 2) NOT NULL CHECK (subtotal >= 0),
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  payment_method text NOT NULL CHECK (payment_method IN ('cod')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  order_status text NOT NULL DEFAULT 'placed' CHECK (order_status IN ('placed', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orders_user_idempotency_unique UNIQUE (user_id, idempotency_key)
);

-- 2. Order Items table (preserves product snapshot at time of purchase)
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  product_name text NOT NULL,
  product_image text,
  selected_size text,
  selected_color text,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
  subtotal numeric(12, 2) NOT NULL CHECK (subtotal >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Indexes
CREATE INDEX IF NOT EXISTS idx_orders_user_created
  ON public.orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON public.order_items (order_id);

-- 4. Row Level Security
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own orders" ON public.orders;
CREATE POLICY "Users can view own orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own order items" ON public.order_items;
CREATE POLICY "Users can view own order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE o.id = order_items.order_id
        AND o.user_id = auth.uid()
    )
  );

-- Note: No direct client INSERT, UPDATE, or DELETE policies are granted on orders or order_items.
-- Clients must create orders exclusively through create_cod_order(), which verifies product prices server-side.

-- 5. Atomic Server-Side COD Order Creation Function
CREATE OR REPLACE FUNCTION public.create_cod_order(
  p_customer_name text,
  p_email text,
  p_phone text,
  p_shipping_address jsonb,
  p_payment_method text,
  p_items jsonb,
  p_idempotency_key text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_existing_order public.orders%ROWTYPE;
  v_existing_items jsonb;
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(12, 2) := 0;
  v_item jsonb;
  v_product jsonb;
  v_product_id text;
  v_qty integer;
  v_unit_price numeric(12, 2);
  v_item_subtotal numeric(12, 2);
  v_created_order public.orders%ROWTYPE;
  v_created_items jsonb;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place an order.';
  END IF;

  IF p_payment_method IS DISTINCT FROM 'cod' THEN
    RAISE EXCEPTION 'Unsupported payment method. Only Cash on Delivery (cod) is currently enabled.';
  END IF;

  IF p_idempotency_key IS NULL OR btrim(p_idempotency_key) = '' THEN
    RAISE EXCEPTION 'Missing order idempotency key.';
  END IF;

  IF p_customer_name IS NULL OR btrim(p_customer_name) = '' THEN
    RAISE EXCEPTION 'Customer name is required.';
  END IF;

  IF p_email IS NULL OR btrim(p_email) = '' THEN
    RAISE EXCEPTION 'Email address is required.';
  END IF;

  IF p_phone IS NULL OR btrim(p_phone) = '' THEN
    RAISE EXCEPTION 'Phone number is required.';
  END IF;

  IF p_shipping_address IS NULL OR jsonb_typeof(p_shipping_address) <> 'object' THEN
    RAISE EXCEPTION 'Valid shipping address is required.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty.';
  END IF;

  -- Return existing order if this idempotency key was already processed for this user
  SELECT * INTO v_existing_order
  FROM public.orders
  WHERE user_id = v_user_id
    AND idempotency_key = p_idempotency_key
  LIMIT 1;

  IF FOUND THEN
    SELECT COALESCE(jsonb_agg(to_jsonb(oi)), '[]'::jsonb)
    INTO v_existing_items
    FROM public.order_items oi
    WHERE oi.order_id = v_existing_order.id;

    RETURN jsonb_build_object(
      'order', to_jsonb(v_existing_order),
      'items', v_existing_items
    );
  END IF;

  -- Validate every item against trusted public.products data
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := btrim(COALESCE(v_item->>'product_id', ''));
    v_qty := COALESCE((v_item->>'quantity')::integer, 0);

    IF v_product_id = '' OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid product or quantity in cart.';
    END IF;

    SELECT to_jsonb(p)
    INTO v_product
    FROM public.products p
    WHERE p.id::text = v_product_id
    LIMIT 1;

    IF v_product IS NULL THEN
      RAISE EXCEPTION 'Product (%) is no longer available.', v_product_id;
    END IF;

    IF (v_product ? 'in_stock') AND LOWER(COALESCE(v_product->>'in_stock', 'true')) = 'false' THEN
      RAISE EXCEPTION 'Product "%" is currently out of stock.', COALESCE(v_product->>'name', v_product_id);
    END IF;

    IF (v_product ? 'stock') AND (v_product->>'stock') IS NOT NULL AND (v_product->>'stock')::integer < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for product "%".', COALESCE(v_product->>'name', v_product_id);
    END IF;

    v_unit_price := ROUND(COALESCE((v_product->>'price')::numeric, 0), 2);
    IF v_unit_price < 0 THEN
      RAISE EXCEPTION 'Invalid price configured for product "%".', COALESCE(v_product->>'name', v_product_id);
    END IF;

    v_subtotal := v_subtotal + ROUND(v_unit_price * v_qty, 2);
  END LOOP;

  v_order_number := 'DK-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    user_id,
    order_number,
    idempotency_key,
    customer_name,
    email,
    phone,
    shipping_address,
    subtotal,
    total_amount,
    payment_method,
    payment_status,
    order_status
  )
  VALUES (
    v_user_id,
    v_order_number,
    p_idempotency_key,
    btrim(p_customer_name),
    btrim(p_email),
    btrim(p_phone),
    p_shipping_address,
    v_subtotal,
    v_subtotal,
    'cod',
    'pending',
    'placed'
  )
  RETURNING * INTO v_created_order;

  v_order_id := v_created_order.id;

  -- Insert order item snapshots using trusted product data
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := btrim(COALESCE(v_item->>'product_id', ''));
    v_qty := (v_item->>'quantity')::integer;

    SELECT to_jsonb(p)
    INTO v_product
    FROM public.products p
    WHERE p.id::text = v_product_id
    LIMIT 1;

    v_unit_price := ROUND(COALESCE((v_product->>'price')::numeric, 0), 2);
    v_item_subtotal := ROUND(v_unit_price * v_qty, 2);

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      product_image,
      selected_size,
      selected_color,
      quantity,
      unit_price,
      subtotal
    )
    VALUES (
      v_order_id,
      v_product_id,
      COALESCE(v_product->>'name', 'Product'),
      v_product->>'image',
      NULLIF(btrim(COALESCE(v_item->>'selected_size', '')), ''),
      NULLIF(btrim(COALESCE(v_item->>'selected_color', '')), ''),
      v_qty,
      v_unit_price,
      v_item_subtotal
    );
  END LOOP;

  SELECT COALESCE(jsonb_agg(to_jsonb(oi)), '[]'::jsonb)
  INTO v_created_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order_id;

  RETURN jsonb_build_object(
    'order', to_jsonb(v_created_order),
    'items', v_created_items
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_cod_order(text, text, text, jsonb, text, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_cod_order(text, text, text, jsonb, text, jsonb, text) TO authenticated;
