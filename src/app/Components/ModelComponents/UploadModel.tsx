import { supabaseClient } from "../../../supabaseClient.ts";

export const uploadModel = async (file: File) => {
    const res = await fetch("/api/uploadModel", {
        method: "POST",
        body: JSON.stringify({ fileName: file.name, userId: 'user-uuid' }),
    });
    const { uploadUrl, r2path } = await res.json();

    await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { 'Content-Type': 'model/gltf-binary' }
    });

    const { data, error } = await supabaseClient.from('models').insert([
        {
            user_id: 'user-uuid',
            name: file.name,
            r2_model_path: r2path,
            file_size_bytes: file.size,
        }
    ]);
}