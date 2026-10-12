import { useEffect, useRef } from "react";
import type { SceneManager } from "./SceneManager";
import { saveSceneToDatabase } from "../../../api/SaveSceneToDB";

export const useAutoSave = (
    manager: SceneManager | null,
    sceneId: string | null,
    userId: string | null,
    accessToken?: string,
    intervalMs: number = 30000
) => {
    const managerRef = useRef(manager);

    useEffect(() => {
        managerRef.current = manager;
    })

    useEffect(() => {
        if (!sceneId || !userId) return;

        const performSave = async () => {
            if (!managerRef.current) return;
            console.log("Auto-saving scene...");
            await saveSceneToDatabase(sceneId, userId, managerRef.current, accessToken);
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