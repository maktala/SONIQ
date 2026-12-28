import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) throw new Error("Audio service is not configured.");

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { track_id, action } = await req.json();
    if (!track_id || !["play", "download"].includes(action)) {
      return new Response(JSON.stringify({ error: "Invalid audio request." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: track, error: trackError } = await admin
      .from("tracks")
      .select("id, title, audio_path, price_ugx, status")
      .eq("id", track_id)
      .maybeSingle();

    if (trackError) throw trackError;
    if (!track || track.status !== "published" || !track.audio_path) {
      return new Response(JSON.stringify({ error: "This song is not available." }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let buyerId: string | null = null;
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";

    if (token) {
      const { data: userData } = await admin.auth.getUser(token);
      buyerId = userData?.user?.id || null;
    }

    if (action === "download" && Number(track.price_ugx) > 0) {
      if (!buyerId) {
        return new Response(JSON.stringify({ error: "Sign in and purchase this song before downloading it." }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: purchase, error: purchaseError } = await admin
        .from("purchases")
        .select("id")
        .eq("buyer_id", buyerId)
        .eq("track_id", track.id)
        .eq("payment_status", "paid")
        .limit(1)
        .maybeSingle();

      if (purchaseError) throw purchaseError;
      if (!purchase) {
        return new Response(JSON.stringify({ error: "Payment is required before downloading this song." }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const expiresIn = action === "play" ? 3600 : 120;
    const downloadName = `${String(track.title || "SONIQ song").replace(/[^a-zA-Z0-9 _.-]/g, "").trim() || "SONIQ song"}.mp3`;
    const { data: signed, error: signedError } = await admin.storage
      .from("soniq-audio")
      .createSignedUrl(track.audio_path, expiresIn, action === "download" ? { download: downloadName } : { download: false });

    if (signedError) throw signedError;
    return new Response(JSON.stringify({ signedUrl: signed.signedUrl, expiresIn }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error?.message || "Unable to prepare this audio." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
