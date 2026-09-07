async function uploadToNodeODM(
    files: File[],
    nodeODMUrl: string,
    options: any[]
): Promise<string> {
    const CHUNK_SIZE = 10 // Number of images to send per chunk

    try {
        const initFormData = new FormData();
        initFormData.append("options", JSON.stringify(options));

        const initRes = await fetch(`${nodeODMUrl}/task/new/init`, {
            method: "POST",
            body: initFormData
        })
        const initData = await initRes.json();
        const taskId = initData.uuid;

        // Uploading in Chunks
        for(let i = 0; i < files.length; i += CHUNK_SIZE) {
            try {
                const chunk = files.slice(i, i + CHUNK_SIZE);
                const uploadFormData = new FormData();

                chunk.forEach(file => {
                    uploadFormData.append("images", file);
                })
                console.log(`Uploading Chunk ${i / CHUNK_SIZE + 1}...`)

                const uploadRes = await fetch(`${nodeODMUrl}/task/new/upload/${taskId}`, {
                    method: "POST",
                    body: uploadFormData
                });
                if (!uploadRes.ok) throw new Error("Chunk upload failed");

            } catch (error) {
                console.log("Error Found: ", error)
            }
        }
        
        const commitRes = await fetch(`${nodeODMUrl}/task/new/commit/${taskId}`, {
            method: "POST"
        });

        if (!commitRes) throw new Error("Failed to commit task");
        return taskId;

    } catch (error) {
        console.error("Upload Error: ", error)
        throw error;
    }
}