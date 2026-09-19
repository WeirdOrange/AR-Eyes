import { exec } from 'child_process';

export async function optimizePointCloud(inputLazPath: string, outputPlyPath: string, imageCount: number): Promise<string> {
    return new Promise((resolve, reject) => {
        const decimationStrategy = imageCount <= 150 ? '-SS RANDOM 1000000' : '-SS SPATIAL 0.01';

        const command = `xvfb-run --auto-servernum CloudCompare -SILENT -O ${inputLazPath} -C_EXPORT_FMT PLY ${decimationStrategy} -SAVE_CLOUDS FILE ${outputPlyPath}`
        console.log(`Executing Compression for ${imageCount}: ${decimationStrategy}`)

        exec(command, (error, stdout, stderr) => {
            if(error) {
                console.error(`CloudCompare Crash: ${stderr}`);
                return reject(error);
            }
            console.log(`Optimization successful! Saved to ${outputPlyPath}`);
            resolve(outputPlyPath);
        })
    })
}
