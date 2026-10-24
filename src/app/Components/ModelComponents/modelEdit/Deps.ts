import { v4 as uuidv4 } from "uuid";
import { GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import type { CropDeps, ModelRow } from "./CropService.ts";
import { supabase } from "../../../../api/Supabase.ts";
import { s3 } from "../../../../api/r2Connection.ts";
import { Buffer } from "buffer";

const BUCKET = import.meta.env.R2_BUCKET_NAME!;                                  // the bucket behind your R2_MODELS_BUCKET binding
const PUBLIC_BASE = import.meta.env.R2_PUBLIC_DOMAIN!.replace(/\/+$/, "");       // same value as the Pages function's R2_PUBLIC_DOMAIN

const keyOf = (stored: string) => new URL(stored).pathname.substring(1);

export const cropDeps: CropDeps = {
    async verifyUser(token) {
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user) throw new Error("invalid token");
        return { id: data.user.id };
    },
    async getModel(id) {
        const { data } = await supabase.from("models").select("*").eq("id", id).maybeSingle();
        return (data as ModelRow | null) ?? null;
    },
    async updateModel(id, patch) {
        const { error } = await supabase.from("models").update(patch).eq("id", id);
        if (error) throw new Error(error.message);
    },
    async read(stored) {
        const out = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: keyOf(stored) }));
        return Buffer.from(await out.Body!.transformToByteArray());
    },
    async write({ buffer, contentType, nameHint }) {
        const Key = `${uuidv4()}_${nameHint}`;
        await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key, Body: buffer, ContentType: contentType }));
        return `${PUBLIC_BASE}/${Key}`;
    },
    async remove(stored) {
        await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: keyOf(stored) }));
    },
};