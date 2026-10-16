export interface Env {
    R2_MODELS_BUCKET: R2Bucket;
}

export const onRequestDelete: PagesFunction<Env> = async (context) => {
    try {
        const { request, env } = context;

        const { keys } = await request.json() as { keys: string[] };

        if (!keys || !Array.isArray(keys) || keys.length === 0) {
            return new Response(JSON.stringify({error: "No keys provided"}), {status: 400});
        }

        await Promise.all(keys.map(key => env.R2_MODELS_BUCKET.delete(key)));

        return new Response(JSON.stringify({success: true}), {
            headers: {"Content-Type": "application/json"},
        })

    } catch (error: any) {
        console.error("Deletion crashed: ", error);
        return new Response(JSON.stringify({success: false, error: error.message}), {
            status: 500,
            headers: {"Content-Type": "application/json"}
        })
    }
}