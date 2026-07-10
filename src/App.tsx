'use client'

import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import SceneLibraryPage from "./app/(frontend)/SceneLibrary.tsx";
import LoadSceneBuilder from "./app/Components/WebXRComponents/LoadSceneBuilder.tsx";
import ModelLibraryPage from "./app/(frontend)/ModelLibrary.tsx";
import ModelCreationPage from "./app/(frontend)/ModelCreation.tsx";

export default function App() {
  return (
    <>
      <Router>
        <Routes>
            <Route path="" element={<SceneLibraryPage />} />
            <Route path="/load-scene-builder" element={<LoadSceneBuilder />} />
            <Route path="/model-library" element={<ModelLibraryPage />} />
            <Route path="/model-creation" element={<ModelCreationPage />} />
        </Routes>
      </Router>
    </>
  )
}