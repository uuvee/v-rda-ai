CREATE TABLE public.synthetic_demo_sessions (token_hash text PRIMARY KEY, state jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.synthetic_demo_sessions TO service_role;
ALTER TABLE public.synthetic_demo_sessions ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.synthetic_demo_sessions IS 'Synthetic hackathon sessions; accessed server-side only using a hashed capability token. Not a clinical record system.';