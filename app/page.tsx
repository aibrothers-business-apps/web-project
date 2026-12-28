'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Note = {
  id: string;
  title: string;
  created_at: string;
};

export default function HomePage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  async function loadNotes() {
    setLoading(true);
    const { data, error } = await supabase
      .from('notes')
      .select('*')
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
    if (!cleanTitle || saving) return;

    setSaving(true);
    const { error } = await supabase.from('notes').insert([{ title: cleanTitle }]);
    setSaving(false);

    if (error) {
      setStatus('Lỗi thêm ghi chú: ' + error.message);
      return;
    }

    setTitle('');
    setStatus('Đã thêm ghi chú.');
    await loadNotes();
  }

  function startEdit(note: Note) {
    setEditingId(note.id);
    setEditingTitle(note.title);
    setStatus('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingTitle('');
  }

  async function handleUpdate(id: string) {
    const cleanTitle = editingTitle.trim();
    if (!cleanTitle || saving) return;

    setSaving(true);
    const { error } = await supabase
      .from('notes')
      .update({ title: cleanTitle })
      .eq('id', id);
    setSaving(false);

    if (error) {
      setStatus('Lỗi cập nhật ghi chú: ' + error.message);
      return;
    }

    setEditingId(null);
    setEditingTitle('');
    setStatus('Đã cập nhật ghi chú.');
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

  const filteredNotes = notes.filter((item) =>
    item.title.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <main className="mx-auto max-w-2xl p-8 font-sans">
      <h1 className="text-2xl font-bold mb-6">Quản lý ghi chú (Next.js + Supabase)</h1>

      <form onSubmit={handleAdd} className="flex gap-2 mb-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nhập ghi chú mới..."
          className="flex-1 rounded border px-3 py-2 text-black"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-black px-4 py-2 text-white hover:opacity-85 disabled:opacity-50"
        >
          {saving ? 'Đang lưu...' : 'Thêm'}
        </button>
      </form>

      <div className="mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm nhanh theo từ khóa..."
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
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 rounded border p-3"
              >
                {isEditing ? (
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    className="flex-1 rounded border px-2 py-1 text-black"
                  />
                ) : (
                  <span className="flex-1 break-words">{item.title}</span>
                )}

                <div className="flex shrink-0 gap-2">
                  {isEditing ? (
                    <>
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
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
