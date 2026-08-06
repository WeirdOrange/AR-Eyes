import { 
  UniversalCamera,
} from "@babylonjs/core";

export function setupCameraControls(camera: UniversalCamera): void {
  // Reassign to WASD (using legacy keycodes for the built-in system)
  camera.keysUp.push(87);    // W
  camera.keysDown.push(83);  // S
  camera.keysLeft.push(65);  // A
  camera.keysRight.push(68); // D
  
}