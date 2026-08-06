'use client'

import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Home from "./app/(frontend)/HomePage.tsx";
import SceneLibraryPage from "./app/(frontend)/SceneLibrary.tsx";
import LoadSceneBuilder from "./app/Components/WebXRComponents/LoadSceneBuilder.tsx";
import ModelLibraryPage from "./app/(frontend)/ModelLibrary.tsx";
import ModelCreationPage from "./app/(frontend)/ModelCreation.tsx";
import ConnectCameraPage from "./app/(frontend)/ConnectCamera.tsx";
import InputGallery from "./app/(frontend)/inputGallery.tsx";

import SceneBuilderLoader from "./app/Components/WebXRComponents/LoadSceneBuilder.tsx";

export default function App() {
  return (
    <>
      <Router>
        <Routes>
            <Route path="/Home" element={<Home />} />
            <Route path="/Scene-Library" element={<SceneLibraryPage />} />
            <Route path="/Scene-Builder" element={<LoadSceneBuilder />} />
            <Route path="/Model-Library" element={<ModelLibraryPage />} />
            <Route path="/Model-Creation" element={<ModelCreationPage />} />
            <Route path="/Camera" element={<ConnectCameraPage />} />
            <Route path="/Input-Gallery" element={<InputGallery />} />

            <Route path="/Test" element={<SceneBuilderLoader />} />
        </Routes>
      </Router>
    </>
  )
}