import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/native';

import { fetchF1News } from '@/lib/api/news';

const RSS_TO_JSON = 'https://api.rss2json.com/v1/api.json';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function item(link: string, pubDate: string, title = 'Titre') {
  return { title, link, pubDate, description: '', content: '', thumbnail: '', enclosure: {}, author: '' };
}

// Chaque flux RSS est demandé au convertisseur avec son adresse en paramètre.
function feedsAnswer(byFeed: Record<string, unknown>) {
  server.use(
    http.get(RSS_TO_JSON, ({ request }) => {
      const feed = new URL(request.url).searchParams.get('rss_url') ?? '';
      const key = Object.keys(byFeed).find((k) => feed.includes(k));
      return key ? HttpResponse.json(byFeed[key] as Record<string, unknown>) : HttpResponse.json({ status: 'ok', items: [] });
    }),
  );
}

describe('fetchF1News', () => {
  it('fusionne les flux et trie du plus récent au plus ancien', async () => {
    feedsAnswer({
      motorsport: { status: 'ok', items: [item('https://a.test/1', '2026-03-01 10:00:00')] },
      f1only: { status: 'ok', items: [item('https://b.test/2', '2026-03-03 10:00:00')] },
      nextgen: { status: 'ok', items: [item('https://c.test/3', '2026-03-02 10:00:00')] },
    });

    const news = await fetchF1News();

    expect(news.results.map((a) => a.link)).toEqual(['https://b.test/2', 'https://c.test/3', 'https://a.test/1']);
    expect(news.totalResults).toBe(3);
  });

  it('ne garde qu’une fois un article présent dans deux flux', async () => {
    feedsAnswer({
      motorsport: { status: 'ok', items: [item('https://a.test/1', '2026-03-01 10:00:00')] },
      f1only: { status: 'ok', items: [item('https://a.test/1', '2026-03-01 10:00:00')] },
    });

    expect((await fetchF1News()).results).toHaveLength(1);
  });

  it('nettoie le HTML des titres', async () => {
    feedsAnswer({
      motorsport: { status: 'ok', items: [item('https://a.test/1', '2026-03-01', '<b>Verstappen</b> &amp; Hamilton')] },
    });

    expect((await fetchF1News()).results[0].title).toBe('Verstappen & Hamilton');
  });

  it('affiche les autres flux si l’un est en panne', async () => {
    server.use(
      http.get(RSS_TO_JSON, ({ request }) => {
        const feed = new URL(request.url).searchParams.get('rss_url') ?? '';
        if (feed.includes('motorsport')) return new HttpResponse(null, { status: 500 });
        if (feed.includes('f1only')) return HttpResponse.error();
        return HttpResponse.json({ status: 'ok', items: [item('https://c.test/3', '2026-03-02')] });
      }),
    );

    expect((await fetchF1News()).results.map((a) => a.link)).toEqual(['https://c.test/3']);
  });
});
