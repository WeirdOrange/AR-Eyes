import { exec } from 'child_process';
import fs from 'fs';

export async function optimizePointCloud(inputLazPath: string, outputPlyPath: string, imageCount: number): Promise<string> {
    return new Promise((resolve, reject) => {
        const decimationStrategy = imageCount <= 150 ? '-SS RANDOM 1000000' : '-SS SPATIAL 0.01';

        // Uncompress Laz file
        const tempPlyPath = inputLazPath.replace('.laz', '_temp.ply');
        const pdalCommand = `pdal translate ${inputLazPath} ${tempPlyPath}`;

        const matrixPath = inputLazPath.replace('.laz', '_matrix.txt');
        const matrixData = "1 0 0 0\n0 0 1 0\n0 -1 0 0\n0 0 0 1";
        fs.writeFileSync(matrixPath, matrixData);

        // exec(pdalCommand, (error, stdout, stderr) => {
        //     if(error) {
        //         console.error(`CloudCompare STDERR Crash: ${stderr}`);
        //         console.error(`CloudCompare STDOUT Crash: ${stdout}`);
        //         return reject(error);
        //     }
        //     console.log(`Translate successful! Starting Compression...`);
        //     resolve(outputPlyPath);
        // })

        const ccCommand = `xvfb-run --auto-servernum CloudCompare -SILENT -O ${tempPlyPath} -APPLY_TRANS ${matrixPath} -C_EXPORT_FMT PLY ${decimationStrategy} -SAVE_CLOUDS FILE ${outputPlyPath}`;
        const cleanupCommand = `rm ${tempPlyPath} && rm ${matrixPath}`;
        const command = `${pdalCommand} && ${ccCommand} && ${cleanupCommand}`;

        console.log(`Executing Compression for ${imageCount}: ${decimationStrategy}`)

        exec(command, (error, stdout, stderr) => {
            if(error) {
                console.error(`CloudCompare STDERR Crash: ${stderr}`);
                console.error(`CloudCompare STDOUT Crash: ${stdout}`);
                return reject(error);
            }
            console.log(`Optimization successful! Saved to ${outputPlyPath}`);
            resolve(outputPlyPath);
        })
    })
}

export async function rotateMesh(inputObjPath: string, outputObjPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const matrixPath = inputObjPath.replace('.obj', '_matrix.txt');
        const matrixData = "1 0 0 0\n0 0 1 0\n0 -1 0 0\n0 0 0 1";
        fs.writeFileSync(matrixPath, matrixData);

        const ccCommand = `xvfb-run --auto-servernum CloudCompare -SILENT -O ${inputObjPath} -APPLY_TRANS ${matrixPath} -M_EXPORT_FMT OBJ -SAVE_MESHES FILE ${outputObjPath}`;
        const cleanupCommand = `rm ${matrixPath}`;

        const command = `${ccCommand} && ${cleanupCommand}`;

        console.log(`Executing 90-degree rotation for 3D Mesh...`);
        
        exec(command, (error, stdout, stderr) => {
            if(error) {
                console.error(`CloudCompare STDERR Crash: ${stderr}`);
                console.error(`CloudCompare STDOUT Crash: ${stdout}`);
                return reject(error);
            }
            console.log(`Optimization successful! Saved to ${outputObjPath}`);
            resolve(outputObjPath);
        })
    })
}