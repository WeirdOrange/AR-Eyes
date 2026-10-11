'use client'

import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Home from "./app/(frontend)/HomePage.tsx";
import SceneLibraryPage from "./app/(frontend)/SceneLibrary.tsx";
import SceneBuilderPage from "./app/(frontend)/SceneBuilder.tsx";
import ModelLibraryPage from "./app/(frontend)/ModelLibrary.tsx";
import ModelCreationPage from "./app/(frontend)/ModelCreation.tsx";
import ConnectCameraPage from "./app/(frontend)/ConnectCamera.tsx";
import InputGallery from "./app/(frontend)/inputGallery.tsx";

import BabylonARScene from "./app/Components/WebXRComponents/BBLTestARScene.tsx";
import FloorPlanEditor from "./app/(frontend)/Connectiontest.tsx"
import PointCloudUploader from "./app/(frontend)/PointCloudReference.tsx"
import TestComponent from "./app/(frontend)/testComponents.tsx"
import ModelViewer from "./app/(frontend)/ModelViewer.tsx";
import AuthPage from "./app/(frontend)/AuthPage.tsx";
import { AuthenticationPage } from "./app/(frontend)/test.tsx";


export default function App() {
  return (
    <>
      <Router>
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/Scene-Library" element={<SceneLibraryPage />} />
            <Route path="/Scene-Builder" element={<SceneBuilderPage />} />
            <Route path="/Model-Library" element={<ModelLibraryPage />} />
            <Route path="/Model-Creation" element={<ModelCreationPage />} />
            <Route path="/Model-Viewer" element={<ModelViewer />} />
            <Route path="/Camera" element={<ConnectCameraPage />} />
            <Route path="/Input-Gallery" element={<InputGallery />} />
            
            <Route path="/Test" element={<AuthenticationPage />} />
        </Routes>
      </Router>
    </>
  )
}