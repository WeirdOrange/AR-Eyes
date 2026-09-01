'use client'
import NavigationBar from "../Components/NavigationBar.tsx";
import MaskedPng from "../Components/maskedPng.tsx";

import camera from '../assets/camera.png';
import merge from '../assets/merge.png';
import hologram from '../assets/hologram.png';
import honeycomb from '../assets/honeycomb.png';
import performance from '../assets/performance.png';
import exporting from '../assets/export.png';
import upload from '../assets/upload.png';

import { useEffect, useState } from "react";
// import { supabaseClient } from '../../supabaseClient.ts';

const pipelineContent = [
    {no: '01', icon: camera, title: 'Capture', description: 'Capture high-quality images of your subject from multiple angles.'},
    {no: '02', icon: merge, title: 'Align', description: 'Align the captured images of the subject.'},
    {no: '03', icon: hologram, title: 'Reconstruct', description: 'Reconstruct a detailed 3D model from aligned images.'},
    {no: '04', icon: honeycomb, title: 'Refine', description: 'Refine Models by removing noise and enhancing details.'},
    {no: '05', icon: performance, title: 'Optimize', description: 'Reducing and Optimize polygon count and texture sizes.'},
    {no: '06', icon: exporting, title: 'Deploy', description: 'Deploy and Export the 3D model for use in augmented reality applications.'}
]

export default function ModelLibraryPage() {
    const [photo, setPhoto] = useState(null);

    const handleCapture = (e) => {
        const file = e.target.files[0];
        if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            setPhoto(reader.result);
        };
        reader.readAsDataURL(file);
        }
    };

    // useEffect(() => {
    //     const fetchModels = async () => {
    //         const { data, error } = await supabaseClient.from('models').select('*');
    //         console.log('Fetched models:', data);
    //         if (error) {
    //             console.error('Error fetching models:', error);
    //         }
    //     };
    //     fetchModels();
    // }, []);

    return (
        <div className="bg-light-white w-full min-h-screen items-center justify-center overflow-auto">
            <NavigationBar />

            
            <div className="relative flex-col w-full h-full pb-4 overflow-hidden">
                <div className="octagon absolute w-80 h-80 -left-12 top-8 bg-light-gray opacity-90 blur-3xl z-0 rotate-24">
                </div>
                <div className="octagon absolute w-40 h-40 -right-12 -top-8 bg-light-gray opacity-90 blur-3xl z-0 rotate-24">
                </div>

                <div className="relative m-4">
                    <p className="absolute text-dark-gray text-sm font-barlow font-medium text-left">CAPTURE → PROCESS → DEPLOY</p>
                </div>
                
                <div className="w-full h-64 grid grid-cols-2 items-center justify-center p-4 mt-8 gap-4 md:gap-16">
                    <div className="relative border-2 md:border-4 text-left border-purple bg-light-white/60 rounded-xl w-full h-full p-4">
                        <h2 className="text-comfort-navy font-barlow font-bold text-lg">Open Connected Camera</h2>
                        <p className="absolute text-comfort-navy font-dm text-xs w-[80%] pt-2 z-2">Use Normal, Manual, Auto Assist, or AR mode to capture your subject with real-time guidance.</p>
                        
                        <div className="absolute right-0 bottom-0 w-32 h-32 opacity-60 z-0 md:w-44 md:h-44">
                            <MaskedPng src={camera} color="bg-light-blue"/>
                        </div>

                        <button className="absolute bottom-4 right-4 w-[80%] h-10 bg-purple text-titan-white font-barlow font-bold rounded-xl text-left pl-8 hover:bg-dark-purple"
                          onClick={() => window.location.href = "/camera"}>
                            Open Camera  →
                        </button>
                    </div>

                    <div className="relative border-2 md:border-4 text-left border-purple bg-light-white/60 rounded-xl w-full h-full p-4">
                        <h2 className="text-comfort-navy font-barlow font-bold text-lg">Upload Photo Batch</h2>
                        <p className="absolute text-comfort-navy font-dm text-xs w-[80%] pt-2 z-2">JPG · PNG · HEIC · Up to 250 images</p>
                        
                        <div className="absolute right-0 bottom-0 w-32 h-32 opacity-60 z-0 md:w-44 md:h-44">
                            <MaskedPng src={upload} color="bg-light-blue"/>
                        </div>

                        <label className="absolute bottom-4 right-4 w-[80%] h-10 bg-purple text-titan-white font-barlow font-bold rounded-xl text-left pl-8 content-center hover:bg-dark-purple"
                          >
                            Upload Photos →
                            <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={handleCapture}
                            className="hidden"
                            />
                        </label>

                        {/* TODO: MAKE CENTRALIZED IMAGE HANDLER */}
                        {photo && (
                            <div className="mt-4 max-w-sm rounded-lg overflow-hidden shadow-md border p-2 bg-white">
                            <img src={photo} alt="Captured" className="w-full h-auto rounded" />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        

            <div className="flex flex-col items-start w-full h-full bg-linear-to-r from-dark-blue to-moody-blue p-4">
                <h2 className="text-xl font-barlow text-blue-periwinkle pl-4 pt-4">Photogrammetry Pipeline</h2>
                <p className="text-xs font-dm text-light-blue w-[80%] md:w-[60%] text-left mt-2 pl-4">Transform real-world photography into AR-ready 3D models through our fully automated reconstruction pipeline.</p>
                
                <div className="w-full h-full grid grid-cols-3 md:grid-cols-6 items-center justify-center p-2 gap-4 mt-4">
                    {pipelineContent.map((step) => (
                        <div key={step.no} className="relative rounded-xl bg-container-transparent-bg w-full h-88 p-4 overflow-hidden backdrop-blur-xl shadow-2xl">
                            <div className="flex justify-between w-full">
                                <p className="text-lg font-dm text-light-blue opacity-70 text-left">{step.no}</p>
                                <h3 className="text-4xl font-barlow text-light-gray font-bold text-right mt-4">{step.title}</h3>
                            </div>
                            <p className="text-xs font-dm font-light text-light-gray justify-self-end text-right pt-4">{step.description}</p>

                            <div className="absolute left-16 transform -translate-x-1/2 opacity-60 bottom-0 w-36 h-36 md:w-40 md:h-40">
                                <MaskedPng src={step.icon} color="bg-light-blue"/>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}