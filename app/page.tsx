'use client';

import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

type Note = {
  id: string;
  user_id: string | null;
  title: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
};

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [notes, setNotes] = useState<Note[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingContent, setEditingContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  async function loadNotes(currentUserId?: string) {
    const uid = currentUserId || user?.id;
    if (!uid) {
      setNotes([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', uid)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      setStatus('Lỗi tải dữ liệu: ' + error.message);
    } else {
      setNotes(data || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const currentUser = data.session?.user ?? null;
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        loadNotes(currentUser.id);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      setAuthReady(true);
      setEditingId(null);
      setEditingTitle('');
      setEditingContent('');
      if (currentUser) {
        loadNotes(currentUser.id);
      } else {
        setNotes([]);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password || authLoading) return;

    setAuthLoading(true);
    setStatus('');

    if (authMode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      setAuthLoading(false);
      if (error) {
        setStatus('Lỗi đăng nhập: ' + error.message);
        return;
      }
      setPassword('');
      setStatus('Đã đăng nhập thành công.');
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
      });
      setAuthLoading(false);
      if (error) {
        setStatus('Lỗi đăng ký: ' + error.message);
        return;
      }
      setPassword('');
      if (data.session) {
        setStatus('Đã đăng ký và đăng nhập thành công.');
      } else {
        setStatus('Đã tạo tài khoản. Kiểm tra hộp thư email để xác nhận (nếu có bật xác nhận email).');
      }
    }
  }

  async function handleLogout() {
    if (saving || authLoading) return;
    setAuthLoading(true);
    const { error } = await supabase.auth.signOut();
    setAuthLoading(false);
    if (error) {
      setStatus('Lỗi đăng xuất: ' + error.message);
      return;
    }
    setSearch('');
    setStatus('Đã đăng xuất.');
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !user || saving) return;

    setSaving(true);
    const { error } = await supabase.from('notes').insert([
      {
        user_id: user.id,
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
    await loadNotes(user.id);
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
    if (!cleanTitle || !user || saving) return;

    setSaving(true);
    const { error } = await supabase
      .from('notes')
      .update({
        title: cleanTitle,
        content: cleanContent,
      })
      .eq('id', id)
      .eq('user_id', user.id);
    setSaving(false);

    if (error) {
      setStatus('Lỗi cập nhật ghi chú: ' + error.message);
      return;
    }

    cancelEdit();
    setStatus('Đã cập nhật ghi chú.');
    await loadNotes(user.id);
  }

  async function handleTogglePin(note: Note) {
    if (!user || saving) return;

    const nextPinned = !note.is_pinned;
    setSaving(true);
    const { error } = await supabase
      .from('notes')
      .update({ is_pinned: nextPinned })
      .eq('id', note.id)
      .eq('user_id', user.id);
    setSaving(false);

    if (error) {
      setStatus('Lỗi cập nhật ghim: ' + error.message);
      return;
    }

    setStatus(nextPinned ? 'Đã ghim ghi chú lên đầu.' : 'Đã bỏ ghim ghi chú.');
    await loadNotes(user.id);
  }

  async function handleDelete(id: string) {
    if (!user || saving) return;

    setSaving(true);
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    setSaving(false);

    if (error) {
      setStatus('Lỗi xóa ghi chú: ' + error.message);
      return;
    }

    if (editingId === id) {
      cancelEdit();
    }
    setStatus('Đã xóa ghi chú.');
    await loadNotes(user.id);
  }

  const keyword = search.trim().toLowerCase();
  const filteredNotes = notes.filter(
    (item) =>
      item.title.toLowerCase().includes(keyword) ||
      (item.content || '').toLowerCase().includes(keyword)
  );

  return (
    <main className="mx-auto max-w-2xl p-8 font-sans">
      <h1 className="text-2xl font-bold mb-6">Quản lý ghi chú (Next.js + Supabase Auth)</h1>

      {status && <p className="mb-4 text-sm text-blue-700">{status}</p>}

      {!authReady ? (
        <p className="text-gray-500">Đang kiểm tra phiên đăng nhập...</p>
      ) : !user ? (
        <section className="rounded border p-6 space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setStatus('');
              }}
              className={`rounded px-3 py-1.5 text-sm font-medium ${
                authMode === 'login' ? 'bg-black text-white' : 'border'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setStatus('');
              }}
              className={`rounded px-3 py-1.5 text-sm font-medium ${
                authMode === 'register' ? 'bg-black text-white' : 'border'
              }`}
            >
              Đăng ký
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email..."
              className="w-full rounded border px-3 py-2 text-black"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu (tối thiểu 6 ký tự)..."
              className="w-full rounded border px-3 py-2 text-black"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="rounded bg-black px-4 py-2 text-white hover:opacity-85 disabled:opacity-50"
            >
              {authLoading
                ? 'Đang xử lý...'
                : authMode === 'login'
                ? 'Đăng nhập'
                : 'Tạo tài khoản'}
            </button>
          </form>
        </section>
      ) : (
        <>
          <div className="mb-6 flex items-center justify-between gap-3 rounded border p-3 text-sm">
            <span className="truncate">
              Tài khoản: <strong>{user.email}</strong>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={authLoading}
              className="shrink-0 rounded border px-3 py-1 hover:bg-gray-100 disabled:opacity-50"
            >
              Đăng xuất
            </button>
          </div>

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

          {loading ? (
            <p className="text-gray-500">Đang tải danh sách ghi chú...</p>
          ) : filteredNotes.length === 0 ? (
            <p className="text-gray-500">Chưa có ghi chú nào hoặc không khớp từ khóa.</p>
          ) : (
            <ul className="space-y-3">
              {filteredNotes.map((item) => {
                const isEditing = editingId === item.id;
                const itemClass = item.is_pinned
                  ? 'rounded border p-4 border-amber-500 bg-amber-50/40'
                  : 'rounded border p-4';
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
        </>
      )}
    </main>
  );
}
