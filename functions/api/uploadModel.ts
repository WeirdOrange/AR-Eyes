export interface Env {
    R2_MODELS_BUCKET: R2Bucket;
    R2_PUBLIC_DOMAIN: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
    try {
        const { request, env } = context;
        
        console.log("Available environment bindings:", Object.keys(env));
        if (!env.R2_MODELS_BUCKET) {
            throw new Error("CRITICAL: Cloudflare did not inject the R2 binding!");
        }

        const url = new URL(request.url);
        const fileName = url.searchParams.get("fileName") || "unnamed_model.glb";

        const safeName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
        const uniqueFileName = `${Date.now()}_${safeName}`;

        const fileBody = await request.arrayBuffer();
        
        await env.R2_MODELS_BUCKET.put(uniqueFileName, fileBody, {
            httpMetadata: {
                contentType: fileName.endsWith('.glb') ? "model/gltf-binary" : "model/gltf",
            },
        });

        // const R2_PUBLIC_DOMAIN = env.R2_MODELS_BUCKET;
        const publicUrl = `${env.R2_PUBLIC_DOMAIN}/${uniqueFileName}`;

        return new Response(JSON.stringify({ success: true, url: publicUrl }), {
            headers: { "Content-Type": "application/json" },
        });

    } catch (error: any) {
        console.error("Function crashed:", error); 
        return new Response(JSON.stringify({ 
            success: false, 
            error: error.message 
        }), { 
            status: 500,
            headers: { "Content-Type": "application/json" }
        });
    }
}