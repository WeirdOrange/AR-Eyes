export interface Env {
    R2_MODELS_BUCKET: R2Bucket;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
    try {
        // Fetch top 1000 items from R2 bucket
        const listed = await context.env.R2_MODELS_BUCKET.list();
        console.log("Listed items:", listed.objects.map(obj => obj.key)); // Log the keys of the listed objects

        const files = listed.objects.map((obj) => {
            return {
                key: obj.key,
                size: obj.size,
                lastModified: obj.uploaded,
            };
        });

        return new Response(JSON.stringify({ success: true, files }), {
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