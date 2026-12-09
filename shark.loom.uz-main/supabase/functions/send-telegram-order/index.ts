import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const encoder = new TextEncoder();
const configuredOrigins = (Deno.env.get("SITE_ORIGIN") || "")
  .split(",")
  .map(function (origin) { return origin.trim(); })
  .filter(Boolean);
const allowedOrigins = new Set([
  ...configuredOrigins,
  "https://sharkloom.uz",
  "https://www.sharkloom.uz",
  "http://127.0.0.1:5500",
  "http://localhost:5500",
  "http://127.0.0.1:8081",
  "http://localhost:8081"
]);
const publicSiteOrigin = "https://sharkloom.uz";

function corsHeadersForOrigin(origin: string) {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  };
  if (allowedOrigins.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function jsonResponse(body: Record<string, unknown>, status: number, origin: string) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeadersForOrigin(origin), "Content-Type": "application/json" }
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, function (character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character] || character;
  });
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("uz-UZ")
    .format(price)
    .replace(/[\u00a0\u202f]/g, " ") + " so'm";
}

function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function getProductSizeOptions(category: unknown, subcategory: unknown): string[] {
  const categoryName = typeof category === "string" ? category : "";
  const subcategoryName = typeof subcategory === "string" ? subcategory : "";
  if (categoryName === "Kiyimlar" && subcategoryName === "Bolalar kiyimi") {
    return ["2Y", "4Y", "6Y", "8Y", "10Y", "12Y", "14Y"];
  }
  if (
    categoryName === "Kiyimlar" ||
    categoryName === "Erkaklar" ||
    categoryName === "Ayollar" ||
    (categoryName === "Sport" && subcategoryName === "Sport kiyimlari")
  ) {
    return ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
  }
  if (categoryName === "Poyabzal") {
    const firstSize = subcategoryName === "Bolalar poyabzali" ? 26 : 36;
    const lastSize = subcategoryName === "Bolalar poyabzali" ? 35 : 46;
    const sizes: string[] = [];
    for (let size = firstSize; size <= lastSize; size += 1) sizes.push(String(size));
    return sizes;
  }
  return [];
}

async function hashIp(ip: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(ip));
  return Array.from(new Uint8Array(signature))
    .map(function (byte) { return byte.toString(16).padStart(2, "0"); })
    .join("");
}

