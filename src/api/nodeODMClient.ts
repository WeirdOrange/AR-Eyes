export const uploadImagesToProcessr = async (taskId: string, formData: FormData, abortSignal?: AbortSignal) => {
    // TODO: Change path to new docker
    const response = await fetch(`http://localhost:4000/api/nodeodm-proxy/upload/${taskId}`, {
        method: 'POST',
        body: formData,
        signal: abortSignal
    });

    if (!response.ok) throw new Error('Upload failed');
    return response.json();
}