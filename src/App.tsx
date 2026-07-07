'use client'

import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import ModelLibraryPage from "./app/(frontend)/SceneLibrary.tsx";
import LoadSceneBuilder from "./app/Components/WebXRComponents/LoadSceneBuilder.tsx";
import ModelCreation from "./app/(frontend)/ModelLibrary.tsx";

export default function App() {
  return (
    <>
      <Router>
        <Routes>
            <Route path="" element={<ModelLibraryPage />} />
            <Route path="/load-scene-builder" element={<LoadSceneBuilder />} />
            <Route path="/model-creation" element={<ModelCreation />} />
        </Routes>
      </Router>
    </>
  )
}