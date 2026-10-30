'use client'

import "./App.css";
import { BrowserRouter as Router, Routes, Route, useParams } from "react-router-dom";
import { AuthGuard } from './app/Auth/AuthGuard.tsx';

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
import AuthPage from "./app/Auth/AuthPage.tsx";
import { AuthenticationPage } from "./app/(frontend)/test.tsx";
import UpdatePassword from "./app/Auth/UpdatePassword.tsx";
import AccountSettingsPage from "./app/(frontend)/SettingsPage.tsx";
import Onboarding from "./app/(frontend)/Onboarding.tsx";
import { AuthProvider } from "./app/Auth/AuthContext.tsx";
import PrivacyPolicy from "./app/(frontend)/PrivacyPolicy.tsx";
import TermsOfService from "./app/(frontend)/TOS.tsx";

function SceneEditorRoute() {
  const {sceneId} = useParams();
  return <SceneBuilderPage key={`edit-${sceneId ?? "new"}`} mode="edit" selectedSceneId={sceneId} />;
}
function SceneViewerRoute() {
  const { sceneId } = useParams();
  return <SceneBuilderPage key={`view-${sceneId}`} mode="view" selectedSceneId={sceneId} />;
}

function ModelEditorRoute() {
  const {modelId} = useParams();
  return <ModelViewer key={`edit-${modelId ?? "new"}`} mode="edit" id={modelId} />;
}
function ModelViewerRoute() {
  const { modelId } = useParams();
  return <ModelViewer key={`view-${modelId}`} mode="view" id={modelId} />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
            {/* Guest */}
            <Route path="/" element={<Home />} />
            <Route path="/Auth" element={<AuthPage />} />
            <Route path="/PrivacyPolicy" element={<PrivacyPolicy />} />
            <Route path="/TOS" element={<TermsOfService />} />
            <Route path="/Update-Password" element={<UpdatePassword />} />

            <Route path="/Scene-Library" element={<SceneLibraryPage />} />
            <Route path="/Model-Library" element={<ModelLibraryPage />} />

            <Route path="/s/:sceneId" element={<SceneViewerRoute />} />
            <Route path="/m/:modelId" element={<ModelViewerRoute />} />

            {/* Login Users */}
            <Route element={<AuthGuard />}>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/settings" element={<AccountSettingsPage />} />
              <Route path="/Scene-Builder" element={<SceneBuilderPage />} />
              <Route path="/Scene-Builder/:sceneId" element={<SceneEditorRoute />} />
              
              <Route path="/Model-Creation" element={<ModelCreationPage />} />
            <Route path="/Camera" element={<ConnectCameraPage />} />
              <Route path="/Input-Gallery" element={<InputGallery />} />
              <Route path="/Model-Viewer/:modelId" element={<ModelEditorRoute />} />
            </Route>
            
            {/* Testing */}
            {/* <Route path="/Test" element={<ConnectCameraPage />} /> */}
        </Routes>
      </Router>
    </AuthProvider>
  )
}