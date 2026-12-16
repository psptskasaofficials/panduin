import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { uploadQuestionAssetToGitHub } from '../lib/githubQuestionAssets';
import { toUserFacingError } from '../lib/userFacingErrors';
import { BookOpen, ImagePlus, Link2, List, ListOrdered, Bold, Italic, Underline, Heading2, Heading3, Quote, Undo2, Redo2, Save, Trash2, Pencil, Eye, AlignLeft, AlignCenter, AlignRight, Table2 } from 'lucide-react';

type ArticleStatus = 'draft' | 'published';
interface Article {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content_html: string;
  category: string;
  featured_image_url: string | null;
  status: ArticleStatus;
  is_hero: boolean;
  hero_order: number | null;
  published_at: string | null;
  updated_at: string;
}

interface Props { adminSessionToken: string; }

const blank = {
  title: '', slug: '', excerpt: '', content_html: '', category: 'Berita',
  featured_image_url: '', status: 'draft' as ArticleStatus, is_hero: false, hero_order: 1,
};

function makeSlug(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 180);
}

function safeHtml(value: string) {
  return value
    .replace(/<\s*(script|style|iframe|object|embed|form)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*(javascript:|vbscript:|data:)[\s\S]*?\2/gi, '');
}

const toolbar = [
  { label: 'B', title: 'Tebal', command: 'bold', icon: Bold },
  { label: 'I', title: 'Miring', command: 'italic', icon: Italic },
  { label: 'U', title: 'Garis bawah', command: 'underline', icon: Underline },
  { label: 'H2', title: 'Subjudul', command: 'formatBlock', value: 'h2', icon: Heading2 },
  { label: 'H3', title: 'Judul kecil', command: 'formatBlock', value: 'h3', icon: Heading3 },
  { label: '•', title: 'Daftar bullet', command: 'insertUnorderedList', icon: List },
  { label: '1.', title: 'Daftar nomor', command: 'insertOrderedList', icon: ListOrdered },
  { label: '❝', title: 'Kutipan', command: 'formatBlock', value: 'blockquote', icon: Quote },
];

