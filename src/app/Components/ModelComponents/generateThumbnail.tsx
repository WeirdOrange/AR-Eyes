import { 
    Engine, Scene, Color4, 
    HemisphericLight, Vector3, ArcRotateCamera, 
    Tools, ImportMeshAsync, 
    DirectionalLight,
    TransformNode
} from "@babylonjs/core";
import { frameNode } from "./FrameCamera"; 

export interface ThumbnailOptions {
    size?: number;
    timeoutMs?: number;
}

export async function generateThumbnail (file: File, { size = 512, timeoutMs = 20000 }: ThumbnailOptions = {}): Promise<Blob> {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
 
    const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0, 0, 0, 0);
 
    new HemisphericLight("fill", new Vector3(0, 1, 0), scene).intensity = 0.8;
    new DirectionalLight("key", new Vector3(-1, -2, -1), scene).intensity = 0.7;
 
    const camera = new ArcRotateCamera("camera", Math.PI / 4, Math.PI / 3, 10, Vector3.Zero(), scene);
 
    const objectUrl = URL.createObjectURL(file);
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
        const load = (async () => {
            const result = await ImportMeshAsync(objectUrl, scene, {pluginExtension: ".glb"});
            
            const root = new TransformNode("thumbnailRoot", scene);
            for (const mesh of result.meshes) if (!mesh.parent) mesh.parent = root;
            for (const node of result.transformNodes) if (!node.parent) node.parent = root;
 
            await scene.whenReadyAsync();

            if (!frameNode(camera, root)) throw new Error("The model has no visible geometry.");
        })();

        const timeout = new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error("Generating the preview took too long.")), timeoutMs);
        });

        await Promise.race([load, timeout]);
 
        const dataUrl = await Tools.CreateScreenshotUsingRenderTargetAsync(
            engine, camera,
            { width: size, height: size },
            "image/jpeg", 4, false, undefined, false, false, true
        );
        return await (await fetch(dataUrl)).blob();

    } finally {
        if (timer) clearTimeout(timer);
        URL.revokeObjectURL(objectUrl);
        scene.dispose();
        engine.dispose();
    }
}