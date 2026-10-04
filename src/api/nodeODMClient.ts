export const uploadImagesToProcessor = async (taskId: string, formData: FormData, abortSignal?: AbortSignal) => {
    const response = await fetch(`http://infrastructure-image-processor-1:4001/api/nodeodm-proxy/upload/${taskId}`, {
        method: 'POST',
        body: formData,
        signal: abortSignal
    });

    if (!response.ok) throw new Error('Upload failed');
    return response.json();
}