export function ArticleManager({ adminSessionToken }: Props) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [quickEditId, setQuickEditId] = useState<string | null>(null);
  const [quickForm, setQuickForm] = useState({ title: '', excerpt: '', category: 'Berita', status: 'draft' as ArticleStatus, is_hero: false, hero_order: 1 });
  const editorRef = useRef<HTMLDivElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const bodyImageInputRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc('admin_list_news_articles_secure', {
      p_session_token: adminSessionToken,
    });
    if (error || data?.success !== true) {
      setFeedback({ type: 'err', text: toUserFacingError(error || data?.message, 'Gagal memuat artikel.') });
    } else {
      setArticles(Array.isArray(data.articles) ? data.articles : []);
    }
    setLoading(false);
  };

  useEffect(() => { void load(); }, [adminSessionToken]);

  useEffect(() => {
    if (editorRef.current && !preview) editorRef.current.innerHTML = form.content_html;
  }, [editingId, preview]);

  const update = (key: keyof typeof blank, value: string | boolean | number) =>
    setForm((current) => ({ ...current, [key]: value }));

  const reset = () => {
    setEditingId(null);
    setFormOpen(false);
    setQuickEditId(null);
    setForm(blank);
    setFeedback(null);
    if (editorRef.current) editorRef.current.innerHTML = '';
  };

  const edit = (article: Article) => {
    setEditingId(article.id);
    setFormOpen(true);
    setQuickEditId(null);
    setForm({
      title: article.title, slug: article.slug, excerpt: article.excerpt || '',
      content_html: article.content_html || '', category: article.category || 'Berita',
      featured_image_url: article.featured_image_url || '', status: article.status,
      is_hero: Boolean(article.is_hero), hero_order: article.hero_order || 1,
    });
    setFeedback(null);
    setPreview(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };


  const startQuickEdit = (article: Article) => {
    setQuickEditId(article.id);
    setQuickForm({ title: article.title, excerpt: article.excerpt || '', category: article.category || 'Berita', status: article.status, is_hero: Boolean(article.is_hero), hero_order: article.hero_order || 1 });
    setFeedback(null);
  };

  const saveQuickEdit = async (article: Article) => {
    if (!quickForm.title.trim()) { setFeedback({ type: 'err', text: 'Judul artikel wajib diisi.' }); return; }
    setSaving(true);
    setFeedback(null);
    const { data, error } = await supabase.rpc('admin_upsert_news_article_secure', {
      p_session_token: adminSessionToken, p_article_id: article.id, p_title: quickForm.title.trim(),
      p_slug: article.slug, p_excerpt: quickForm.excerpt.trim(), p_content_html: article.content_html || '',
      p_category: quickForm.category, p_featured_image_url: article.featured_image_url || null,
      p_status: quickForm.status, p_is_hero: quickForm.is_hero,
      p_hero_order: quickForm.is_hero ? Number(quickForm.hero_order) : null,
    });
    if (error || data?.success !== true) setFeedback({ type: 'err', text: toUserFacingError(error || data?.message, 'Quick Edit gagal disimpan.') });
    else { setFeedback({ type: 'ok', text: 'Perubahan artikel berhasil disimpan.' }); setQuickEditId(null); await load(); }
    setSaving(false);
  };

  const uploadImage = async (file?: File, inline = false) => {
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const result = await uploadQuestionAssetToGitHub(file);
      if (!result.path || !result.path.startsWith('/assets/')) {
        throw new Error('Alamat gambar dari penyimpanan tidak valid.');
      }
      const assetUrl = 'https://raw.githubusercontent.com/psptskasaofficials/panduin/feat/pandu-tka-v1-1/public' + result.path;
      if (inline) {
        const editor = editorRef.current;
        if (!editor) return;
        editor.focus();
        document.execCommand('insertImage', false, assetUrl);
        update('content_html', safeHtml(editor.innerHTML));
      } else {
        update('featured_image_url', assetUrl);
      }
      setFeedback({ type: 'ok', text: 'Gambar berhasil diunggah dan dioptimalkan.' });
    } catch (error) {
      setFeedback({ type: 'err', text: toUserFacingError(error, 'Gagal mengunggah gambar.') });
    } finally {
      setUploading(false);
    }
  };

  const runCommand = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    if (editorRef.current) update('content_html', safeHtml(editorRef.current.innerHTML));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.slug.trim()) {
      setFeedback({ type: 'err', text: 'Judul dan slug wajib diisi.' });
      return;
    }
    const html = safeHtml(editorRef.current?.innerHTML || form.content_html);
    if (html.length > 280000) {
      setFeedback({ type: 'err', text: 'Konten terlalu besar. Kurangi gambar atau isi artikel.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    const { data, error } = await supabase.rpc('admin_upsert_news_article_secure', {
      p_session_token: adminSessionToken,
      p_article_id: editingId,
      p_title: form.title.trim(),
      p_slug: form.slug.trim(),
      p_excerpt: form.excerpt.trim(),
      p_content_html: html,
      p_category: form.category,
      p_featured_image_url: form.featured_image_url || null,
      p_status: form.status,
      p_is_hero: form.is_hero,
      p_hero_order: form.is_hero ? Number(form.hero_order) : null,
    });
    if (error || data?.success !== true) {
      setFeedback({ type: 'err', text: toUserFacingError(error || data?.message, 'Artikel gagal disimpan.') });
    } else {
      setFeedback({ type: 'ok', text: data.message || 'Artikel tersimpan.' });
      reset();
      await load();
    }
    setSaving(false);
  };

  const remove = async (article: Article) => {
    if (!window.confirm('Hapus artikel "' + article.title + '"?')) return;
    setSaving(true);
    const { data, error } = await supabase.rpc('admin_delete_news_article_secure', {
      p_session_token: adminSessionToken, p_article_id: article.id,
    });
    if (error || data?.success !== true) {
      setFeedback({ type: 'err', text: toUserFacingError(error || data?.message, 'Artikel gagal dihapus.') });
    } else {
      setFeedback({ type: 'ok', text: 'Artikel berhasil dihapus.' });
      if (editingId === article.id) reset();
      await load();
    }
    setSaving(false);
  };

  const toolbarButton = (item: typeof toolbar[number]) => (
    <button key={item.command + item.label} type="button" title={item.title}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => runCommand(item.command, item.value)}
      className="h-9 min-w-9 rounded-lg border border-slate-200 bg-white px-2 text-sm font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700">
      {item.label}
    </button>
  );

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><BookOpen className="h-5 w-5 text-blue-700" /> Berita & Artikel</h2>
          <p className="mt-1 text-sm text-slate-500">Buat artikel, terbitkan, dan pilih maksimal tiga artikel untuk carousel beranda.</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">{articles.length} artikel</span>
      </header>

      {feedback && <div role="status" className={`rounded-xl px-4 py-3 text-sm ${feedback.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{feedback.text}</div>}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-slate-900">Daftar Artikel</h3><button type="button" onClick={() => { reset(); setFormOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-800">+ New Post</button></div>
        {loading ? <p className="py-6 text-center text-sm text-slate-400">Memuat artikel…</p> : articles.length === 0 ? <p className="py-6 text-center text-sm text-slate-400">Belum ada artikel.</p> : (
          <div className="divide-y divide-slate-100">
            {articles.map((article) => <div key={article.id} className="flex flex-wrap items-center gap-3 py-3">
              {article.featured_image_url ? <img src={article.featured_image_url} alt="" className="h-14 w-20 rounded-lg object-cover" /> : <div className="grid h-14 w-20 place-items-center rounded-lg bg-slate-100 text-slate-400"><ImagePlus className="h-5 w-5" /></div>}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">{article.title}</p>
                <p className="mt-0.5 text-xs text-slate-500">/{article.slug} · {article.category}</p>
                <div className="mt-1 flex flex-wrap gap-1.5"><span className={`rounded px-2 py-0.5 text-[10px] font-bold ${article.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{article.status === 'published' ? 'Published' : 'Draft'}</span>{article.is_hero && <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">Hero #{article.hero_order}</span>}</div>
              </div>
              {quickEditId === article.id && <div className="w-full rounded-xl border border-blue-200 bg-blue-50/50 p-3">
                <p className="mb-2 text-xs font-extrabold text-slate-800">Quick Edit</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label className="text-[11px] font-bold text-slate-600">Judul<input value={quickForm.title} onChange={(e) => setQuickForm(v => ({ ...v, title: e.target.value }))} maxLength={180} className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" /></label>
                  <label className="text-[11px] font-bold text-slate-600">Kategori<select value={quickForm.category} onChange={(e) => setQuickForm(v => ({ ...v, category: e.target.value }))} className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">{['Berita','Pengumuman','Kegiatan','Informasi'].map(x => <option key={x}>{x}</option>)}</select></label>
                  <label className="text-[11px] font-bold text-slate-600 sm:col-span-2">Ringkasan<textarea rows={2} maxLength={320} value={quickForm.excerpt} onChange={(e) => setQuickForm(v => ({ ...v, excerpt: e.target.value }))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" /></label>
                  <label className="text-[11px] font-bold text-slate-600">Status<select value={quickForm.status} onChange={(e) => setQuickForm(v => ({ ...v, status: e.target.value as ArticleStatus }))} className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"><option value="draft">Draft</option><option value="published">Terbitkan</option></select></label>
                  <div className="flex flex-wrap items-center gap-3 pt-5"><label className="flex items-center gap-2 text-xs font-semibold text-slate-700"><input type="checkbox" checked={quickForm.is_hero} onChange={(e) => setQuickForm(v => ({ ...v, is_hero: e.target.checked }))} /> Hero</label>{quickForm.is_hero && <select aria-label="Urutan Hero" value={quickForm.hero_order} onChange={(e) => setQuickForm(v => ({ ...v, hero_order: Number(e.target.value) }))} className="min-h-9 rounded-lg border border-slate-300 bg-white px-2 text-xs">{[1,2,3].map(n => <option key={n} value={n}>Hero #{n}</option>)}</select>}</div>
                </div>
                <div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => setQuickEditId(null)} className="min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-600">Batal</button><button type="button" disabled={saving} onClick={() => void saveQuickEdit(article)} className="min-h-9 rounded-lg bg-blue-700 px-3 text-xs font-bold text-white disabled:opacity-50">{saving ? 'Menyimpan…' : 'Simpan Quick Edit'}</button></div>
              </div>}
              <div className="flex gap-1"><button type="button" onClick={() => startQuickEdit(article)} title="Quick Edit" className="grid h-10 w-10 place-items-center rounded-lg bg-blue-50 text-blue-700"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => edit(article)} title="Edit lengkap" className="rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50">Edit</button><button type="button" disabled={saving} onClick={() => void remove(article)} title="Hapus" className="grid h-10 w-10 place-items-center rounded-lg bg-rose-50 text-rose-700 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div>
            </div>)}
          </div>
        )}
      </section>

      {formOpen && <form onSubmit={save} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h3 className="font-bold text-slate-900">{editingId ? 'Edit Artikel' : 'Tulis Artikel Baru'}</h3>
          <button type="button" onClick={() => setPreview((value) => !value)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"><Eye className="h-4 w-4" />{preview ? 'Kembali ke Editor' : 'Pratinjau'}</button>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Judul Artikel *</label>
          <input required maxLength={180} value={form.title} onChange={(e) => {
            const title = e.target.value;
            setForm((current) => ({ ...current, title, slug: editingId ? current.slug : makeSlug(title) }));
          }} className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold" placeholder="Masukkan judul artikel" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Slug / URL</label>
            <input required value={form.slug} onChange={(e) => update('slug', makeSlug(e.target.value))} className="min-h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
            <p className="mt-1 text-[11px] text-slate-400">app.kitapandu.id/berita/{form.slug || 'judul-artikel'}</p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Kategori</label>
            <select value={form.category} onChange={(e) => update('category', e.target.value)} className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
              {['Berita', 'Pengumuman', 'Kegiatan', 'Informasi'].map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Ringkasan</label>
          <textarea maxLength={320} rows={2} value={form.excerpt} onChange={(e) => update('excerpt', e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" placeholder="Ringkasan singkat untuk kartu berita dan Hero Announcement" />
          <p className="mt-1 text-right text-[11px] text-slate-400">{form.excerpt.length}/320</p>
        </div>

        <div className="rounded-xl border border-slate-200 p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700">Gambar Utama (Featured Image)</label>
            <button type="button" disabled={uploading} onClick={() => coverInputRef.current?.click()} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-blue-50 px-3 text-xs font-bold text-blue-700 disabled:opacity-50"><ImagePlus className="h-4 w-4" />{uploading ? 'Mengunggah…' : 'Upload Gambar'}</button>
            <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { void uploadImage(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
          {form.featured_image_url ? <div className="flex items-center gap-3"><img src={form.featured_image_url} alt="Featured" className="h-20 w-32 rounded-lg border border-slate-200 object-cover" /><button type="button" onClick={() => update('featured_image_url', '')} className="text-xs font-bold text-rose-600">Hapus gambar</button></div> : <p className="text-xs text-slate-400">Belum ada gambar utama. Upload gambar WebP akan dikompresi di browser sebelum disimpan.</p>}
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">Isi Artikel</label>
          {preview ? (
            <article className="prose prose-sm max-w-none rounded-xl border border-slate-200 bg-slate-50 p-4" dangerouslySetInnerHTML={{ __html: safeHtml(form.content_html) }} />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-300">
              <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-2">
                {toolbar.map(toolbarButton)}
                <span className="mx-1 h-6 border-l border-slate-300" />
                <button type="button" title="Undo" onMouseDown={(e) => e.preventDefault()} onClick={() => runCommand('undo')} className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600"><Undo2 className="mx-auto h-4 w-4" /></button>
                <button type="button" title="Redo" onMouseDown={(e) => e.preventDefault()} onClick={() => runCommand('redo')} className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600"><Redo2 className="mx-auto h-4 w-4" /></button>
                <button type="button" title="Rata kiri" onMouseDown={(e) => e.preventDefault()} onClick={() => runCommand('justifyLeft')} className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600"><AlignLeft className="mx-auto h-4 w-4" /></button>
                <button type="button" title="Rata tengah" onMouseDown={(e) => e.preventDefault()} onClick={() => runCommand('justifyCenter')} className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600"><AlignCenter className="mx-auto h-4 w-4" /></button>
                <button type="button" title="Rata kanan" onMouseDown={(e) => e.preventDefault()} onClick={() => runCommand('justifyRight')} className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600"><AlignRight className="mx-auto h-4 w-4" /></button>
                <button type="button" title="Sisipkan tautan" onClick={() => { const url = window.prompt('Masukkan URL tautan (https://)'); if (url && /^https:\/\//i.test(url)) runCommand('createLink', url); }} className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600"><Link2 className="mx-auto h-4 w-4" /></button>
                <button type="button" title="Sisipkan tabel sederhana" onMouseDown={(e) => e.preventDefault()} onClick={() => { const rows = Math.min(5, Math.max(1, Number(window.prompt('Jumlah baris (1–5)', '2')) || 2)); const cols = Math.min(5, Math.max(1, Number(window.prompt('Jumlah kolom (1–5)', '2')) || 2)); const html = '<table><tbody>' + Array.from({length: rows}, () => '<tr>' + Array.from({length: cols}, () => '<td>Isi sel</td>').join('') + '</tr>').join('') + '</tbody></table>'; runCommand('insertHTML', html); }} className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600"><Table2 className="mx-auto h-4 w-4" /></button>
                <button type="button" title="Sisipkan gambar" onClick={() => bodyImageInputRef.current?.click()} disabled={uploading} className="h-9 w-9 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-50"><ImagePlus className="mx-auto h-4 w-4" /></button>
                <input ref={bodyImageInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { void uploadImage(e.target.files?.[0], true); e.target.value = ''; }} />
              </div>
              <div ref={editorRef} contentEditable suppressContentEditableWarning onInput={(e) => update('content_html', safeHtml(e.currentTarget.innerHTML))} className="min-h-[280px] max-h-[560px] overflow-y-auto p-4 text-sm leading-7 outline-none [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-bold [&_p]:mb-3 [&_ul]:ml-5 [&_ul]:list-disc [&_ol]:ml-5 [&_ol]:list-decimal [&_blockquote]:border-l-4 [&_blockquote]:border-blue-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-lg" data-placeholder="Mulai menulis artikel di sini…" />
            </div>
          )}
          <p className="mt-1 text-[11px] text-slate-400">Editor visual ringan. Gambar dioptimalkan di browser; maksimum konten 300 KB.</p>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.is_hero} onChange={(e) => update('is_hero', e.target.checked)} /> Tampilkan di Hero Announcement</label>
          {form.is_hero && <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">Urutan Hero <select value={form.hero_order} onChange={(e) => update('hero_order', Number(e.target.value))} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5">{[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>}
          <label className="text-xs font-bold text-slate-700">Status Publikasi
            <select value={form.status} onChange={(e) => update('status', e.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm">
              <option value="draft">Draft</option><option value="published">Terbitkan</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
          {editingId && <button type="button" onClick={reset} className="min-h-10 rounded-xl border border-slate-300 px-4 text-sm font-bold text-slate-600">Batal</button>}
          <button type="submit" disabled={saving || uploading} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-bold text-white disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Menyimpan…' : form.status === 'published' ? 'Simpan & Terbitkan' : 'Simpan Draft'}</button>
        </div>
      </form>}
    </section>
  );
}
