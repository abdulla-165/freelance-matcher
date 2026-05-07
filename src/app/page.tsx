'use client';

import { useState, useEffect } from 'react';
import { Upload, Plane, ShieldCheck, FileText, AlertTriangle, Download, Trash2, LogOut, CheckCircle } from 'lucide-react';
import { TravelEntry, ResidencyReport } from '@/types';
import { calculateResidency } from '@/lib/residency';
import { generatePDF } from '@/lib/report-generator';
import { supabase } from '@/lib/supabase';
import { Auth } from '@/components/Auth';
import { User } from '@supabase/supabase-js';

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [entries, setEntries] = useState<TravelEntry[]>([]);
  const [report, setReport] = useState<ResidencyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasPaid, setHasPaid] = useState(false);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      setLoading(false);
      if (user) {
        fetchEntries();
        checkPaymentStatus(user.id);
      }
    };
    getUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchEntries();
        checkPaymentStatus(session.user.id);
      }
      else {
        setEntries([]);
        setHasPaid(false);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const fetchEntries = async () => {
    const { data } = await supabase
      .from('travel_entries')
      .select('*')
      .order('date', { ascending: true });

    if (data) {
      setEntries(data);
      generateReport(data);
    }
  };

  const checkPaymentStatus = async (userId: string) => {
    const { data } = await supabase
      .from('payments')
      .select('status')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .limit(1);

    if (data && data.length > 0) {
      setHasPaid(true);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setIsUploading(true);

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64 }),
        });
        const data = await res.json();
        if (data.stamps) {
          const newStamps = data.stamps.map((s: any) => ({
            user_id: user.id,
            ...s
          }));

          const { data: savedData } = await supabase
            .from('travel_entries')
            .insert(newStamps)
            .select();

          if (savedData) {
            const updatedEntries = [...entries, ...savedData].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            setEntries(updatedEntries);
            generateReport(updatedEntries);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsUploading(false);
      }
    };
  };

  const removeEntry = async (id: string) => {
    const { error } = await supabase.from('travel_entries').delete().eq('id', id);
    if (!error) {
      const newEntries = entries.filter(e => e.id !== id);
      setEntries(newEntries);
      generateReport(newEntries);
    }
  };

  const generateReport = (currentEntries: TravelEntry[]) => {
    if (currentEntries.length === 0) {
        setReport(null);
        return;
    }
    const fyStart = new Date('2024-04-01');
    const result = calculateResidency(currentEntries, fyStart, [100, 100, 100, 100], true, false, false);
    setReport(result);
  };

  const handleCheckout = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, userEmail: user.email }),
      });
      const { url } = await res.json();
      if (url) window.location.href = url;
    } catch (err) {
      console.error(err);
    }
  };

  const downloadReport = () => {
    if (report && hasPaid) {
      generatePDF(report, entries);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="flex items-center gap-2 mb-8">
          <ShieldCheck className="text-blue-600 w-10 h-10" />
          <h1 className="text-3xl font-bold tracking-tight">Tax Residency Sentinel</h1>
        </div>
        <Auth />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-blue-600 w-8 h-8" />
          <h1 className="text-xl font-bold tracking-tight">Tax Residency Sentinel</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-500 hidden md:inline">{user.email}</span>
          <button onClick={handleLogout} className="text-slate-400 hover:text-slate-600 transition p-2">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-8">
            <section className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold mb-4">Upload Passport Stamps</h2>
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-12 text-center hover:border-blue-400 transition cursor-pointer group relative">
                <input
                  type="file"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={handleFileUpload}
                  disabled={isUploading}
                />
                <Upload className="mx-auto w-12 h-12 text-slate-400 mb-4 group-hover:text-blue-500" />
                <p className="text-slate-600 font-medium">
                  {isUploading ? 'Analyzing with AI...' : 'Click to upload passport pages'}
                </p>
                <p className="text-slate-400 text-sm mt-1">Supports JPG, PNG (Max 5MB)</p>
              </div>
            </section>

            <section className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold mb-4">Detected Travel History</h2>
              {entries.length === 0 ? (
                <div className="text-center py-12">
                  <Plane className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-slate-400 italic">No stamps detected yet. Upload your passport pages to begin.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {entries.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 group">
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${entry.type === 'ENTRY' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                          <Plane className={`w-5 h-5 ${entry.type === 'EXIT' ? 'rotate-180' : ''}`} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{entry.type} - {entry.port || 'Unknown Port'}</p>
                          <p className="text-sm text-slate-500">{new Date(entry.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => removeEntry(entry.id)}
                        className="text-slate-300 hover:text-red-500 transition p-2 opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="space-y-8">
            <section className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-2 h-full ${report?.status === 'NR' ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <h2 className="text-lg font-semibold mb-6">Current Status</h2>

              {!report ? (
                <div className="text-center py-4">
                  <AlertTriangle className="w-10 h-10 text-slate-100 mx-auto mb-2" />
                  <p className="text-slate-400 text-sm italic">Add entries to see your residency status</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <p className="text-4xl font-black text-slate-900 tracking-tight">{report.status}</p>
                    <p className="text-slate-500 font-medium">Residential Status (FY 24-25)</p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm font-medium">
                      <span>Days in India</span>
                      <span className="text-blue-600 font-bold">{report.daysInIndia} <span className="text-slate-300 font-normal">/ 181</span></span>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-1000 ${report.daysInIndia > 150 ? 'bg-orange-500' : 'bg-blue-600'}`}
                        style={{ width: `${Math.min((report.daysInIndia / 181) * 100, 100)}%` }}
                      ></div>
                    </div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider text-right font-bold">Limit for NRI: 181 days</p>
                  </div>

                  <div className="p-4 bg-blue-50 rounded-xl flex gap-3 border border-blue-100">
                    <AlertTriangle className="w-5 h-5 text-blue-600 flex-shrink-0" />
                    <p className="text-xs text-blue-800 leading-relaxed font-medium">
                      {report.explanation}
                    </p>
                  </div>
                </div>
              )}
            </section>

            <section className="bg-slate-900 p-8 rounded-2xl shadow-xl text-white relative">
              <FileText className="w-8 h-8 mb-4 text-blue-400" />
              <h3 className="text-xl font-bold mb-2">Audit-Proof Report</h3>
              <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                Generate a professional PDF with all detected stamps and residency logic to share with your CA or Bank.
              </p>
              {hasPaid ? (
                <button
                  onClick={downloadReport}
                  className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Download Report
                </button>
              ) : (
                <button
                  onClick={handleCheckout}
                  disabled={!report}
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-500 transition shadow-sm disabled:opacity-50"
                >
                  Unlock for 9
                </button>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
