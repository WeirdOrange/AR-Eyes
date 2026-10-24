import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { EditDeps, ModelRow } from "./editService.js";

const env = (name: string): string => {
    const value = process.env[name];
    if (!value) throw new Error(`Missing environment variable ${name}`);
    return value;
};

let s3Client: S3Client | null = null;
const s3 = (): S3Client =>
    (s3Client ??= new S3Client({
        region: "auto",
        endpoint: `https://${env("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId: env("R2_ACCESS_KEY_ID"), secretAccessKey: env("R2_SECRET_ACCESS_KEY") },
    }));

let supabaseClient: SupabaseClient | null = null;
const supabaseAdmin = (): SupabaseClient =>
    (supabaseClient ??= createClient(env("SUPABASE_INTERNAL_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
        auth: { persistSession: false, autoRefreshToken: false },
    }));

// Same rule ModelLibrary.tsx uses to turn a stored URL back into a bucket key. Your keys have no folder
// (the upload function stores `${uuid}_${name}` at the bucket root), so this just drops the leading "/".
const keyOf = (stored: string): string => new URL(stored).pathname.substring(1);

export const editDeps: EditDeps = {
    async verifyUser(token) {
        const { data, error } = await supabaseAdmin().auth.getUser(token);
        if (error || !data.user) throw new Error("invalid token");
        return { id: data.user.id };
    },

    async getModel(id) {
        const { data, error } = await supabaseAdmin().from("models").select("*").eq("id", id).maybeSingle();
        if (error) throw new Error(error.message);
        return (data as ModelRow | null) ?? null;
    },

    async updateModel(id, patch) {
        const { error } = await supabaseAdmin().from("models").update(patch).eq("id", id);
        if (error) throw new Error(error.message);
    },

    async read(stored) {
        const out = await s3().send(new GetObjectCommand({ Bucket: env("R2_BUCKET_NAME"), Key: keyOf(stored) }));
        if (!out.Body) throw new Error("The file is empty or missing in storage.");
        return Buffer.from(await out.Body.transformToByteArray());
    },

    async write({ buffer, contentType, nameHint }) {
        // Same naming as your upload function: `${uuid}_${safeName}` at the bucket root, no prefix.
        // nameHint only contains letters, digits, "-" and ".", the characters your safeName allows.
        const Key = `${randomUUID()}_${nameHint}`;
        await s3().send(new PutObjectCommand({ Bucket: env("R2_BUCKET_NAME"), Key, Body: buffer, ContentType: contentType }));
        return `${env("R2_PUBLIC_DOMAIN").replace(/\/+$/, "")}/${Key}`;
    },

    async remove(stored) {
        await s3().send(new DeleteObjectCommand({ Bucket: env("R2_BUCKET_NAME"), Key: keyOf(stored) }));
    },
};
