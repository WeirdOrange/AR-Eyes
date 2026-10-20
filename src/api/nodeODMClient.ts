export const uploadImagesToProcessor = async (taskId: string, formData: FormData, abortSignal?: AbortSignal) => {
    // const response = await fetch(`https://infrastructure-image-processor-1:4001/api/nodeodm-proxy/upload/${taskId}`, {
    //     method: 'POST',
    //     body: formData,
    //     signal: abortSignal
    // });
    const response = await fetch(`https://image-processor.weirdorange.me/api/nodeodm-proxy/upload/${taskId}?token=${import.meta.env.VITE_PUBLIC_NODEODM_TOKEN}`, {
        method: 'POST',
        body: formData,
        signal: abortSignal
    });

    if (!response.ok) throw new Error('Upload failed');
    return response.json();
}