import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ImageStore {
  imageFiles: File[];
  setImages: (files: File[]) => void;
  addImages: (files: File[]) => void;
  clearImages: () => void;
}

export const useImageStore = create<ImageStore>((set) => ({
  imageFiles: [],
  
  // Replace Initial Upload
  setImages: (files) => set({ imageFiles: files }),
  
  // Append to Existing Upload
  addImages: (files) => set((state) => ({ 
    imageFiles: [...state.imageFiles, ...files] 
  })),
  
  clearImages: () => set({ imageFiles: [] }),
}));


// Abandoned Model Store (for future use if needed)
// interface ModelStore {
//   modelUrl: string;
//   pointCloudUrl: string;
//   setModelUrl: (url: string) => void;
//   setPointCloudUrl: (url: string) => void;
// }

// export const useModelStore = create<ModelStore>()(persist(
//     (set) => ({
//         modelUrl: '',
//         pointCloudUrl: '',

//         setPointCloudUrl: (url) => set({ pointCloudUrl: url }),
//         setModelUrl: (url) => set({ modelUrl: url }),
//     }),
//     {
//         name: 'temp-model-storage',
//     }
// ));