jest.mock('../src/lib/hooks/useHomePageData', () => ({homeQueryConfig: jest.fn()}));
jest.mock('@tanstack/react-query', () => ({useQueries: jest.fn(), useQueryClient: jest.fn()}));

import {buildUniversalRows, titleKey} from '../src/gamma/universalHome';

const provider = (value: string) =>
  ({value, display_name: value.toUpperCase()}) as any;
const post = (title: string, link: string) => ({title, link, image: ''});

describe('GammaTV All providers home', () => {
  it('treats release variants of one title as the same title', () => {
    expect(titleKey('The Mentalist (2008) Season 1 Hindi 1080p WEB-DL', 'a')).toBe(
      titleKey('The Mentalist S01 [Dual Audio] 720p', 'b'),
    );
    expect(titleKey('Dune Part Two', 'a')).not.toBe(titleKey('Dune', 'b'));
  });

  it('mixes shared catalogs, keeps others per provider, and shows each title once', () => {
    const rows = buildUniversalRows([
      {
        provider: provider('a'),
        isLoading: false,
        data: [
          {title: 'Trending', filter: 't', Posts: [post('Dune 2021 1080p', 'a1'), post('Heat', 'a2')]},
          {title: 'Anime', filter: 'an', Posts: [post('Heat', 'a3'), post('Akira', 'a4')]},
        ],
      },
      {
        provider: provider('b'),
        isLoading: false,
        data: [
          {title: 'trending', filter: 'tr', Posts: [post('Dune (2021) Hindi', 'b1'), post('Ronin', 'b2')]},
        ],
      },
    ]);
    expect(rows.map(row => row.title)).toEqual(['Trending', 'Anime · A']);
    expect(rows[0].providerValue).toBeUndefined();
    expect(rows[0].posts.map(p => p.link)).toEqual(['a1', 'a2', 'b2']);
    expect(rows[0].posts.map(p => p.provider)).toEqual(['a', 'a', 'b']);
    expect(rows[1].providerValue).toBe('a');
    expect(rows[1].posts.map(p => p.link)).toEqual(['a4']);
  });
});
