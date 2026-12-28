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
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  async function loadNotes() {
    setLoading(true);
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setStatus('Lỗi đọc dữ liệu: ' + error.message);
    } else {
      setNotes(data || []);
      setStatus('');
    }
    setLoading(false);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const { error } = await supabase.from('notes').insert([{ title: title.trim() }]);
    if (error) {
      setStatus('Lỗi lưu dữ liệu: ' + error.message);
    } else {
      setTitle('');
      loadNotes();
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  return (
    <main className="mx-auto max-w-xl p-8 font-sans">
      <h1 className="text-2xl font-bold mb-4">Danh sách ghi chú (Supabase + Next.js)</h1>

      <form onSubmit={handleAdd} className="flex gap-2 mb-6">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nhập nội dung rồi bấm Thêm..."
          className="flex-1 rounded border px-3 py-2 text-black"
        />
        <button
          type="submit"
          className="rounded bg-black px-4 py-2 text-white hover:opacity-85"
        >
          Thêm
        </button>
      </form>

      {status && <p className="mb-4 text-sm text-red-600">{status}</p>}

      {loading ? (
        <p className="text-gray-500">Đang tải dữ liệu...</p>
      ) : notes.length === 0 ? (
        <p className="text-gray-500">Chưa có bản ghi nào. Hãy thêm dòng đầu tiên.</p>
      ) : (
        <ul className="space-y-2">
          {notes.map((item) => (
            <li key={item.id} className="rounded border p-3">
              {item.title}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
