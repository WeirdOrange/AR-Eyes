import { 
  UniversalCamera,
  FreeCameraMouseInput,
} from "@babylonjs/core";

export function setupCameraControls(camera: UniversalCamera): void {
  camera.keysUp.push(87);    // W
  camera.keysDown.push(83);  // S
  camera.keysLeft.push(65);  // A
  camera.keysRight.push(68); // D

  camera.inputs.removeByType("FreeCameraMouseInput");

  const customMouseInput = new FreeCameraMouseInput();
  
  // 0 = Left Click, 1 = Middle Click, 2 = Right Click
  customMouseInput.buttons = [2];
  camera.inputs.add(customMouseInput);
}
