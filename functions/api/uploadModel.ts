export interface Env {
    R2_MODELS_BUCKET: R2Bucket;
    R2_PUBLIC_DOMAIN: string;
    SUPABASE_ANON_KEY: string;
}

const CONTENT_TYPES: Record<string, string> = {
    glb: "model/gltf-binary",
    gltf: "model/gltf+json",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
};
const MAX_BYTES = 50 * 1024 * 1024;

const json = (body: object, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });
    
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
    const bucket: any = env.R2_MODELS_BUCKET;
    return json({
        host: new URL(request.url).host,
        envKeys: Object.keys(env),
        bucketType: typeof bucket,
        bucketHasPut: typeof bucket?.put,
        publicDomainType: typeof env.R2_PUBLIC_DOMAIN,
    });
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
    console.log("Testing deploy log")
    try {
        if (!env.R2_MODELS_BUCKET) throw new Error("R2 binding missing");
        if (!env.R2_PUBLIC_DOMAIN?.startsWith("http")) {
            throw new Error("R2_PUBLIC_DOMAIN must be set and include https://");
        }
        console.log("R2_MODELS_BUCKET", env.R2_MODELS_BUCKET)
        console.log("R2_PUBLIC_DOMAIN", env.R2_PUBLIC_DOMAIN)
        console.log("SUPABASE_ANON_KEY", env.SUPABASE_ANON_KEY)
        console.log("Starting upload model in page function")

        // Verify the Supabase session
        const token = request.headers.get("Authorization")?.replace("Bearer ", "");
        if (!token) return json({ success: false, error: "Unauthorized" }, 401);
        console.log("finish token")
        const authRes = await fetch(`https://db.weirdorange.me/auth/v1/user`, {
            headers: { Authorization: `Bearer ${token}`, apikey: env.SUPABASE_ANON_KEY },
        });
        if (!authRes.ok) return json({ success: false, error: "Unauthorized" }, 401);
        console.log("finish auth res")

        const fileName = new URL(request.url).searchParams.get("fileName") || "unnamed_model.glb";
        const safeName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
        const ext = safeName.split(".").pop()?.toLowerCase() ?? "";
        const contentType = CONTENT_TYPES[ext];
        if (!contentType) return json({ success: false, error: `Unsupported file type: .${ext}` }, 400);

        const length = Number(request.headers.get("Content-Length") ?? 0);
        if (length > MAX_BYTES) return json({ success: false, error: "File too large" }, 413);

        const key = `${crypto.randomUUID()}_${safeName}`;
        await env.R2_MODELS_BUCKET.put(key, request.body, { httpMetadata: { contentType } });
        console.log("finish bucket entry")

        const base = env.R2_PUBLIC_DOMAIN.replace(/\/+$/, "");
        return json({ success: true, url: `${base}/${key}` });
        
    } catch (error: any) {
        console.error("uploadModel failed:", error);
        return json({ success: false, error: error.message }, 500);
    }
};