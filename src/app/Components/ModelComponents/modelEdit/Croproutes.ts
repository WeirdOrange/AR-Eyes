import { cropModel, restoreOriginal, HttpError, type CropDeps } from "./CropService.ts";

export interface RequestLike {
    headers: Record<string, string | string[] | undefined>;
    body?: unknown;
}
export interface ResponseLike {
    status(code: number): ResponseLike;
    json(body: unknown): unknown;
}

const bearer = (req: RequestLike): string => {
    const h = req.headers.authorization;
    return (typeof h === "string" ? h : "").replace(/^Bearer\s+/i, "");
};

export function createCropHandlers(deps: CropDeps) {
    const run =
        (work: (req: RequestLike, body: Record<string, unknown>) => Promise<unknown>) =>
        async (req: RequestLike, res: ResponseLike): Promise<void> => {
            try {
                const body = (req.body ?? {}) as Record<string, unknown>;
                res.json(await work(req, body));
            } catch (e) {
                if (e instanceof HttpError) {
                    res.status(e.status).json({ error: e.message });
                } else {
                    console.error("[crop]", e); // details stay in the container logs, not in the browser
                    res.status(500).json({ error: "Something went wrong while changing the model." });
                }
            }
        };

    return {
        crop: run((req, body) =>
            cropModel({ token: bearer(req), modelId: body.modelId, model: body.model, pointCloud: body.pointCloud }, deps)),
        restore: run((req, body) => restoreOriginal({ token: bearer(req), modelId: body.modelId }, deps)),
    };
}