import { supabase } from "./supabaseClient";
import { parsePrice } from "./cartStore.js";
export {
  normalizeIndianPhone,
  validateCheckoutForm,
  formatOrderDate,
  formatShippingAddress,
} from "./orderValidation.js";

export async function verifyCartWithDatabase(cart) {
  if (!Array.isArray(cart) || cart.length === 0) {
    return { items: [], subtotal: 0, total: 0, priceChanged: false };
  }

  const productIds = Array.from(
    new Set(cart.map((item) => item.productId ?? item.id).filter((id) => id !== undefined && id !== null))
  );

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .in("id", productIds);

  if (error) {
    throw new Error(error.message || "Unable to verify product prices.");
  }

  const productMap = new Map((data || []).map((p) => [String(p.id), p]));
  let priceChanged = false;
  const verifiedItems = [];

  for (const item of cart) {
    const pid = String(item.productId ?? item.id);
    const dbProduct = productMap.get(pid);

    if (!dbProduct) {
      throw new Error(`"${item.name}" is no longer available in our catalog.`);
    }

    if (dbProduct.in_stock === false) {
      throw new Error(`"${dbProduct.name}" is currently out of stock.`);
    }

    if (
      typeof dbProduct.stock === "number" &&
      dbProduct.stock < item.qty
    ) {
      throw new Error(
        `Only ${dbProduct.stock} unit(s) of "${dbProduct.name}" are currently in stock.`
      );
    }

    const trustedPrice = parsePrice(dbProduct.price);
    if (trustedPrice !== parsePrice(item.price)) {
      priceChanged = true;
    }

    const itemSubtotal = Math.round(trustedPrice * item.qty * 100) / 100;
    verifiedItems.push({
      ...item,
      productId: dbProduct.id,
      name: dbProduct.name || item.name,
      image: dbProduct.image || item.image,
      price: trustedPrice,
      subtotal: itemSubtotal,
    });
  }

  const subtotal =
    Math.round(
      verifiedItems.reduce((sum, item) => sum + item.subtotal, 0) * 100
    ) / 100;

  return {
    items: verifiedItems,
    subtotal,
    total: subtotal,
    priceChanged,
  };
}

export async function placeCodOrder({
  customerName,
  email,
  phone,
  shippingAddress,
  cartItems,
  idempotencyKey,
}) {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    throw new Error("Your session has expired. Please log in again to place your order.");
  }

  const payloadItems = cartItems.map((item) => ({
    product_id: String(item.productId ?? item.id),
    selected_size: item.size || null,
    selected_color: item.color || null,
    quantity: item.qty,
  }));

  const { data, error } = await supabase.rpc("create_cod_order", {
    p_customer_name: customerName,
    p_email: email,
    p_phone: phone,
    p_shipping_address: shippingAddress,
    p_payment_method: "cod",
    p_items: payloadItems,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    if (/create_cod_order/i.test(error.message) && /could not find|does not exist/i.test(error.message)) {
      throw new Error(
        "Order service is not yet configured in Supabase. Please apply the orders migration SQL (supabase/migrations/001_orders_and_order_items.sql)."
      );
    }
    throw new Error(error.message || "Failed to place order.");
  }

  if (!data?.order?.id) {
    throw new Error("Order confirmation was not returned by the server.");
  }

  return data;
}

export async function fetchUserOrders(userId) {
  if (!userId) return [];

  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to fetch your orders.");
  }

  return data || [];
}

export async function fetchOrderById(orderId, userId) {
  if (!orderId || !userId) return null;

  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", orderId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Unable to load order details.");
  }

  return data || null;
}
