'use client'

import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import ModelLibraryPage from "./app/Pages/ModelLibrary.tsx";
import LoadSceneBuilder from "./WebXRExperiment/LoadSceneBuilder.tsx";

export default function App() {
  return (
    <>
      <Router>
        <Routes>
            <Route path="" element={<ModelLibraryPage />} />
            <Route path="/load-scene-builder" element={<LoadSceneBuilder />} />
        </Routes>
      </Router>
    </>
  )
}