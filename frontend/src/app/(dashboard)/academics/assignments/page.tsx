'use client';

import { useState, useEffect, useCallback } from 'react';
import { Users, ChevronDown } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';

type AcademicYear = { id: string; name: string; is_current: boolean };
type ClassSection = { id: string; class_id: string; section_id: string; class_name?: string; section_name?: string };
type Subject = { id: string; name: string; code: string };

const MANAGE_ROLES = ['super_admin', 'admin'];

function SkeletonRow({ cols }: { cols: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-slate-200 rounded animate-pulse" />
        </td>
      ))}
    </tr>
  );
}

export default function AssignmentsPage() {
  const { user } = useAuthStore();
  const router = useRouter();

  const [years, setYears] = useState<AcademicYear[]>([]);
  const [selectedYearId, setSelectedYearId] = useState<string>('');
  const [classSections, setClassSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const canManage = user && MANAGE_ROLES.includes(user.role);

  useEffect(() => {
    if (!canManage) {
      toast.error('You do not have permission to manage teacher assignments.');
      router.replace('/academics');
    }
  }, [canManage, router]);

  const loadYears = useCallback(async () => {
    try {
      const data = await apiClient.get<AcademicYear[]>('/academics/years');
      const list = data.data ?? [];
      setYears(list);
      const current = list.find((y) => y.is_current);
      if (current) setSelectedYearId(current.id);
      else if (list.length > 0) setSelectedYearId(list[0].id);
    } catch {
      toast.error('Failed to load academic years.');
    }
  }, []);

  const loadSubjects = useCallback(async () => {
    try {
      const data = await apiClient.get<Subject[]>('/academics/subjects');
      setSubjects(data.data ?? []);
    } catch {
      toast.error('Failed to load subjects.');
    }
  }, []);

  const loadClassSections = useCallback(async (yearId: string) => {
    if (!yearId) return;
    setLoading(true);
    try {
      const data = await apiClient.get<ClassSection[]>(
        `/academics/class-sections?academic_year_id=${yearId}`,
      );
      setClassSections(data.data ?? []);
    } catch {
      toast.error('Failed to load class sections.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.all([loadYears(), loadSubjects()]).finally(() => setLoading(false));
  }, [loadYears, loadSubjects]);

  useEffect(() => {
    if (selectedYearId) {
      loadClassSections(selectedYearId);
    }
  }, [selectedYearId, loadClassSections]);

  const handleAssignTeacher = async (classSectionId: string, subjectId: string, userId: string) => {
    setSaving(`${classSectionId}-${subjectId}`);
    try {
      await apiClient.post(
        `/academics/class-sections/${classSectionId}/subject-teachers`,
        { subject_id: subjectId, user_id: userId },
      );
      toast.success('Teacher assigned successfully.');
    } catch {
      toast.error('Failed to assign teacher.');
    } finally {
      setSaving(null);
    }
  };

  if (!canManage) return null;

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teacher Assignments</h1>
          <p className="text-slate-500 mt-1">Assign subject teachers to class-sections</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-slate-700">Academic Year</label>
          <div className="relative">
            <select
              value={selectedYearId}
              onChange={(e) => setSelectedYearId(e.target.value)}
              className="appearance-none pl-3 pr-8 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {years.map((y) => (
                <option key={y.id} value={y.id}>{y.name}{y.is_current ? ' (current)' : ''}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-left font-medium text-slate-600">Class-Section</th>
                {Array.from({ length: 5 }).map((_, i) => (
                  <th key={i} className="px-4 py-3 text-left font-medium text-slate-600">
                    <div className="h-4 w-20 bg-slate-200 rounded animate-pulse" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonRow key={i} cols={6} />
              ))}
            </tbody>
          </table>
        </div>
      ) : classSections.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Users className="h-10 w-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">No class-sections found for this academic year.</p>
          <p className="text-slate-400 text-sm mt-1">Create class-sections first in the Class-Sections page.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-auto">
          <table className="w-full text-sm min-w-max">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-left font-semibold text-slate-700 sticky left-0 bg-slate-50 z-10">
                  Class-Section
                </th>
                {subjects.map((s) => (
                  <th key={s.id} className="px-4 py-3 text-left font-semibold text-slate-700 whitespace-nowrap">
                    {s.name}
                    <span className="ml-1 text-xs font-normal text-slate-400">({s.code})</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classSections.map((cs) => (
                <tr key={cs.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-800 sticky left-0 bg-white">
                    {cs.class_name ?? cs.class_id} — {cs.section_name ?? cs.section_id}
                  </td>
                  {subjects.map((s) => {
                    const key = `${cs.id}-${s.id}`;
                    const isSaving = saving === key;
                    return (
                      <td key={s.id} className="px-4 py-3">
                        <button
                          onClick={() => handleAssignTeacher(cs.id, s.id, 'placeholder')}
                          disabled={isSaving}
                          className="text-xs px-2 py-1 rounded border border-dashed border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-600 transition-colors disabled:opacity-50"
                          title={`Assign teacher for ${s.name}`}
                        >
                          {isSaving ? 'Saving…' : '+ Assign'}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
