
import React, { useState } from 'react';
import { getSimulationAnalysis } from '../services/geminiService';
import { Loader2, Calculator, Info } from 'lucide-react';

export const ProfitSimulator: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);

  const handleSimulate = async () => {
    setLoading(true);
    const result = await getSimulationAnalysis(5.28, 155);
    setAnalysis(result);
    setLoading(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
          <Calculator size={24} />
        </div>
        <h3 className="text-2xl font-bold">실시간 수익 시뮬레이션 (AI)</h3>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
          <span className="text-sm text-slate-500 block mb-1">총 투자 제안</span>
          <span className="text-xl font-bold text-slate-900">5.28억 원</span>
        </div>
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
          <span className="text-sm text-slate-500 block mb-1">증설 용량</span>
          <span className="text-xl font-bold text-slate-900">155kW</span>
        </div>
      </div>

      <button
        onClick={handleSimulate}
        disabled={loading}
        className="w-full py-4 bg-slate-900 text-white rounded-xl font-semibold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
      >
        {loading ? <Loader2 className="animate-spin" /> : 'AI 기반 정밀 수익 분석 실행'}
      </button>

      {analysis && (
        <div className="mt-6 p-6 bg-emerald-50 rounded-xl border border-emerald-100 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex gap-2 mb-2 text-emerald-700 font-semibold items-center">
            <Info size={18} />
            <span>분석 결과</span>
          </div>
          <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
            {analysis}
          </p>
        </div>
      )}
    </div>
  );
};
