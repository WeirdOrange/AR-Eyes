import { Router, Request, Response } from 'express';
import multer from 'multer';
import FormData from 'form-data';
import fetch from 'node-fetch';
import { processImage } from '../utils/imageEditor';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/upload/:taskId', upload.array('images'), async (req: Request, res: Response): Promise<void> => {
    const { taskId } = req.params;

    const files = req.files as Express.Multer.File[];
    const processedFiles: { name: string; buffer: Buffer }[] = [];

    if (!files || files.length === 0) {
        res.status(400).json({error: 'No Image Provided!'});
        return;
    }

    try {
        for (const file of files) {
            const editsRaw = req.body[`edits_${file.originalname}`];
            const edits = editsRaw ? JSON.parse(editsRaw) : null;

            const finalBuffer = await processImage(file.buffer, file.originalname, edits);
            processedFiles.push({name: file.originalname, buffer: finalBuffer});

        }
        
            // Passing to NodeODM
            const nodeODMFormData = new FormData();
            processedFiles.forEach(pf => {
                nodeODMFormData.append('images', pf.buffer, {filename: pf.name});
            })

            const nodeODMUrl = (process.env.NODEODM_URL || 'http://infrastructure-nodeodm-1:3000 || http://nodeodm:3000').replace(/\/$/, '');
            const token = process.env.NODEODM_TOKEN || ''
            console.log("Fetching : ", `${nodeODMUrl}/task/new/upload/${taskId}?token=${token}`)
            const nodeODMResponse = await fetch(`${nodeODMUrl}/task/new/upload/${taskId}?token=${token}`, {
                method: 'POST',
                body: nodeODMFormData,
                headers: nodeODMFormData.getHeaders()
            });

            if (!nodeODMResponse.ok) {
                throw new Error(`NodeODM rejected upload: ${nodeODMResponse.statusText}`);
            }

            const nodeODMData = await nodeODMResponse.json();
            res.status(200).json(nodeODMData);

    } catch (error) {
        console.error("Processing Error: ", error);
        res.status(500).json({error: 'Failed to process and upload images'});
    }
})

export default router;