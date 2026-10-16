if (session) {
                const {error} = await supabase.from("profiles")
                                        .update({is_onboarded: true})
                                        .eq("id", session.user.id);
                
                if (!error) {
                    navigate
                }
            }