// GammaTV: the "All providers" home. Loads every visible provider's home rows
// (with the same queries and caches as the single-provider home), then merges
// them into one list where each title appears only once.
import {useCallback, useMemo} from 'react';
import {useQueries, useQueryClient} from '@tanstack/react-query';
import type {HomePageData} from '../lib/getHomepagedata';
import {homeQueryConfig} from '../lib/hooks/useHomePageData';
import type {Post} from '../lib/providers/types';
import type {ProviderExtension} from '../lib/storage/extensionStorage';

export interface UniversalRow {
  key: string;
  title: string;
  filter: string;
  posts: Post[];
  isLoading: boolean;
  error?: string;
  /** Set for a row that comes from one provider, so See all works. */
  providerValue?: string;
}

export interface ProviderHomeResult {
  provider: ProviderExtension;
  data?: HomePageData[];
  isLoading: boolean;
}

// Release and file words that differ between providers for the same title.
const NOISE =
  /\b(2160p|1080p|720p|480p|4k|uhd|hdr|hdr10|dv|web[\s.-]?dl|webrip|web|bluray|blu[\s.-]?ray|brrip|bdrip|hdrip|dvdrip|hdtc|hdts|hdcam|camrip|x264|x265|h264|h265|hevc|avc|10bit|8bit|aac|ddp?5\.?1|dd5\.?1|atmos|esubs?|msubs?|subs?|dual[\s.-]?audio|multi[\s.-]?audio|hindi|english|tamil|telugu|malayalam|kannada|bengali|dubbed|org|full[\s.-]?movie|movie|download|watch[\s.-]?online|free|complete|all[\s.-]?episodes?|hq)\b/g;

/** One key per title, so the same show from two providers counts once. */
export const titleKey = (title: string, fallback: string): string => {
  let text = (title || '').toLowerCase();
  text = text.replace(/[[({][^\])}]*[\])}]/g, ' '); // bracketed extras
  text = text.replace(/\b(19|20)\d{2}\b/g, ' '); // years
  text = text.replace(/\bseason\s*0*(\d+)\b/g, ' s$1 ');
  text = text.replace(/\bs0*(\d+)(?:\s*e\d+)?\b/g, ' s$1 ');
  text = text.replace(NOISE, ' ');
  const key = text.replace(/[^a-z0-9]+/g, '');
  return key.length >= 2 ? key : 'link:' + fallback;
};

const catalogKey = (title: string) =>
  (title || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

/**
 * Builds the All providers rows. A catalog that two or more providers share
 * (for example "Trending") becomes one mixed row with their posts taken in
 * turn; every other catalog keeps its own row, named after its provider.
 * Rows are interleaved by position, so each provider's first rows come early.
 * A title already shown in an earlier row or earlier in the same row is
 * skipped.
 */
export const buildUniversalRows = (
  results: ProviderHomeResult[],
): UniversalRow[] => {
  type Entry = {result: ProviderHomeResult; category: HomePageData};
  const groups = new Map<string, Entry[]>();
  let maxRows = 0;
  for (const result of results) {
    const data = result.data || [];
    maxRows = Math.max(maxRows, data.length);
    for (const category of data) {
      const key = catalogKey(category.title) || category.filter;
      const list = groups.get(key) || [];
      if (!list.some(entry => entry.result === result)) {
        list.push({result, category});
      }
      groups.set(key, list);
    }
  }

  const tag = (post: Post, providerValue: string): Post =>
    post.provider ? post : {...post, provider: providerValue};

  const ordered: {
    key: string;
    title: string;
    filter: string;
    providerValue?: string;
    isLoading: boolean;
    error?: string;
    lists: Post[][];
  }[] = [];
  const emitted = new Set<string>();
  for (let index = 0; index < maxRows; index++) {
    for (const result of results) {
      const category = result.data?.[index];
      if (!category) continue;
      const groupKey = catalogKey(category.title) || category.filter;
      const group = groups.get(groupKey) || [];
      if (group.length >= 2) {
        if (emitted.has(groupKey)) continue;
        emitted.add(groupKey);
        ordered.push({
          key: 'all:' + groupKey,
          title: category.title,
          filter: category.filter,
          isLoading: group.some(entry => !!entry.category.isLoading),
          lists: group.map(entry =>
            (entry.category.Posts || []).map(post =>
              tag(post, entry.result.provider.value),
            ),
          ),
        });
      } else {
        const value = result.provider.value;
        ordered.push({
          key: 'one:' + value + ':' + category.filter + ':' + index,
          title: `${category.title} · ${result.provider.display_name}`,
          filter: category.filter,
          providerValue: value,
          isLoading: !!category.isLoading,
          error: category.error,
          lists: [(category.Posts || []).map(post => tag(post, value))],
        });
      }
    }
  }

  const seen = new Set<string>();
  const rows: UniversalRow[] = [];
  for (const row of ordered) {
    const posts: Post[] = [];
    const longest = Math.max(0, ...row.lists.map(list => list.length));
    for (let i = 0; i < longest; i++) {
      for (const list of row.lists) {
        const post = list[i];
        if (!post?.link) continue;
        const key = titleKey(post.title, post.link);
        if (seen.has(key)) continue;
        seen.add(key);
        posts.push(post);
      }
    }
    if (posts.length === 0 && !row.isLoading) continue;
    rows.push({
      key: row.key,
      title: row.title,
      filter: row.filter,
      posts,
      isLoading: row.isLoading && posts.length === 0,
      error: row.error,
      providerValue: row.providerValue,
    });
  }
  return rows;
};

type Combined = {data: (HomePageData[] | undefined)[]; loading: boolean[]};
const combineQueries = (
  queries: {data?: HomePageData[]; isLoading: boolean}[],
): Combined => ({
  data: queries.map(query => query.data),
  loading: queries.map(query => query.isLoading),
});

/** Loads every provider's home rows for the All providers home. */
export const useUniversalHomeData = (
  providers: ProviderExtension[],
  enabled: boolean,
) => {
  const queryClient = useQueryClient();
  const configs = useMemo(
    () => providers.map(provider => homeQueryConfig(provider, queryClient)),
    [providers, queryClient],
  );
  const combined = useQueries({
    queries: configs.map((config, index) => ({
      ...config.queryOptions,
      enabled: enabled && !!providers[index]?.value,
    })),
    combine: combineQueries,
  });
  const results = useMemo<ProviderHomeResult[]>(
    () =>
      providers.map((provider, index) => ({
        provider,
        data: combined.data[index],
        isLoading: !!combined.loading[index],
      })),
    [providers, combined],
  );
  const rows = useMemo(() => buildUniversalRows(results), [results]);
  const isLoading =
    rows.length === 0 && results.some(result => result.isLoading);
  const refetch = useCallback(
    () =>
      Promise.allSettled(
        configs.map(config =>
          queryClient.refetchQueries({queryKey: config.queryKey, exact: true}),
        ),
      ),
    [configs, queryClient],
  );
  return {rows, isLoading, refetch};
};
