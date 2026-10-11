import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { createClient } from '@supabase/supabase-js';
import obj2gltf from 'obj2gltf';

import express, { type Request, type Response } from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { optimizePointCloud, rotateMesh } from './CloudCompareWorker';

const app = express();
const PORT = parseInt(process.env.PORT || '4000', 10);

const s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY || '',
        secretAccessKey: process.env.R2_SECRET_KEY || '',
    }
})

const supabaseUrl = process.env.SUPABASE_INTERNAL_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));

app.use('/files', express.static('/var/www/data'));
app.post('/compress', async (req: Request, res: Response) => {
    const { taskId, imageCount } = req.body;
    if (!taskId || typeof imageCount !== 'number') {
        return res.status(400).json({ error: `Missing required field ${taskId}, ${imageCount}`});
    }

    const taskFolder = path.join('/var/www/data', taskId);
    const inputLaz = path.join(taskFolder, 'odm_georeferencing', 'odm_georeferenced_model.laz');
    const outputPly = path.join(taskFolder, 'odm_georeferencing', 'model_compressed.ply');

    if (!fs.existsSync(inputLaz)) {
        return res.status(404).json({ error: `Source file not found at ${inputLaz}` });
    }

    const taskFolder2 = path.join('/var/www/data', taskId);
    let inputObj = path.join(taskFolder2, 'odm_texturing', 'odm_textured_model_geo.obj');
    let inputGlb = path.join(taskFolder2, 'odm_texturing', 'odm_textured_model_geo.glb');
    
    if (!fs.existsSync(inputObj)) {
        inputObj = path.join(taskFolder2, 'odm_texturing', 'odm_textured_model.obj');
    }
    if (!fs.existsSync(inputGlb)) {
        inputGlb = path.join(taskFolder2, 'odm_texturing', 'odm_textured_model.glb');
    }

    const outputObj = path.join(taskFolder2, 'odm_texturing', 'model_rotated.obj');
    const outputGlb = path.join(taskFolder2, 'odm_texturing', 'model_rotated_glb.glb');

    try {
        console.log(`Starting compression for task: ${taskId} (${imageCount} images)`);
        await optimizePointCloud(inputLaz, outputPly, imageCount);
        if (fs.existsSync(inputObj)) {
            await rotateMesh(inputObj, outputObj, 'obj');
        }
        if (fs.existsSync(inputGlb)) {
            await rotateMesh(inputGlb, outputGlb, 'glb');
        }

        return res.json({
            success: true,
            taskId,
            relativeDownloadUrl: `/files/${taskId}/odm_georeferencing/model_compressed.ply`,
            modelDownloadUrl: `/files/${taskId}/odm_texturing/model_rotated.obj`,
            glbModelDownloadUrl: `/files/${taskId}/odm_texturing/model_rotated_glb.glb`
        });
    } catch (error: any) {
        console.error('Compression failed: ', error);
        return res.status(500).json({ error: error.message || 'Optimization failed' });
    }
});

interface SaveModelRequest {
    taskId: string;
    name: string;
    description?: string;
    quality?: string;
    screenshotBase64?: string;
}

app.post('/save-model', async (req: Request<{}, {}, SaveModelRequest>, res: Response) => {
    const { taskId, name, description, quality, screenshotBase64 } = req.body;

    if (!taskId || !name) {
        return res.status(400).json({error: 'Missing required fields: taskId, name'});
    }

    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized: Missing token'});
    const token = authHeader.split(' ')[1];

    const  {data: {user}, error: authError} = await supabase.auth.getUser(token);
    if (authError || !user) return res.status(401).json({ error: 'Unauthorized: Invalid token' });

    const {data: profile} = await supabase.from('profiles')
        .select('account_type')
        .eq('id', user.id)
        .single();
    
    const isPro = profile?.account_type === 'pro';

    const taskDir = path.join('/var/www/data', taskId);
    const publicDomain = process.env.R2_PUBLIC_DOMAIN;
    const baseObjPath = path.join(taskDir, 'odm_texturing/model_rotated.obj');

    try {
        let finalModelPath = baseObjPath;
        let modelExtension = 'obj';
        let contentType = 'text/plain';

        if (!isPro) {
            const glbPath = path.join(taskDir, 'odm_texturing/model_rotated_glb.glb');
            console.log(`Normal User detected. Bypassing conversion for task ${taskId}...`);

            const gltfOptions = {binary: true};
            const glbData = await obj2gltf(baseObjPath, gltfOptions);
            fs.writeFileSync(glbPath, glbData);

            finalModelPath = glbPath;
            modelExtension = 'glb';
            contentType = 'model/gltf-binary';
        } else {
            console.log(`Pro User detected. Bypassing conversion for task ${taskId}...`);
        }

        const filesToUpload = [
            {
                key: `${taskId}/model.ply`,
                localPath: path.join(taskDir, 'odm_georeferencing/model_compressed.ply'),
                contentType: 'application/octet-stream'
            },
            {
                key: `${taskId}/model.${modelExtension}`,
                localPath: finalModelPath,
                contentType: contentType
            }
        ];

        let fileSizeBytes = 0;
        const uploadPromises = filesToUpload.map(async (file) => {
            if (!fs.existsSync(file.localPath)) {
                console.warn(`File missing, skipping R2 upload: ${file.localPath}`);
                return null;
            }

            if (file.key.includes(`model.${modelExtension}`)) {
                fileSizeBytes = fs.statSync(file.localPath).size;
            }

            const fileStream = fs.createReadStream(file.localPath);
            await s3.send(new PutObjectCommand({
                Bucket: process.env.R2_BUCKET_NAME,
                Key: file.key,
                Body: fileStream,
                ContentType: file.contentType
            }));
            return `${publicDomain}/${file.key}`;
        });

        let screenshotUrl: string | null = null;
        if (screenshotBase64) {
            const base64Data = screenshotBase64.replace(/^data:image\/\w+;base64,/, "");
            const buffer = Buffer.from(base64Data, 'base64');
            const imgKey = `${taskId}/screenshot.jpg`;

            await s3.send(new PutObjectCommand({
                Bucket: process.env.R2_BUCKET_NAME,
                Key: imgKey,
                Body: buffer,
                ContentType: 'image/jpeg'
            }));
            screenshotUrl = `${publicDomain}/${imgKey}`;
        }

        const [plyUrl, modelUrl] = await Promise.all(uploadPromises);
        const {data, error} = await supabase.from('models')
            .insert([{
                name: name,
                description: description,
                r2_model_path: modelUrl,
                r2_ply_path: plyUrl,
                r2_thumbnail_path: screenshotUrl,
                file_size_bytes: fileSizeBytes,
                visibility: 'public', // TODO: PRIVACY SETTINGS
                created_at: new Date().toISOString(),
                modified_at: new Date().toISOString()
            }]);

        if (error) throw error;

        return res.json({
            success: true,
            plyUrl,
            modelUrl,
            screenshotUrl,
            tier: isPro ? 'pro' : 'normal'
        });
    } catch (error: any) {
        console.error("Save error: ", error);
        return res.status(500).json({error: error.message || 'Failed to save model to R2/Supabase'});
    }
});

app.get('/', (req: Request, res: Response) => {
    res.send('CloudCompare Worker Online and Ready')
})

app.listen(PORT, '0.0.0.0', () => {
    console.log('Worker API listening on port ', PORT);
})