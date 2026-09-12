import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client outside the component to prevent recreation on re-renders
console.log("Supabase URL:", import.meta.env.VITE_SUPABASE_URL);
console.log("NodeODM URL:", import.meta.env.VITE_NODEODM_URL);

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function ConnectionTester() {
  const [nodeOdmState, setNodeOdmState] = useState<{ status: 'idle' | 'testing' | 'success' | 'error', message: string }>({ status: 'idle', message: 'Waiting to test...' });
  const [supabaseState, setSupabaseState] = useState<{ status: 'idle' | 'testing' | 'success' | 'error', message: string }>({ status: 'idle', message: 'Waiting to test...' });

  const testNodeODM = async () => {
    setNodeOdmState({ status: 'testing', message: 'Pinging NodeODM via Tunnel...' });
    try {
      const response = await fetch(`${import.meta.env.VITE_NODEODM_URL}/info`);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      
      const data = await response.json();
      setNodeOdmState({ 
        status: 'success', 
        message: `Connected! Engine: ${data.engine}, Version: ${data.version}` 
      });
    } catch (error: any) {
      setNodeOdmState({ 
        status: 'error', 
        message: error.message || 'Failed to connect. Check tunnel routing.' 
      });
    }
  };

  const testSupabase = async () => {
    setSupabaseState({ status: 'testing', message: 'Pinging Supabase API via Tunnel...' });
    try {
      // A lightweight call that proves Kong is reachable and the anon key is valid
      const { error } = await supabase.auth.getSession();
      
      if (error) throw error;
      
      setSupabaseState({ 
        status: 'success', 
        message: 'Connected! Supabase API gateway is responding.' 
      });
    } catch (error: any) {
      setSupabaseState({ 
        status: 'error', 
        message: error.message || 'Failed to connect. Check API URL.' 
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'testing': return 'text-yellow-500 bg-yellow-50';
      case 'success': return 'text-green-600 bg-green-50';
      case 'error': return 'text-red-500 bg-red-50';
      default: return 'text-gray-500 bg-gray-50';
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-10 p-6 bg-white rounded-lg shadow-md font-sans">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Tunnel Connection Test</h2>
      
      <div className="space-y-6">
        {/* NodeODM Test Section */}
        <div className="p-4 border rounded-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold text-gray-700">NodeODM Pipeline</h3>
            <button 
              onClick={testNodeODM}
              disabled={nodeOdmState.status === 'testing'}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 transition"
            >
              Test NodeODM
            </button>
          </div>
          <div className={`p-3 rounded text-sm font-medium ${getStatusColor(nodeOdmState.status)}`}>
            {nodeOdmState.message}
          </div>
        </div>

        {/* Supabase Test Section */}
        <div className="p-4 border rounded-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold text-gray-700">Supabase Database</h3>
            <button 
              onClick={testSupabase}
              disabled={supabaseState.status === 'testing'}
              className="px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-50 transition"
            >
              Test Supabase
            </button>
          </div>
          <div className={`p-3 rounded text-sm font-medium ${getStatusColor(supabaseState.status)}`}>
            {supabaseState.message}
          </div>
        </div>
      </div>
    </div>
  );
}