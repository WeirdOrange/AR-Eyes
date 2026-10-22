import { 
  UniversalCamera,
  FreeCameraMouseInput,
  FreeCameraMouseWheelInput,
} from "@babylonjs/core";

export function setupCameraControls(camera: UniversalCamera): void {
  camera.keysUp.push(87);       // W
  camera.keysDown.push(83);     // S
  camera.keysLeft.push(65);     // A
  camera.keysRight.push(68);    // D

  camera.keysUpward.push(69);   // E
  camera.keysDownward.push(81);  // Q

  // camera.inputs.attached.mousewheel.wheelPrecisionX = 100
  // camera.inputs.attached.mousewheel.wheelPrecisionY = 100
  // camera.inputs.attached.mousewheel.wheelPrecisionZ = 100
  // (camera.inputs.attached["mousewheel"] as FreeCameraMouseWheelInput).wheelPrecisionX = 100;
  // (camera.inputs.attached["mousewheel"] as FreeCameraMouseWheelInput).wheelPrecisionY = 100;
  // (camera.inputs.attached["mousewheel"] as FreeCameraMouseWheelInput).wheelPrecisionZ = 100;

  camera.inputs.removeByType("FreeCameraMouseInput");

  const customMouseInput = new FreeCameraMouseInput();
  
  // 0 = Left Click, 1 = Middle Click, 2 = Right Click
  customMouseInput.buttons = [1, 2];
  camera.inputs.add(customMouseInput);
}
