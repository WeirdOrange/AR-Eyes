import express, { type Request, type Response } from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { optimizePointCloud, rotateMesh } from './CloudCompareWorker';

const app = express();
const PORT = parseInt(process.env.PORT || '4000', 10);

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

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
    // let inputObj = path.join(taskFolder2, 'odm_texturing', 'odm_textured_model_geo.obj');
    // if (!fs.existsSync(inputObj)) {
    //     inputObj = path.join(taskFolder2, 'odm_texturing', 'odm_textured_model.obj');
    // }

    // const outputObj = path.join(taskFolder2, 'odm_texturing', 'model_rotated.obj');
    
    let inputGlb = path.join(taskFolder2, 'odm_texturing', 'odm_textured_model_geo.glb');
    if (!fs.existsSync(inputGlb)) {
        inputGlb = path.join(taskFolder2, 'odm_texturing', 'odm_textured_model.glb');
    }

    const outputGlb = path.join(taskFolder2, 'odm_texturing', 'model_rotated.glb');


    try {
        console.log(`Starting compression for task: ${taskId} (${imageCount} images)`);
        await optimizePointCloud(inputLaz, outputPly, imageCount);
        // if (fs.existsSync(inputObj)) {
        //     await rotateMesh(inputObj, outputObj);
        // }
        if (fs.existsSync(inputGlb)) {
            await rotateMesh(inputGlb, outputGlb);
        }

        return res.json({
            success: true,
            taskId,
            relativeDownloadUrl: `/files/${taskId}/odm_georeferencing/model_compressed.ply`,
            modelDownloadUrl: `/files/${taskId}/odm_texturing/model_rotated.obj`
        });
    } catch (error: any) {
        console.error('Compression failed: ', error);
        return res.status(500).json({ error: error.message || 'Optimization failed' });
    }
});

app.get('/', (req: Request, res: Response) => {
    res.send('CloudCompare Worker Online and Ready')
})

app.listen(PORT, '0.0.0.0', () => {
    console.log('Worker API listening on port ', PORT);
})