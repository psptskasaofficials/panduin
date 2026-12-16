import { useEffect, useState } from 'react';
import { ArrowLeft, CalendarDays, BookOpen, LoaderCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Props { slug: string; }

function cleanArticleHtml(value: string) {
  return value
    .replace(/<\s*(script|style|iframe|object|embed|form)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*(javascript:|vbscript:|data:)[\s\S]*?\2/gi, '');
}

export function NewsArticlePage({ slug }: Props) {
  const [article, setArticle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadArticle = async () => {
      try {
        const { data, error: rpcError } = await supabase.rpc('public_get_news_article', { p_slug: slug });
        if (!active) return;
        if (rpcError || data?.success !== true || !data?.article) {
          setError('Artikel tidak ditemukan atau belum diterbitkan.');
        } else {
          setArticle(data.article);
        }
      } catch {
        if (active) setError('Artikel belum dapat dimuat. Periksa koneksi lalu coba kembali.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadArticle();
    return () => { active = false; };
  }, [slug]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-[#1868DB] text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="/" className="inline-flex items-center gap-2 text-sm font-bold text-white/95 hover:text-white"><ArrowLeft className="h-4 w-4" /> Kembali ke Beranda</a>
          <span className="text-xs font-extrabold tracking-wide">PANDU TKA</span>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-slate-500"><LoaderCircle className="h-5 w-5 animate-spin" /> Memuat artikel…</div>
        ) : error ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><BookOpen className="mx-auto h-8 w-8 text-slate-300" /><h1 className="mt-3 text-lg font-bold">Artikel tidak tersedia</h1><p className="mt-2 text-sm text-slate-500">{error}</p><a href="/" className="mt-5 inline-flex rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white">Kembali</a></section>
        ) : article ? (
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {article.featured_image_url && <img src={article.featured_image_url} alt={article.title} className="max-h-[420px] w-full bg-slate-100 object-cover" />}
            <div className="px-5 py-7 sm:px-10 sm:py-10">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-blue-700"><span className="rounded-full bg-blue-50 px-3 py-1">{article.category}</span>{article.published_at && <span className="inline-flex items-center gap-1 text-slate-500"><CalendarDays className="h-3.5 w-3.5" />{new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(article.published_at))}</span>}</div>
              <h1 className="mt-4 text-2xl font-extrabold leading-tight text-slate-900 sm:text-4xl">{article.title}</h1>
              {article.excerpt && <p className="mt-4 border-l-4 border-blue-200 pl-4 text-base leading-relaxed text-slate-600">{article.excerpt}</p>}
              <div className="article-content mt-8 text-[15px] leading-8 text-slate-700 [&_h2]:mb-3 [&_h2]:mt-7 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-xl [&_h3]:font-bold [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:ml-6 [&_ul]:list-disc [&_ol]:mb-4 [&_ol]:ml-6 [&_ol]:list-decimal [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-blue-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-xl [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-slate-200 [&_th]:border [&_th]:border-slate-200 [&_th]:bg-slate-50 [&_td]:p-2 [&_th]:p-2" dangerouslySetInnerHTML={{ __html: cleanArticleHtml(article.content_html || '') }} />
            </div>
          </article>
        ) : null}
      </div>
    </main>
  );
}
