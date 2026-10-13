import { useEffect, useRef } from "react";
import type { SceneManager } from "./SceneManager";
import { saveSceneToDatabase } from "../../../api/SaveSceneToDB";

export const useAutoSave = (
    manager: SceneManager | null,
    sceneId: string | null,
    userId: string | null,
    onSceneCreated: (newSceneId: strin) => void,
    intervalMs: number = 30000,
    accessToken?: string,
) => {
    const managerRef = useRef(manager);
    const sceneIdRef = useRef(sceneId);

    useEffect(() => {managerRef.current = manager;}, [manager]);
    useEffect(() => {sceneIdRef.current = sceneId;}, [sceneId]);

    useEffect(() => {
        if (!sceneId || !userId) return;

        const performSave = async () => {
            if (!managerRef.current) return;
            console.log("Auto-saving scene...");
            const savedData = await saveSceneToDatabase(
                sceneId, userId, 
                managerRef.current, "Untitled Scene",
                "", 'public',
                accessToken);
            
            if (savedData && !sceneIdRef.current) {
                onSceneCreated(savedData.id);
            }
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