Deno.serve(async function (request) {
  const origin = request.headers.get("origin") || "";
  const respond = function (body: Record<string, unknown>, status: number) {
    return jsonResponse(body, status, origin);
  };

  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeadersForOrigin(origin) });
  }
  if (request.method !== "POST") {
    return respond({ error: "Method not allowed" }, 405);
  }

  if (!allowedOrigins.has(origin)) {
    return respond({ error: "Origin is not allowed" }, 403);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const configuredChatId = Deno.env.get("TELEGRAM_CHAT_ID");
  const rateLimitSecret = Deno.env.get("RATE_LIMIT_SECRET");
  if (!supabaseUrl || !serviceRoleKey || !botToken || !configuredChatId || !rateLimitSecret) {
    console.error("Required Edge Function secrets are missing.");
    return respond({ error: "Order service is not configured" }, 503);
  }

  let requestBody: unknown;
  try {
    requestBody = await request.json();
  } catch {
    return respond({ error: "Invalid JSON" }, 400);
  }
  if (!requestBody || typeof requestBody !== "object" || Array.isArray(requestBody)) {
    return respond({ error: "Invalid order payload" }, 400);
  }
  const payload = requestBody as {
    request_id?: unknown;
    name?: unknown;
    phone?: unknown;
    latitude?: unknown;
    longitude?: unknown;
    address?: unknown;
    note?: unknown;
    items?: unknown;
  };

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const rawPhone = typeof payload.phone === "string" ? payload.phone.trim() : "";
  const phoneDigits = rawPhone.replace(/\D/g, "");
  const phone = rawPhone.startsWith("+")
    ? "+" + phoneDigits
    : phoneDigits.length === 9
    ? "+998" + phoneDigits
    : phoneDigits.startsWith("998") && phoneDigits.length === 12
    ? "+" + phoneDigits
    : "";
  const latitude = typeof payload.latitude === "number" ? payload.latitude : NaN;
  const longitude = typeof payload.longitude === "number" ? payload.longitude : NaN;
  const manualAddress = typeof payload.address === "string" ? payload.address.trim() : "";
  const address = manualAddress
    ? manualAddress
    : (Number.isFinite(latitude) && Number.isFinite(longitude)
    ? "Koordinatalar: " + latitude.toFixed(6) + ", " + longitude.toFixed(6)
    : "");
  const note = typeof payload.note === "string" ? payload.note.trim() : "";
  const requestId = typeof payload.request_id === "string" ? payload.request_id : "";
  if (
    name.length < 2 || name.length > 100 ||
    !/^\+[1-9]\d{6,14}$/.test(phone) ||
    address.length < 5 || address.length > 500 ||
    (Number.isFinite(latitude) && (latitude < -90 || latitude > 90)) ||
    (Number.isFinite(longitude) && (longitude < -180 || longitude > 180)) ||
    (Number.isFinite(latitude) !== Number.isFinite(longitude)) ||
    note.length > 1000
  ) {
    return respond({ error: "Name, phone, location, or note is invalid" }, 400);
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) {
    return respond({ error: "Order request id is invalid" }, 400);
  }
  if (!Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > 20) {
    return respond({ error: "Order item count is invalid" }, 400);
  }

  const items = payload.items as Array<{
    product_id?: unknown;
    size?: unknown;
    quantity?: unknown;
  }>;
  const seenIds = new Set<string>();
  for (const item of items) {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item) ||
      typeof item.product_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.product_id) ||
      typeof item.size !== "string" ||
      item.size.length < 1 ||
      item.size.length > 24 ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99 ||
      seenIds.has(item.product_id)
    ) {
      return respond({ error: "Order item is invalid" }, 400);
    }
    seenIds.add(item.product_id);
  }

  const forwardedIp = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  const clientIp = forwardedIp || request.headers.get("cf-connecting-ip") || "unknown";
  let ipHash: string;
  try {
    ipHash = await hashIp(clientIp, rateLimitSecret);
  } catch (error) {
    console.error("Could not hash order client address:", error);
    return respond({ error: "Order service could not validate the request" }, 500);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: permitted, error: rateError } = await adminClient.rpc("consume_order_rate_limit", {
    p_ip_hash: ipHash,
    p_limit: 5,
    p_window_seconds: 60
  });
  if (rateError) {
    console.error("Order rate limit check failed:", rateError.message);
    return respond({ error: "Order service could not validate the request" }, 500);
  }
  if (!permitted) {
    return respond({ error: "Too many orders. Try again shortly." }, 429);
  }

  const ids = items.map(function (item) { return item.product_id as string; });
  let { data: products, error: productsError } = await adminClient
    .from("products")
    .select("id,name,price,sizes,image_url,category,subcategory")
    .in("id", ids);
  if (productsError && productsError.code === "42703") {
    const legacyResult = await adminClient
      .from("products")
      .select("id,name,price,sizes,image_url,category")
      .in("id", ids);
    products = legacyResult.data;
    productsError = legacyResult.error;
  }
  if (productsError) {
    console.error("Could not load products for order:", productsError.message);
    return respond({ error: "Could not verify order products" }, 500);
  }
  if (!products || products.length !== items.length) {
    return respond({ error: "One or more products are unavailable" }, 400);
  }

  const productById = new Map(products.map(function (product) {
    return [product.id, product] as const;
  }));
  const verifiedItems = [];
  for (const item of items) {
    const product = productById.get(item.product_id as string);
    const productSizes = getProductSizeOptions(product?.category, product?.subcategory);
    const hasSelectableSizes = productSizes.length > 0;
    const sizeIsAvailable = hasSelectableSizes
      ? productSizes.includes(item.size as string)
      : item.size === "Standart";
    if (!product || !sizeIsAvailable) {
      return respond({ error: "Selected product size is unavailable" }, 400);
    }
    const price = Number(product.price);
    if (!Number.isSafeInteger(price) || price < 1) {
      console.error("Invalid product price in database:", product.id);
      return respond({ error: "Product price is invalid" }, 500);
    }
    verifiedItems.push({
      product_id: item.product_id as string,
      product_name: String(product.name),
      product_image_url: safeHttpsUrl(product.image_url),
      size: item.size as string,
      quantity: item.quantity as number,
      unit_price: price
    });
  }

  const requestedTotal = verifiedItems.reduce(function (sum, item) {
    return sum + item.unit_price * item.quantity;
  }, 0);
  if (!Number.isSafeInteger(requestedTotal) || requestedTotal <= 0) {
    return respond({ error: "Order total is invalid" }, 400);
  }

  const { data: createdOrderRows, error: createOrderError } = await adminClient.rpc("create_guest_order", {
    p_request_id: requestId,
    p_customer_name: name,
    p_phone: phone,
    p_address: address,
    p_latitude: Number.isFinite(latitude) ? latitude : null,
    p_longitude: Number.isFinite(longitude) ? longitude : null,
    p_note: note,
    p_items: verifiedItems
  });
  if (createOrderError) {
    console.error("Guest order could not be saved:", createOrderError.message);
    return respond({ error: "Could not save order" }, 500);
  }
  const createdOrder = Array.isArray(createdOrderRows) ? createdOrderRows[0] : null;
  if (
    !createdOrder ||
    typeof createdOrder.order_id !== "string" ||
    typeof createdOrder.order_number !== "string" ||
    typeof createdOrder.created !== "boolean"
  ) {
    console.error("Guest order RPC returned an invalid response.");
    return respond({ error: "Order service returned an invalid response" }, 500);
  }

  const { data: order, error: orderReadError } = await adminClient
    .from("orders")
    .select("id,order_number,customer_name,phone,address,latitude,longitude,note,total,status,created_at,notification_sent_at")
    .eq("id", createdOrder.order_id)
    .single();
  if (orderReadError || !order) {
    console.error("Saved guest order could not be loaded:", orderReadError?.message || "Order was not found");
    return respond({ error: "Could not load saved order" }, 500);
  }

  const { data: orderItems, error: orderItemsError } = await adminClient
    .from("order_items")
    .select("product_id,product_name,product_image_url,quantity,size,unit_price,line_total")
    .eq("order_id", order.id);
  if (orderItemsError || !orderItems || orderItems.length === 0) {
    console.error("Saved guest order items could not be loaded:", orderItemsError?.message || "No order items");
    return respond({ error: "Could not load saved order items" }, 500);
  }

  if (!createdOrder.created) {
    const savedItemSignatures = orderItems.map(function (item) {
      return JSON.stringify([
        item.product_name,
        item.quantity,
        item.size,
        Number(item.unit_price)
      ]);
    }).sort();
    const requestedItemSignatures = verifiedItems.map(function (item) {
      return JSON.stringify([
        item.product_name,
        item.quantity,
        item.size,
        item.unit_price
      ]);
    }).sort();
    const sameItems = JSON.stringify(savedItemSignatures) === JSON.stringify(requestedItemSignatures);
    if (
      order.customer_name !== name ||
      order.phone !== phone ||
      order.address !== address ||
      (Number.isFinite(latitude) ? Number(order.latitude) !== latitude : order.latitude !== null) ||
      (Number.isFinite(longitude) ? Number(order.longitude) !== longitude : order.longitude !== null) ||
      order.note !== note ||
      !sameItems
    ) {
      return respond({ error: "Order request id was already used for a different order" }, 409);
    }
  }

  if (order.notification_sent_at) {
    return respond({ ok: true, order_number: order.order_number }, 200);
  }

  const orderDate = new Intl.DateTimeFormat("uz-UZ", {
    timeZone: "Asia/Tashkent",
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(order.created_at));
  const hasCoordinates = order.latitude !== null && order.longitude !== null;
  const mapUrl = hasCoordinates
    ? "https://www.google.com/maps?q=" +
      encodeURIComponent(String(order.latitude)) + "," +
      encodeURIComponent(String(order.longitude))
    : "";
  const orderLines = orderItems.map(function (item) {
    const imageUrl = safeHttpsUrl(item.product_image_url);
    const productLink = imageUrl
      ? "<a href=\"" + escapeHtml(imageUrl) + "\">Rasm</a>"
      : item.product_id
        ? "<a href=\"" + escapeHtml(new URL("/#product=" + encodeURIComponent(item.product_id), publicSiteOrigin).toString()) + "\">Mahsulot</a>"
        : "";
    return "• <b>" + escapeHtml(item.product_name) + "</b> × <b>" + item.quantity +
      (item.size === "Standart" ? "</b> — " : "</b> — variant: <b>" + escapeHtml(item.size) + "</b> — ") +
      formatPrice(Number(item.unit_price)) + " / dona — jami " +
      formatPrice(Number(item.line_total)) + (productLink ? " · " + productLink : "");
  }).join("\n");
  const message = "🛍 <b>SHARKLOOM — YANGI BUYURTMA!</b>\n\n" +
    "🧾 <b>Buyurtma:</b> " + escapeHtml(order.order_number) + "\n" +
    "🗓 <b>Sana:</b> " + escapeHtml(orderDate) + "\n" +
    "👤 <b>Mijoz:</b> " + escapeHtml(order.customer_name) + "\n" +
    "📞 <b>Telefon:</b> <a href=\"tel:" + escapeHtml(order.phone) + "\">" +
    escapeHtml(order.phone) + "</a>\n" +
    "📍 <b>Lokatsiya:</b> " + (hasCoordinates
      ? escapeHtml(Number(order.latitude).toFixed(6)) + ", " + escapeHtml(Number(order.longitude).toFixed(6))
      : escapeHtml(order.address)) + "\n" +
    (hasCoordinates ? "🗺 <a href=\"" + escapeHtml(mapUrl) + "\">Google Maps'da ochish</a>\n" : "") +
    (order.note ? "📝 <b>Adminga xabar:</b> " + escapeHtml(order.note) + "\n" : "") +
    "\n<b>Mahsulotlar:</b>\n" + orderLines + "\n\n" +
    "💰 <b>Jami:</b> " + formatPrice(Number(order.total)) + "\n" +
    "📦 <b>Status:</b> NEW";

  try {
    const telegramResponse = await fetch("https://api.telegram.org/bot" + botToken + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: configuredChatId,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true
      })
    });
    const telegramResult = await telegramResponse.json();
    if (!telegramResponse.ok || telegramResult.ok !== true) {
      const errorMessage = typeof telegramResult.description === "string"
        ? telegramResult.description
        : "Telegram returned HTTP " + telegramResponse.status;
      console.error("Telegram rejected the order:", errorMessage);
      return respond({ error: errorMessage }, 502);
    }

    if (hasCoordinates) {
      try {
        const locationResponse = await fetch("https://api.telegram.org/bot" + botToken + "/sendLocation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: configuredChatId,
            latitude: Number(order.latitude),
            longitude: Number(order.longitude)
          })
        });
        const locationResult = await locationResponse.json();
        if (!locationResponse.ok || locationResult.ok !== true) {
          console.error("Telegram order location was not delivered:", locationResult.description || locationResponse.status);
        }
      } catch (locationError) {
        console.error("Telegram order location delivery failed:", locationError);
      }
    }

    const { error: notificationUpdateError } = await adminClient
      .from("orders")
      .update({ notification_sent_at: new Date().toISOString() })
      .eq("id", order.id);
    if (notificationUpdateError) {
      console.error("Telegram was notified but order notification status could not be saved:", notificationUpdateError.message);
      return respond({ error: "Order was sent, but notification status could not be saved" }, 500);
    }
  } catch (error) {
    console.error("Telegram order delivery failed:", error);
    const errorMessage = error instanceof Error ? error.message : "Could not send order to Telegram";
    return respond({ error: errorMessage }, 502);
  }

  return respond({ ok: true, order_number: order.order_number }, 200);
});
