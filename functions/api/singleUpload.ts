import { Env } from "./uploadModel";

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		try {
            const url = new URL(request.url);
            const fileName = url.searchParams.get("fileName") || "unamed_model.glb";

            const safeName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
            const uniqueFileName = `${Date.now()}_${safeName}`;

            const fileBody = await request.arrayBuffer();

			const object = await env.R2_MODELS_BUCKET.put(uniqueFileName, fileBody, {
				httpMetadata: {
					contentType: "model/gltf-binary",
				},
			});

			if (object === null) {
				return new Response("Precondition failed or upload returned null", {
					status: 412,
				});
			}


            const publicUrl = env.R2_MODELS_BUCKET + `/${uniqueFileName}`;
			return new Response(JSON.stringify({ url: publicUrl }), {
            headers: { "Content-Type": "application/json" },
        });
		} catch (err) {
			return new Response(`Upload failed: ${err}`, { status: 500 });
		}
	},
} satisfies ExportedHandler<Env>;