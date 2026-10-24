import { applyEdits, restoreOriginal, HttpError, type EditDeps } from "./editService.js";
 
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
 
export function createEditHandlers(deps: EditDeps) {
    const run =
        (work: (req: RequestLike, body: Record<string, unknown>) => Promise<unknown>) =>
        async (req: RequestLike, res: ResponseLike): Promise<void> => {
            try {
                const body = (req.body ?? {}) as Record<string, unknown>;
                res.json(await work(req, body));
            } catch (e: any) {
                if (e instanceof HttpError) {
                    res.status(e.status).json({ error: e.message });
                } else {
                    console.error("[edits]", e); // details stay in the container logs, not in the browser
                    res.status(500).json({ error: "Something went wrong while changing the model." });
                }
            }
        };
 
    return {
        apply: run((req, body) =>
            applyEdits({ token: bearer(req), modelId: body.modelId, crop: body.crop, transform: body.transform }, deps)),
        restore: run((req, body) => restoreOriginal({ token: bearer(req), modelId: body.modelId }, deps)),
    };
}