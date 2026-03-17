'use client';

import { useState, useEffect, useCallback } from 'react';
import { ArrowRight, CheckCircle, ChevronDown, Loader2, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';

type AcademicYear = { id: string; name: string; is_current: boolean };
type ClassSection = { id: string; class_id: string; section_id: string; class_name?: string; section_name?: string };

type PromotionStatus = 'promoted' | 'detained' | 'not_applicable';
type StudentRow = { student_id: string; name: string; status: PromotionStatus; to_class_section_id: string };
type WizardStep = 1 | 2 | 3 | 4;

const MANAGE_ROLES = ['super_admin', 'admin'];

export default function PromotionPage() {
  const { user } = useAuthStore();
  const router = useRouter();

  const [step, setStep] = useState<WizardStep>(1);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classSections, setClassSections] = useState<ClassSection[]>([]);
  const [fromYearId, setFromYearId] = useState('');
  const [toYearId, setToYearId] = useState('');
  const [fromClassSectionId, setFromClassSectionId] = useState('');
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [jobStatus, setJobStatus] = useState<{ id: string; status: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canManage = user && MANAGE_ROLES.includes(user.role);

  useEffect(() => {
    if (!canManage) {
      toast.error('You do not have permission to manage student promotions.');
      router.replace('/academics');
    }
  }, [canManage, router]);

  const loadYears = useCallback(async () => {
    try {
      const data = await apiClient.get<AcademicYear[]>('/academics/years');
      const list = data.data ?? [];
      setYears(list);
      const current = list.find((y) => y.is_current);
      if (current) setFromYearId(current.id);
    } catch {
      toast.error('Failed to load academic years.');
    }
  }, []);

  useEffect(() => {
    loadYears();
  }, [loadYears]);

  const loadClassSections = useCallback(async () => {
    if (!fromYearId) return;
    setLoading(true);
    try {
      const data = await apiClient.get<ClassSection[]>(
        `/academics/class-sections?academic_year_id=${fromYearId}`,
      );
      setClassSections(data.data ?? []);
    } catch {
      toast.error('Failed to load class-sections.');
    } finally {
      setLoading(false);
    }
  }, [fromYearId]);

  useEffect(() => {
    if (step === 2) loadClassSections();
  }, [step, loadClassSections]);

  const loadStudents = useCallback(async () => {
    if (!fromClassSectionId) return;
    setLoading(true);
    try {
      const mockStudents: StudentRow[] = [
        { student_id: 'stu-001', name: 'Aarav Sharma', status: 'promoted', to_class_section_id: '' },
        { student_id: 'stu-002', name: 'Priya Singh', status: 'promoted', to_class_section_id: '' },
        { student_id: 'stu-003', name: 'Rohit Patel', status: 'promoted', to_class_section_id: '' },
      ];
      setStudents(mockStudents);
    } catch {
      toast.error('Failed to load students.');
    } finally {
      setLoading(false);
    }
  }, [fromClassSectionId]);

  useEffect(() => {
    if (step === 3) loadStudents();
  }, [step, loadStudents]);

  const updateStudentStatus = (studentId: string, status: PromotionStatus) => {
    setStudents((prev) =>
      prev.map((s) => (s.student_id === studentId ? { ...s, status } : s)),
    );
  };

  const updateToClassSection = (studentId: string, csId: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.student_id === studentId ? { ...s, to_class_section_id: csId } : s)),
    );
  };

  const handleSubmit = async () => {
    const applicable = students.filter((s) => s.status !== 'not_applicable');
    if (applicable.length === 0) {
      toast.error('No students to promote or detain.');
      return;
    }
    const missing = applicable.filter((s) => !s.to_class_section_id);
    if (missing.length > 0) {
      toast.error(`Please select a destination class-section for ${missing.length} student(s).`);
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = `promotion-${fromYearId}-${toYearId}-${fromClassSectionId}-${Date.now()}`;
      const result = await apiClient.post<{ job_id: string; status: string; total: number }>(
        '/academics/promotions',
        {
          from_academic_year_id: fromYearId,
          to_academic_year_id: toYearId,
          promotions: applicable.map((s) => ({
            student_id: s.student_id,
            from_class_section_id: fromClassSectionId,
            to_class_section_id: s.to_class_section_id,
            status: s.status === 'not_applicable' ? 'promoted' : s.status,
          })),
        },
        { headers: { 'Idempotency-Key': idempotencyKey } },
      );
      setJobStatus({ id: result.data.job_id, status: 'queued' });
      setStep(4);
      toast.success(`Promotion job queued for ${result.data.total} student(s)!`);
    } catch {
      toast.error('Failed to submit promotion. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!canManage) return null;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Student Promotion</h1>
        <p className="text-slate-500 mt-1">Bulk promote or detain students at year-end</p>
      </div>

      <div className="mb-8 flex items-center gap-2">
        {([1, 2, 3, 4] as WizardStep[]).map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                step >= s ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'
              }`}
            >
              {step > s ? <CheckCircle className="h-4 w-4" /> : s}
            </div>
            {s < 4 && (
              <div className={`w-12 h-0.5 ${step > s ? 'bg-blue-600' : 'bg-slate-200'}`} />
            )}
          </div>
        ))}
        <div className="ml-2 text-sm text-slate-500">
          {step === 1 && 'Select academic years'}
          {step === 2 && 'Select class-section'}
          {step === 3 && 'Review students'}
          {step === 4 && 'Done'}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Step 1: Select Academic Years</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">From Year</label>
                <div className="relative">
                  <select
                    value={fromYearId}
                    onChange={(e) => setFromYearId(e.target.value)}
                    className="w-full appearance-none pl-3 pr-8 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select year…</option>
                    {years.map((y) => (
                      <option key={y.id} value={y.id}>{y.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">To Year</label>
                <div className="relative">
                  <select
                    value={toYearId}
                    onChange={(e) => setToYearId(e.target.value)}
                    className="w-full appearance-none pl-3 pr-8 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select year…</option>
                    {years.filter((y) => y.id !== fromYearId).map((y) => (
                      <option key={y.id} value={y.id}>{y.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setStep(2)}
                disabled={!fromYearId || !toYearId || fromYearId === toYearId}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Step 2: Select Class-Section to Promote</h2>
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-10 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {classSections.map((cs) => (
                  <button
                    key={cs.id}
                    onClick={() => setFromClassSectionId(cs.id)}
                    className={`text-left px-4 py-3 rounded-lg border transition-colors ${
                      fromClassSectionId === cs.id
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div className="font-medium text-sm">
                      {cs.class_name ?? cs.class_id} — {cs.section_name ?? cs.section_id}
                    </div>
                  </button>
                ))}
              </div>
            )}
            <div className="flex justify-between pt-2">
              <button
                onClick={() => setStep(1)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50"
              >
                Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!fromClassSectionId}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Step 3: Review Students</h2>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-14 bg-slate-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : students.length === 0 ? (
              <div className="py-8 text-center">
                <AlertCircle className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                <p className="text-slate-500">No students found in this class-section.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-3 text-xs font-semibold text-slate-500 uppercase tracking-wide px-3">
                  <span>Student</span>
                  <span>Action</span>
                  <span className="col-span-2">Move to (class-section)</span>
                </div>
                {students.map((s) => (
                  <div key={s.student_id} className="grid grid-cols-4 gap-3 items-center px-3 py-3 border border-slate-200 rounded-lg">
                    <span className="font-medium text-slate-800 text-sm">{s.name}</span>
                    <div className="relative">
                      <select
                        value={s.status}
                        onChange={(e) => updateStudentStatus(s.student_id, e.target.value as PromotionStatus)}
                        className="w-full appearance-none pl-2 pr-6 py-1.5 border border-slate-300 rounded text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="promoted">Promoted</option>
                        <option value="detained">Detained</option>
                        <option value="not_applicable">Not applicable</option>
                      </select>
                      <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
                    </div>
                    <div className="col-span-2 relative">
                      {s.status === 'not_applicable' ? (
                        <span className="text-xs text-slate-400 italic">Skipped</span>
                      ) : (
                        <select
                          value={s.to_class_section_id}
                          onChange={(e) => updateToClassSection(s.student_id, e.target.value)}
                          className="w-full appearance-none pl-2 pr-6 py-1.5 border border-slate-300 rounded text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select destination…</option>
                          {classSections
                            .filter((cs) => cs.id !== fromClassSectionId)
                            .map((cs) => (
                              <option key={cs.id} value={cs.id}>
                                {cs.class_name ?? cs.class_id} — {cs.section_name ?? cs.section_id}
                              </option>
                            ))}
                        </select>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between pt-2">
              <button
                onClick={() => setStep(2)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50"
              >
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting || students.length === 0}
                className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</>
                ) : (
                  <>Confirm &amp; Submit</>
                )}
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="py-10 text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900">Promotion Job Queued</h2>
            <p className="text-slate-500 max-w-sm mx-auto">
              The promotion is being processed in the background.
              {jobStatus && (
                <span className="block mt-1 text-xs text-slate-400">Job ID: {jobStatus.id}</span>
              )}
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  setStep(1);
                  setFromClassSectionId('');
                  setStudents([]);
                  setJobStatus(null);
                }}
                className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50"
              >
                Promote Another Class
              </button>
              <button
                onClick={() => router.push('/academics')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
              >
                Back to Academics
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
