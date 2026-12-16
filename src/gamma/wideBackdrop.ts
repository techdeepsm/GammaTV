// GammaTV on TV: a wide picture for titles whose provider gives only a
// poster. Titles with an IMDb id have one in the public Stremio artwork set.
type WithImdbId = {imdbId?: unknown; imdb_id?: unknown} | null | undefined;

const IMDB_ID = /^tt\d{5,10}$/;

/** The title's wide picture, or '' when it has no IMDb id. */
export const wideBackdropFor = (meta: WithImdbId): string => {
  const raw = meta?.imdbId ?? meta?.imdb_id;
  const id = typeof raw === 'string' ? raw.trim() : '';
  return IMDB_ID.test(id)
    ? `https://images.metahub.space/background/medium/${id}/img`
    : '';
};
