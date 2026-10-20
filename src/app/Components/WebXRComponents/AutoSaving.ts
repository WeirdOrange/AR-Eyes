import { useCallback, useEffect, useRef } from "react";
import type { SceneManager } from "./SceneManager";
import { saveSceneToDatabase } from "../../../api/SaveSceneToDB";
import { useEditorStore, useSceneMetaStore } from "./SceneStore";

interface AutoSaveOptions {
    accessToken?: string;
    debounceMs?: number;
}

export function useAutoSave (
    manager: SceneManager | null,
    sceneId: string | null,
    userId: string | null,
    { accessToken, debounceMs = 3000 }: AutoSaveOptions = {}
) {
    const managerRef = useRef(manager);
    const tokenRef = useRef(accessToken);
    const dirtyRef = useRef(false);
    const savingRef = useRef(false);
    const queuedRef = useRef(false);

    useEffect(() => {
        managerRef.current = manager;
        tokenRef.current = accessToken;
    }, [manager, accessToken]);

    const saveNow = useCallback(async (): Promise<boolean> => {
        const m = managerRef.current;
        const meta = useSceneMetaStore.getState();

        if (!m || m.disposed || m.mode !== "edit" || !userId || !sceneId || !meta.canSave) return false;

        if (savingRef.current) {
            queuedRef.current = true;
            return true;
        }

        savingRef.current = true;
        let ok = true;
        try {
            do {
                queuedRef.current = false;
                const current = useSceneMetaStore.getState();
                current.setMeta({ saveStatus: "saving" });
                if (!current.description) current.description = "";
                console.log("Current Data: ", current)

                const result: any = await saveSceneToDatabase(
                    sceneId, userId, m,
                    current.title, current.description, current.visibility,
                    tokenRef.current
                );
                if (result && result.error) throw result.error;

                dirtyRef.current = false;
                useSceneMetaStore.getState().setMeta({saveStatus: "saved", lastSavedAt: Date.now()});

            } while (queuedRef.current);
        } catch (error) {
            console.error("Autosave failed: ", error);
            useSceneMetaStore.getState().setMeta({ saveStatus: "error"})
            ok = false;

        } finally {
            savingRef.current = false;
        }
        return ok;
    }, [sceneId, userId]);

    useEffect(() => {
        console.log("(Scene ID) Auto Save 1: ", sceneId);
        if (!manager || manager.mode !== "edit" || !userId || !sceneId) return;
        console.log("(Scene ID) Auto Save 2: ", sceneId);

        let timer: ReturnType<typeof setTimeout> | undefined;

        const unsubscribe = useEditorStore.subscribe((state, prev) => {
            if (state.revision === prev.revision) return;
            dirtyRef.current = true;
            clearTimeout(timer);
            timer = setTimeout(() => {void saveNow();}, debounceMs);
        })

        const flush = () => {
            clearTimeout(timer);
            if (dirtyRef.current) void saveNow();
        }
        const onVisibility = () => {
            if (document.visibilityState === "hidden") flush();
        }

        document.addEventListener("visibilitychange", onVisibility);
        window.addEventListener("pagehide", flush);

        // const performSave = async () => {
        //     if (!managerRef.current) return;
        //     console.log("(Scene ID) Auto Save: ", sceneId);
        //     const savedData = await saveSceneToDatabase(
        //         sceneId, userId, 
        //         managerRef.current, "Untitled Scene",
        //         "", 'public',
        //         accessToken);
            
        //     console.log("Finished Performing Save: ", savedData);
        // }

        // const intervalId = setInterval(() => {
        //     if (managerRef.current) {
        //         performSave();
        //     }
        // }, intervalMs);

        // const handleVisibilityChange = () => {
        //     if (document.visibilityState === 'hidden') {
        //         performSave();
        //     }
        // };

        return () => {
            unsubscribe();
            document.removeEventListener("visibilitychange", onVisibility);
            window.removeEventListener("pagehide", flush);
            flush();
        }
    }, [manager, sceneId, userId, debounceMs, saveNow]);

    return { saveNow };
}