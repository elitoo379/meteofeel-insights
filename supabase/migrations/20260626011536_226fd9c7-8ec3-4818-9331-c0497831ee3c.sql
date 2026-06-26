
CREATE TABLE public.weather_cache (
  station TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  observed_at TIMESTAMPTZ,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_error TEXT
);

GRANT SELECT ON public.weather_cache TO anon, authenticated;
GRANT ALL ON public.weather_cache TO service_role;

ALTER TABLE public.weather_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read weather cache"
  ON public.weather_cache FOR SELECT
  TO anon, authenticated
  USING (true);
