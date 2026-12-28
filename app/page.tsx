'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Note = {
  id: string;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
};

export default function HomePage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingContent, setEditingContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  async function loadNotes() {
    setLoading(true);
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      setStatus('Lỗi tải dữ liệu: ' + error.message);
    } else {
      setNotes(data || []);
      setStatus('');
    }
    setLoading(false);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || saving) return;

    setSaving(true);
    const { error } = await supabase.from('notes').insert([
      {
        title: cleanTitle,
        content: cleanContent,
        is_pinned: false,
      },
    ]);
    setSaving(false);

    if (error) {
      setStatus('Lỗi thêm ghi chú: ' + error.message);
      return;
    }

    setTitle('');
    setContent('');
    setStatus('Đã thêm ghi chú.');
    await loadNotes();
  }

  function startEdit(note: Note) {
    setEditingId(note.id);
    setEditingTitle(note.title);
    setEditingContent(note.content || '');
    setStatus('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingTitle('');
    setEditingContent('');
  }

  async function handleUpdate(id: string) {
    const cleanTitle = editingTitle.trim();
    const cleanContent = editingContent.trim();
    if (!cleanTitle || saving) return;

    setSaving(true);
    const { error } = await supabase
      .from('notes')
      .update({
        title: cleanTitle,
        content: cleanContent,
      })
      .eq('id', id);
    setSaving(false);

    if (error) {
      setStatus('Lỗi cập nhật ghi chú: ' + error.message);
      return;
    }

    cancelEdit();
    setStatus('Đã cập nhật ghi chú.');
    await loadNotes();
  }

  async function handleTogglePin(note: Note) {
    if (saving) return;

    const nextPinned = !note.is_pinned;
    setSaving(true);
    const { error } = await supabase
      .from('notes')
      .update({ is_pinned: nextPinned })
      .eq('id', note.id);
    setSaving(false);

    if (error) {
      setStatus('Lỗi cập nhật ghim: ' + error.message);
      return;
    }

    setStatus(nextPinned ? 'Đã ghim ghi chú lên đầu.' : 'Đã bỏ ghim ghi chú.');
    await loadNotes();
  }

  async function handleDelete(id: string) {
    if (saving) return;

    setSaving(true);
    const { error } = await supabase.from('notes').delete().eq('id', id);
    setSaving(false);

    if (error) {
      setStatus('Lỗi xóa ghi chú: ' + error.message);
      return;
    }

    if (editingId === id) {
      cancelEdit();
    }
    setStatus('Đã xóa ghi chú.');
    await loadNotes();
  }

  useEffect(() => {
    loadNotes();
  }, []);

  const keyword = search.trim().toLowerCase();
  const filteredNotes = notes.filter(
    (item) =>
      item.title.toLowerCase().includes(keyword) ||
      (item.content || '').toLowerCase().includes(keyword)
  );

  return (
    <main className="mx-auto max-w-2xl p-8 font-sans">
      <h1 className="text-2xl font-bold mb-6">Quản lý ghi chú (Next.js + Supabase)</h1>

      <form onSubmit={handleAdd} className="space-y-2 mb-4 rounded border p-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tiêu đề ghi chú..."
          className="w-full rounded border px-3 py-2 text-black"
        />
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Nội dung chi tiết (tùy chọn)..."
          rows={3}
          className="w-full rounded border px-3 py-2 text-black"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-black px-4 py-2 text-white hover:opacity-85 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : 'Thêm ghi chú'}
          </button>
        </div>
      </form>

      <div className="mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tiêu đề hoặc nội dung chi tiết..."
          className="w-full rounded border px-3 py-2 text-black"
        />
      </div>

      {status && <p className="mb-4 text-sm text-blue-700">{status}</p>}

      {loading ? (
        <p className="text-gray-500">Đang tải danh sách ghi chú...</p>
      ) : filteredNotes.length === 0 ? (
        <p className="text-gray-500">Không có ghi chú nào khớp.</p>
      ) : (
        <ul className="space-y-3">
          {filteredNotes.map((item) => {
            const isEditing = editingId === item.id;
            const itemClass = item.is_pinned ? 'rounded border p-4 border-amber-500 bg-amber-50/40' : 'rounded border p-4';
            return (
              <li key={item.id} className={itemClass}>
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="w-full rounded border px-2 py-1 text-black"
                    />
                    <textarea
                      value={editingContent}
                      onChange={(e) => setEditingContent(e.target.value)}
                      rows={3}
                      className="w-full rounded border px-2 py-1 text-black"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdate(item.id)}
                        disabled={saving}
                        className="rounded bg-black px-3 py-1 text-sm text-white hover:opacity-85 disabled:opacity-50"
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="rounded border px-3 py-1 text-sm hover:bg-gray-100"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {item.is_pinned && (
                          <span className="rounded bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-950">
                            Đã ghim
                          </span>
                        )}
                        <h2 className="font-semibold break-words">{item.title}</h2>
                      </div>
                      {item.content && (
                        <p className="mt-1 whitespace-pre-line text-sm text-gray-700 break-words">
                          {item.content}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(item)}
                        disabled={saving}
                        className="rounded border px-3 py-1 text-sm hover:bg-gray-100 disabled:opacity-50"
                      >
                        {item.is_pinned ? 'Bỏ ghim' : 'Ghim'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="rounded border px-3 py-1 text-sm hover:bg-gray-100"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={saving}
                        className="rounded border border-red-600 px-3 py-1 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
