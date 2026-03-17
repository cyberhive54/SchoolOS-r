'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, ChevronLeft, GripVertical } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';

interface ClassItem {
  id: string;
  name: string;
  order_index: number;
}

function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-3 animate-pulse">
      <div className="w-5 h-5 bg-slate-100 rounded" />
      <div className="flex-1 h-4 bg-slate-100 rounded w-32" />
      <div className="w-16 h-6 bg-slate-100 rounded" />
    </div>
  );
}

export default function ClassesPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<ClassItem | null>(null);
  const [form, setForm] = useState({ name: '', order_index: '' });
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ClassItem[]>('/academics/classes');
      setClasses(res.data ?? []);
    } catch {
      toast.error('Failed to load classes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function openCreate() {
    setEditItem(null);
    setForm({ name: '', order_index: String(classes.length) });
    setShowForm(true);
  }

  function openEdit(c: ClassItem) {
    setEditItem(c);
    setForm({ name: c.name, order_index: String(c.order_index) });
    setShowForm(true);
  }

  async function handleSave() {
    if (!form.name.trim()) { toast.error('Class name is required'); return; }
    setSaving(true);
    try {
      const payload = { name: form.name.trim(), order_index: Number(form.order_index) || 0 };
      if (editItem) {
        await apiClient.patch(`/academics/classes/${editItem.id}`, payload);
        toast.success('Class updated');
      } else {
        await apiClient.post('/academics/classes', payload);
        toast.success('Class created');
      }
      setShowForm(false);
      void load();
    } catch (e: unknown) {
      toast.error((e as Error).message ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiClient.delete(`/academics/classes/${id}`);
      toast.success('Class deleted');
      setDeleteId(null);
      void load();
    } catch (e: unknown) {
      toast.error((e as Error).message ?? 'Delete failed');
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push('/academics')} className="p-1 rounded hover:bg-slate-100 transition-colors">
          <ChevronLeft size={20} className="text-slate-500" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900">Classes</h1>
          <p className="text-slate-500 mt-0.5 text-sm">Manage grade levels</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-medium hover:opacity-90"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          <Plus size={16} /> Add Class
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5 shadow-sm">
          <h3 className="font-semibold text-slate-900 mb-4">{editItem ? 'Edit Class' : 'New Class'}</h3>
          <div className="grid grid-cols-2 gap-4 max-w-sm">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Class Name <span className="text-red-500">*</span></label>
              <input
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Grade 6"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                onKeyDown={(e) => e.key === 'Enter' && void handleSave()}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Order</label>
              <input
                type="number"
                min={0}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={form.order_index}
                onChange={(e) => setForm((f) => ({ ...f, order_index: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={() => void handleSave()} disabled={saving} className="px-4 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-60" style={{ backgroundColor: 'var(--color-primary)' }}>
              {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
            </button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        {loading
          ? <div className="divide-y divide-slate-50">{Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}</div>
          : classes.length === 0
          ? (
            <div className="py-12 text-center text-slate-400">
              <p className="font-medium">No classes yet</p>
              <p className="text-xs mt-1">Add your first class to get started</p>
            </div>
          )
          : (
            <ul className="divide-y divide-slate-50">
              {classes.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors group">
                  <GripVertical size={16} className="text-slate-300" />
                  <span className="flex-1 font-medium text-slate-900">{c.name}</span>
                  <span className="text-xs text-slate-400 mr-2">#{c.order_index}</span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(c)} className="p-1.5 rounded hover:bg-slate-100 text-slate-500"><Pencil size={14} /></button>
                    {deleteId === c.id
                      ? <span className="flex items-center gap-1 text-xs">
                          <button onClick={() => void handleDelete(c.id)} className="px-2 py-0.5 bg-red-600 text-white rounded text-xs">Yes</button>
                          <button onClick={() => setDeleteId(null)} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs">No</button>
                        </span>
                      : <button onClick={() => setDeleteId(c.id)} className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
                    }
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </div>
    </div>
  );
}
