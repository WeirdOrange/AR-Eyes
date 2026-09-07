async function trackNodeODMProgress(
    nodeODMUrl:string,
    taskId: string,
    onProgress: (percent: number) => void
) {
    const interval = setInterval(async () => {
        try {
            const res = await fetch(`${nodeODMUrl}/task/${taskId}/info`);
            const data = await res.json();

            onProgress(data.progress || 0);

            // 20 = Completed, 30 = Failed, 40 = Cancelled
            if (data.status.code === 20 || data.status.code === 30 || data.status.code === 40) {
                clearInterval(interval);

                if (data.status.code === 20) {
                    console.log("Task completed! Ready to fetch Point Cloud.");
                } else {
                    console.error("Task failed or cancelled: ", data.status.errorMessage);
                }
            }
        } catch (error) {
            console.error("Error fetching progress: ", error);
        }
    }, 3000); // Poll every 3 seconds
}