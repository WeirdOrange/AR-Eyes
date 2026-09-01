-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Enums
CREATE TYPE visibility_type AS ENUM ('public', 'private', 'listed');
CREATE TYPE collection_category AS ENUM ('favorite', 'folder');

-- 3. Profiles (Syncs with Supabase auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    account_type TEXT DEFAULT 'user',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Whitelists
CREATE TABLE public.whitelists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL
);

-- 5. 3D Models
CREATE TABLE public.models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    r2_model_path TEXT NOT NULL,        -- Relative key: 'models/{user_id}/{model_id}.glb'
    r2_thumbnail_path TEXT,             -- Relative key: 'thumbnails/{user_id}/{model_id}.webp'
    visibility visibility_type DEFAULT 'public',
    file_size_bytes BIGINT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    modified_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.model_whitelist (
    whitelist_id UUID NOT NULL REFERENCES public.whitelists(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
    PRIMARY KEY (whitelist_id, model_id)
);

-- 6. AR Scenes (Stores Babylon.js Scene Graph in JSONB)
CREATE TABLE public.scenes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    scene_data JSONB NOT NULL DEFAULT '{"meshes": [], "environment": {}}'::jsonb,
    r2_thumbnail_path TEXT,
    visibility visibility_type DEFAULT 'public',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    modified_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.scene_whitelist (
    whitelist_id UUID NOT NULL REFERENCES public.whitelists(id) ON DELETE CASCADE,
    scene_id UUID NOT NULL REFERENCES public.scenes(id) ON DELETE CASCADE,
    PRIMARY KEY (whitelist_id, scene_id)
);

-- 7. Collections
CREATE TABLE public.collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    collection_name TEXT NOT NULL,
    collection_type collection_category NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.profile_model_collections (
    collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
    PRIMARY KEY (collection_id, model_id)
);

CREATE TABLE public.profile_scene_collections (
    collection_id UUID NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
    scene_id UUID NOT NULL REFERENCES public.scenes(id) ON DELETE CASCADE,
    PRIMARY KEY (collection_id, scene_id)
);

-- 8. Tags & Junctions
CREATE TABLE public.tags (
    id SERIAL PRIMARY KEY,
    name TEXT UNIQUE NOT NULL
);

CREATE TABLE public.model_tags (
    tag_id INT NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
    PRIMARY KEY (model_id, tag_id)
);

CREATE TABLE public.scene_tags (
    tag_id INT NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
    scene_id UUID NOT NULL REFERENCES public.scenes(id) ON DELETE CASCADE,
    PRIMARY KEY (scene_id, tag_id)
);

-- 9. Row-Level Security (RLS)
ALTER TABLE public.models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Read Models" ON public.models
    FOR SELECT USING (visibility = 'public' OR auth.uid() = user_id);

CREATE POLICY "Owner Manage Models" ON public.models
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Owner Manage Collection" ON public.collections
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Public Read Scenes" ON public.scenes
    FOR SELECT USING (visibility = 'public' OR auth.uid() = user_id);