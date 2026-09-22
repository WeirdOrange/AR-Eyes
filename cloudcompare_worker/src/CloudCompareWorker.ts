import { exec } from 'child_process';

export async function optimizePointCloud(inputLazPath: string, outputPlyPath: string, imageCount: number): Promise<string> {
    return new Promise((resolve, reject) => {
        const decimationStrategy = imageCount <= 150 ? '-SS RANDOM 1000000' : '-SS SPATIAL 0.01';

        // Uncompress Laz file
        const tempPlyPath = inputLazPath.replace('.laz', '_temp.ply');
        const pdalCommand = `pdal translate ${inputLazPath} ${tempPlyPath}`;

        exec(pdalCommand, (error, stdout, stderr) => {
            if(error) {
                console.error(`CloudCompare STDERR Crash: ${stderr}`);
                console.error(`CloudCompare STDOUT Crash: ${stdout}`);
                return reject(error);
            }
            console.log(`Translate successful! Starting Compression...`);
            resolve(outputPlyPath);
        })

        const ccCommand = `xvfb-run --auto-servernum CloudCompare -SILENT -O ${tempPlyPath} -C_EXPORT_FMT PLY ${decimationStrategy} -SAVE_CLOUDS FILE ${outputPlyPath}`;
        const cleanupCommand = `rm ${tempPlyPath}`;
        const command = `${ccCommand} && ${cleanupCommand}`;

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
