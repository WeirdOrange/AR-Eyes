import { S3Client } from "@aws-sdk/client-s3";

export const s3 = new S3Client({
    region: 'auto',
    endpoint: import.meta.env.VITE_R2_ACCOUNT_ID,
    forcePathStyle: true,
    credentials: {
        accessKeyId: import.meta.env.VITE_R2_ACCESS_KEY || '',
        secretAccessKey: import.meta.env.VITE_R2_SECRET_KEY || '',
    }
})