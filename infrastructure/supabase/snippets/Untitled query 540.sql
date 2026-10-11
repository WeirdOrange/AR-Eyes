-- Grant all permissions to the service_role for the models table
GRANT ALL ON public.models TO service_role;

-- While we are at it, let's make sure it has access to profiles too!
GRANT ALL ON public.profiles TO service_role;