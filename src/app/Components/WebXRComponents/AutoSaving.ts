import { useEffect, useRef } from "react";
import type { SceneManager } from "./SceneManager";
import { saveSceneToDatabase } from "../../../api/SaveSceneToDB";

export function useAutoSave (
    manager: SceneManager | null,
    sceneId: string | null,
    userId: string | null,
    intervalMs: number = 1800000,
    accessToken?: string,
) {
    const managerRef = useRef(manager);
    const sceneIdRef = useRef(sceneId);

    useEffect(() => {managerRef.current = manager;}, [manager]);
    useEffect(() => {sceneIdRef.current = sceneId;}, [sceneId]);

    useEffect(() => {
        console.log("(Scene ID) Auto Save 1: ", sceneId);
        if (!userId || !sceneId) return;
        console.log("(Scene ID) Auto Save 2: ", sceneId);

        const performSave = async () => {
            if (!managerRef.current) return;
            console.log("(Scene ID) Auto Save: ", sceneId);
            const savedData = await saveSceneToDatabase(
                sceneId, userId, 
                managerRef.current, "Untitled Scene",
                "", 'public',
                accessToken);
            
            console.log("Finished Performing Save: ", savedData);
        }

        const intervalId = setInterval(() => {
            if (managerRef.current) {
                performSave();
            }
        }, intervalMs);

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                performSave();
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            // Save on Unmount
            performSave();

            clearInterval(intervalId);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        }
    }, [sceneId, userId, intervalMs]);
}