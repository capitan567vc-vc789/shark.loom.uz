import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const encoder = new TextEncoder();
const allowedOrigin = Deno.env.get("SITE_ORIGIN") || "";
const corsHeaders = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

function jsonResponse(body: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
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

function normalizeSizes(value: unknown): string[] {
  let sizes: unknown[] = [];
  if (Array.isArray(value)) {
    sizes = value;
  } else if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      sizes = Array.isArray(parsed) ? parsed : value.split(",");
    } catch {
      sizes = value.split(",");
    }
  }
  return sizes.flatMap(function (size) {
    const text = String(size).trim();
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return parsed.map(function (item) {
          return String(item).trim().replace(/^["']+|["']+$/g, "").trim();
        }).filter(Boolean);
      }
    } catch {
      // Product sizes are also commonly stored as plain strings.
    }
    return text.replace(/^["']+|["']+$/g, "").trim();
  }).filter(Boolean);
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
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const origin = request.headers.get("origin") || "";
  if (!allowedOrigin || origin !== allowedOrigin) {
    return jsonResponse({ error: "Origin is not allowed" }, 403);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const configuredChatId = Deno.env.get("TELEGRAM_CHAT_ID");
  const rateLimitSecret = Deno.env.get("RATE_LIMIT_SECRET");
  if (!supabaseUrl || !serviceRoleKey || !botToken || !configuredChatId || !rateLimitSecret) {
    console.error("Required Edge Function secrets are missing.");
    return jsonResponse({ error: "Order service is not configured" }, 503);
  }

  let payload: {
    name?: unknown;
    phone?: unknown;
    chat_id?: unknown;
    items?: unknown;
  };
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const phoneDigits = typeof payload.phone === "string" ? payload.phone.replace(/\D/g, "") : "";
  if (name.length < 2 || name.length > 100 || !/^998\d{9}$/.test(phoneDigits)) {
    return jsonResponse({ error: "Name or phone is invalid" }, 400);
  }
  if (payload.chat_id !== configuredChatId) {
    return jsonResponse({ error: "Chat configuration does not match" }, 400);
  }
  if (!Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > 10) {
    return jsonResponse({ error: "Order item count is invalid" }, 400);
  }

  const items = payload.items as Array<{ product_id?: unknown; size?: unknown }>;
  const seenIds = new Set<string>();
  for (const item of items) {
    if (
      typeof item.product_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.product_id) ||
      typeof item.size !== "string" ||
      item.size.length < 1 ||
      item.size.length > 24 ||
      seenIds.has(item.product_id)
    ) {
      return jsonResponse({ error: "Order item is invalid" }, 400);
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
    return jsonResponse({ error: "Order service could not validate the request" }, 500);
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
    return jsonResponse({ error: "Order service could not validate the request" }, 500);
  }
  if (!permitted) {
    return jsonResponse({ error: "Too many orders. Try again shortly." }, 429);
  }

  const ids = items.map(function (item) { return item.product_id as string; });
  const { data: products, error: productsError } = await adminClient
    .from("products")
    .select("id,name,price,sizes")
    .in("id", ids);
  if (productsError) {
    console.error("Could not load products for order:", productsError.message);
    return jsonResponse({ error: "Could not verify order products" }, 500);
  }
  if (!products || products.length !== items.length) {
    return jsonResponse({ error: "One or more products are unavailable" }, 400);
  }

  const productById = new Map(products.map(function (product) { return [product.id, product]; }));
  const verifiedItems = [];
  for (const item of items) {
    const product = productById.get(item.product_id as string);
    const productSizes = normalizeSizes(product?.sizes);
    const hasSelectableSizes = productSizes.some(function (size) {
      return size.toLocaleLowerCase() !== "standart";
    });
    const sizeIsAvailable = hasSelectableSizes
      ? productSizes.includes(item.size as string)
      : item.size === "Standart";
    if (!product || !sizeIsAvailable) {
      return jsonResponse({ error: "Selected product size is unavailable" }, 400);
    }
    const price = Number(product.price);
    if (!Number.isSafeInteger(price) || price < 1) {
      console.error("Invalid product price in database:", product.id);
      return jsonResponse({ error: "Product price is invalid" }, 500);
    }
    verifiedItems.push({ name: String(product.name), size: item.size as string, price });
  }

  const total = verifiedItems.reduce(function (sum, item) { return sum + item.price; }, 0);
  const orderLines = verifiedItems.map(function (item) {
    return "• <b>" + escapeHtml(item.name) + "</b> — razmer: <b>" +
      escapeHtml(item.size) + "</b> — " + formatPrice(item.price);
  }).join("\n");
  const phone = "+" + phoneDigits;
  const message = "🛍 <b>SHARKLOOM — YANGI BUYURTMA!</b>\n\n" +
    "👤 <b>Mijoz:</b> " + escapeHtml(name) + "\n" +
    "📞 <b>Telefon:</b> <a href=\"tel:" + phone + "\">" + phone + "</a>\n\n" +
    "<b>Buyurtma:</b>\n" + orderLines + "\n\n" +
    "💰 <b>Jami:</b> " + formatPrice(total);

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
      return jsonResponse({ error: errorMessage }, 502);
    }
  } catch (error) {
    console.error("Telegram order delivery failed:", error);
    const errorMessage = error instanceof Error ? error.message : "Could not send order to Telegram";
    return jsonResponse({ error: errorMessage }, 502);
  }

  return jsonResponse({ ok: true }, 200);
});
