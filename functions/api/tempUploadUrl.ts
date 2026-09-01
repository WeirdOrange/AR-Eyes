import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { PagesFunction } from '@cloudflare/workers-types';

export interface Env {
    R2_ACCESS_KEY_ID: string;
    R2_SECRET_ACCESS_KEY: string;
    R2_BUCKET_NAME: string;
    R2_ENDPOINT_URL: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
    try {
        const { request, env } = context;
        const body = await request.json<{ fileName: string; userId: string }>();

        const s3Client = new S3Client({
            region: "auto",
            endpoint: env.R2_ENDPOINT_URL,
            credentials: {
                accessKeyId: env.R2_ACCESS_KEY_ID,
                secretAccessKey: env.R2_SECRET_ACCESS_KEY,
            },
        });

        const r2Path = `${body.userId}/${body.fileName}`;
        const command = new PutObjectCommand({
            Bucket: env.R2_BUCKET_NAME,
            Key: r2Path,
            ContentType: "model/gltf-binary",
        });

        const signedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });

        return new Response(JSON.stringify({ uploadUrl: signedUrl, r2path: r2Path }), {
            headers: { "Content-Type": "application/json" },
        });

    } catch (error) {
        return new Response(JSON.stringify({ error: "Failed to generate URL" }), { status: 500 });
    }
}