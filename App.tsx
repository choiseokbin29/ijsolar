
import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  ShieldCheck, 
  Settings, 
  BarChart3, 
  UserCheck, 
  Download, 
  MapPin, 
  Phone, 
  Mail, 
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  FileText,
  ExternalLink,
  Maximize2,
  Eye
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { COMPARISON_DATA, QUOTE_ITEMS, REPAYMENT_HISTORY, IMAGES, COLORS, QUOTE_PDF_URL, BUSINESS_PLAN_PDF_URL } from './constants';
import { ProfitSimulator } from './components/ProfitSimulator';

const App: React.FC = () => {
  const [showSimulator, setShowSimulator] = useState(false);
  const [showPdfFullscreen, setShowPdfFullscreen] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Top Banner & Header */}
      <div className="fixed top-0 w-full z-50">
        <div className="bg-blue-600 text-white py-1.5 px-4 text-center font-bold text-xs md:text-sm shadow-sm">
          우리은행 우수 고객 13년 상환 실적 기반 혁신 프로젝트: (주)리블럼
        </div>
        <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-6 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src={IMAGES.logo} alt="Rebloom Logo" className="h-10 md:h-12 w-auto object-contain" />
          </div>
          <div className="hidden md:flex gap-8 text-sm font-bold text-slate-600">
            <a href="#investment" className="hover:text-emerald-600 transition-colors">투자 타당성</a>
            <a href="#technical" className="hover:text-emerald-600 transition-colors">기술 정보</a>
            <a href="#financial" className="hover:text-emerald-600 transition-colors">자금 계획</a>
            <a href="#trust" className="hover:text-emerald-600 transition-colors">신뢰도</a>
          </div>
        </nav>
      </div>

      {/* Hero Section */}
      <section id="hero" className="relative h-screen flex items-center justify-center overflow-hidden pt-16">
        <div className="absolute inset-0">
          <img src={IMAGES.hero} alt="Solar Power Plant" className="w-full h-full object-cover brightness-[0.4]" />
        </div>
        <div className="relative z-10 text-center px-4 max-w-5xl">
          <div className="mb-6 inline-flex items-center gap-2 bg-emerald-500/20 backdrop-blur-md px-4 py-2 rounded-full border border-emerald-500/30 text-emerald-400 font-semibold animate-bounce">
            <ShieldCheck size={20} />
            <span>13년 무결점 상환 레퍼런스</span>
          </div>
          <h1 className="text-4xl md:text-7xl font-extrabold text-white mb-6 leading-tight">
            기술로 피어나는 <br /> 
            <span className="text-emerald-400">에너지 금융 플랫폼: Rebloom</span>
          </h1>
          <p className="text-xl md:text-2xl text-slate-200 mb-10 max-w-3xl mx-auto font-medium">
            "누적 1.2억 원 상환의 정직함과 PFTI-12G 기술의 혁신이 만나 <br className="hidden md:block" />
            자산 가치를 265% 혁신합니다."
          </p>
          <div className="flex flex-col md:flex-row gap-4 justify-center items-center">
            <a 
              href={BUSINESS_PLAN_PDF_URL.replace("&embedded=true", "")} 
              target="_blank" 
              className="px-8 py-4 bg-emerald-500 text-white rounded-full font-bold text-lg hover:bg-emerald-600 transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-emerald-500/20 w-full md:w-auto"
            >
              <FileText size={20} />
              사업계획서 원본 보기
            </a>
            <button 
              onClick={() => setShowSimulator(true)}
              className="px-8 py-4 bg-white/10 backdrop-blur-lg border border-white/30 text-white rounded-full font-bold text-lg hover:bg-white/20 transition-all flex items-center justify-center gap-2 w-full md:w-auto"
            >
              <TrendingUp size={20} />
              실시간 수익 시뮬레이션
            </button>
            <button className="px-8 py-4 bg-blue-600 text-white rounded-full font-bold text-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-2 w-full md:w-auto shadow-lg">
              <Download size={20} />
              PDF 제안서 다운로드
            </button>
          </div>
          <div className="mt-16 animate-pulse flex flex-col items-center text-slate-400">
            <span className="text-sm uppercase tracking-widest mb-2">Scroll to explore</span>
            <ChevronDown />
          </div>
        </div>
      </section>

      {/* Simulator Modal */}
      {showSimulator && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-3xl">
            <button 
              onClick={() => setShowSimulator(false)}
              className="absolute -top-12 right-0 text-white hover:text-slate-300 transition-colors font-bold flex items-center gap-2"
            >
              닫기 <Maximize2 size={18} className="rotate-45" />
            </button>
            <ProfitSimulator />
          </div>
        </div>
      )}

      {/* Investment Merits */}
      <section id="investment" className="py-24 bg-white px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-indigo-600 font-bold tracking-widest uppercase mb-2">Investment Merits</h2>
            <p className="text-4xl md:text-5xl font-bold text-slate-900">압도적인 숫자로 증명하는 타당성</p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 shadow-sm h-[400px]">
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                <BarChart3 className="text-indigo-600" />
                투자 효율 비교 (과거 vs 현재)
              </h3>
              <div className="h-full">
                <ResponsiveContainer width="100%" height="80%">
                  <BarChart data={COMPARISON_DATA}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="year" />
                    <YAxis yAxisId="left" orientation="left" label={{ value: '투자금(억)', angle: -90, position: 'insideLeft' }} />
                    <YAxis yAxisId="right" orientation="right" label={{ value: '용량(kW)', angle: 90, position: 'insideRight' }} />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="investment" fill="#3B82F6" name="투자금(억)" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="capacity" fill="#10B981" name="총 용량(kW)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-400 mt-4">* 2026년은 증설 후 총 385kW 완성 기준 (저비용 고효율 구조)</p>
            </div>

            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-lg border-l-4 border-indigo-500">
                <h4 className="font-bold text-lg mb-2 text-slate-800">담보가치 재평가 레포트</h4>
                <ul className="space-y-3">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="text-emerald-500 shrink-0 mt-1" size={18} />
                    <span className="text-slate-600"><strong>토지 가치:</strong> 단순 임야/부지에서 '수익형 상업용지'로의 실질적 전환.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="text-emerald-500 shrink-0 mt-1" size={18} />
                    <span className="text-slate-600"><strong>건물 가치:</strong> 노후 창고에서 '스마트 에너지 생산 기지' 리모델링 효과.</span>
                  </li>
                </ul>
              </div>

              <div className="bg-slate-900 text-white p-8 rounded-2xl shadow-xl">
                <div className="flex justify-between items-end mb-4">
                  <div>
                    <h4 className="font-bold text-xl">LTV 분석 (안정성)</h4>
                    <p className="text-slate-400 text-sm">총 자산 가치 대비 부채 비율</p>
                  </div>
                  <span className="text-3xl font-extrabold text-emerald-400">40% 미만</span>
                </div>
                <div className="w-full bg-slate-700 h-4 rounded-full overflow-hidden">
                  <div className="bg-emerald-500 h-full w-[38%]"></div>
                </div>
                <div className="mt-4 flex justify-between text-xs font-mono text-slate-400">
                  <span>추정 자산 12.5억</span>
                  <span>대출 제안 5.28억</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Technical Detail */}
      <section id="technical" className="py-24 bg-slate-50 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-emerald-600 font-bold tracking-widest uppercase mb-2">Technical Detail</h2>
            <p className="text-4xl font-bold text-slate-900">PFTI-12G 기술의 압도적 우위</p>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-6">
                <Settings size={32} />
              </div>
              <h3 className="text-xl font-bold mb-4">PFTI-12G 모듈</h3>
              <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                730W급 초고효율 양면 모듈 적용. 기존 대비 동일 면적에서 1.8배 이상의 발전 효율을 보장합니다.
              </p>
              <ul className="text-left w-full space-y-2 text-xs font-mono bg-slate-50 p-4 rounded-xl border border-slate-100">
                <li className="flex justify-between"><span>Max Power</span> <span className="text-emerald-600">730W+</span></li>
                <li className="flex justify-between"><span>Efficiency</span> <span className="text-emerald-600">22.8%</span></li>
                <li className="flex justify-between"><span>Degradation</span> <span className="text-emerald-600">0.4% p.a.</span></li>
              </ul>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center lg:mt-8">
              <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 mb-6">
                <TrendingUp size={32} />
              </div>
              <h3 className="text-xl font-bold mb-4">통합 관제 시스템</h3>
              <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                4개 동(1~4호기) 전력을 실시간 AI 분석하여 최적의 부하 분산을 수행하고 유지보수 주기를 자동 예측합니다.
              </p>
              <div className="w-full h-32 bg-slate-100 rounded-xl overflow-hidden relative">
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="flex gap-1 items-end h-16">
                      {[40, 70, 45, 90, 65, 80, 50].map((h, i) => (
                        <div key={i} className="w-2 bg-blue-400 rounded-t" style={{ height: `${h}%` }}></div>
                      ))}
                   </div>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 mb-6">
                <ShieldCheck size={32} />
              </div>
              <h3 className="text-xl font-bold mb-4">공정 계획</h3>
              <div className="w-full space-y-4 text-left">
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 font-bold text-xs">1</div>
                  <div>
                    <h5 className="font-bold text-sm">계통 연계 확인</h5>
                    <p className="text-xs text-slate-500">한전 선로 용량 기확보 완료</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 font-bold text-xs">2</div>
                  <div>
                    <h5 className="font-bold text-sm">유닛 설치 (PFTI)</h5>
                    <p className="text-xs text-slate-500">턴키 방식의 신속 공법 적용</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 font-bold text-xs">3</div>
                  <div>
                    <h5 className="font-bold text-sm">상업 운전 개시</h5>
                    <p className="text-xs text-slate-500">우리은행 금융망 연동 시작</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Financial Plan */}
      <section id="financial" className="py-24 bg-white px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-blue-600 font-bold tracking-widest uppercase mb-2">Financial Plan</h2>
            <p className="text-4xl font-bold text-slate-900">투명한 자금 운용 및 상환 계획</p>
          </div>

          <div className="bg-slate-900 rounded-[2rem] overflow-hidden shadow-2xl mb-12">
            <div className="grid md:grid-cols-2">
              <div className="p-8 md:p-12 text-white border-r border-slate-800">
                <h3 className="text-2xl font-bold mb-8">상세 견적 요약</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-700">
                        <th className="py-4 font-semibold text-slate-400">항목</th>
                        <th className="py-4 font-semibold text-slate-400">수량</th>
                        <th className="py-4 font-semibold text-slate-400 text-right">금액</th>
                      </tr>
                    </thead>
                    <tbody>
                      {QUOTE_ITEMS.map((item, idx) => (
                        <tr key={idx} className="border-b border-slate-800">
                          <td className="py-4 text-sm">{item.name}</td>
                          <td className="py-4 text-sm">{item.quantity}</td>
                          <td className="py-4 text-sm text-right font-bold text-emerald-400">{item.amount}</td>
                        </tr>
                      ))}
                      <tr className="bg-slate-800/50">
                        <td colSpan={2} className="py-6 px-4 font-bold text-lg text-white">합계 (VAT 별도)</td>
                        <td className="py-6 px-4 font-bold text-2xl text-right text-emerald-400">5억 2,800만 원</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="mt-8 p-4 bg-blue-500/10 rounded-xl border border-blue-500/20">
                  <p className="text-sm text-blue-300">
                    * 조달 계획: 우리은행 시설 자금 대출(5.28억) + 자부담(부가세 등)
                  </p>
                </div>
              </div>

              <div className="bg-white p-8 md:p-12 h-full flex flex-col">
                <h3 className="text-2xl font-bold mb-4 text-slate-900">월간 현금 흐름 및 상환 시나리오</h3>
                <p className="text-slate-500 text-sm mb-8">매출액 기준 상환 계획 (단위: 만 원)</p>
                
                <div className="flex-grow min-h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: '원금 상환 및 운영', value: 890 },
                          { name: '금융 이자', value: 210 }
                        ]}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                        label
                      >
                        <Cell fill="#10B981" />
                        <Cell fill="#F43F5E" />
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-8 space-y-4">
                  <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-lg">
                    <span className="text-emerald-700 font-bold">월 총 매출</span>
                    <span className="font-extrabold">1,100만 원</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                    <span className="text-slate-600 font-bold">월 순 상환 가능액</span>
                    <span className="font-extrabold text-blue-600">890만 원</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* New Quote PDF Section */}
          <div className="bg-slate-50 rounded-3xl p-8 border border-slate-200">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg">
                  <FileText size={24} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-900">견적서 원본 스캔본</h3>
                  <p className="text-slate-500 text-sm">Official Project Quote & Technical Specs</p>
                </div>
              </div>
              <div className="flex gap-3">
                <a 
                  href={QUOTE_PDF_URL.replace("&embedded=true", "")} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 rounded-xl font-semibold hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
                >
                  <ExternalLink size={18} />
                  새 창으로 열기
                </a>
                <button 
                  onClick={() => setShowPdfFullscreen(true)}
                  className="px-5 py-2.5 bg-slate-900 text-white rounded-xl font-semibold hover:bg-slate-800 transition-all flex items-center gap-2 shadow-sm"
                >
                  <Maximize2 size={18} />
                  전체 화면 보기
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-inner h-[600px] relative group">
              <iframe 
                src={QUOTE_PDF_URL}
                className="w-full h-full border-none"
                title="Rebloom Project Quote PDF"
                allow="autoplay"
              ></iframe>
              <div className="absolute inset-0 pointer-events-none border-4 border-transparent group-hover:border-indigo-500/10 transition-all"></div>
            </div>
            
            <div className="mt-6 p-4 bg-emerald-50 rounded-xl border border-emerald-100 flex flex-col items-center justify-center">
              <p className="text-emerald-800 font-bold text-lg mb-1">실제 시공 업체와의 확정 견적 기반</p>
              <p className="text-slate-400 text-xs flex items-center gap-2">
                <ShieldCheck size={14} />
                본 견적서는 (주)리블럼의 보안 문서이며, 금융권 심사 용도로만 사용 가능합니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PDF Fullscreen Modal */}
      {showPdfFullscreen && (
        <div className="fixed inset-0 z-[110] flex flex-col bg-slate-900">
          <div className="bg-slate-800 text-white p-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <FileText className="text-emerald-400" />
              <span className="font-bold">리블럼 프로젝트 견적서 원본</span>
            </div>
            <button 
              onClick={() => setShowPdfFullscreen(false)}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-sm font-bold transition-all"
            >
              닫기 (ESC)
            </button>
          </div>
          <div className="flex-grow bg-slate-900">
            <iframe 
                src={QUOTE_PDF_URL}
                className="w-full h-full border-none"
                title="Fullscreen Quote PDF"
              ></iframe>
          </div>
        </div>
      )}

      {/* Team & Trust */}
      <section id="trust" className="py-24 bg-slate-50 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-slate-600 font-bold tracking-widest uppercase mb-2">Team & Trust</h2>
            <p className="text-4xl font-bold text-slate-900">검증된 리더십, 13년의 약속</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-16">
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl relative overflow-hidden group hover:shadow-2xl transition-all">
              <div className="absolute top-0 right-0 p-4 bg-emerald-500 text-white rounded-bl-3xl font-bold text-xs">CEO</div>
              <div className="flex items-center gap-6 mb-6">
                <div className="w-24 h-24 rounded-full bg-slate-200 overflow-hidden ring-4 ring-emerald-50 shadow-md">
                   <img src="https://picsum.photos/seed/ceo/200/200" alt="CEO" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="text-2xl font-bold">유미선</h4>
                  <p className="text-emerald-600 font-semibold">대표이사</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="font-bold text-slate-700 text-sm mb-1">핵심 역량</p>
                  <p className="text-slate-600 text-sm">13년 태양광 발전소 운영 및 자산 관리 전문가</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="font-bold text-slate-700 text-sm mb-1">강점</p>
                  <p className="text-slate-600 text-sm">우리은행 13년 무결점 상환 이력을 통한 금융 신뢰도 확보. 여성 기업인으로서의 정밀 경영.</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl relative overflow-hidden group hover:shadow-2xl transition-all">
              <div className="absolute top-0 right-0 p-4 bg-blue-500 text-white rounded-bl-3xl font-bold text-xs">CTO</div>
              <div className="flex items-center gap-6 mb-6">
                <div className="w-24 h-24 rounded-full bg-slate-200 overflow-hidden ring-4 ring-blue-50 shadow-md">
                   <img src="https://picsum.photos/seed/cto/200/200" alt="CTO" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h4 className="text-2xl font-bold">최석빈</h4>
                  <p className="text-blue-600 font-semibold">기술총괄</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="font-bold text-slate-700 text-sm mb-1">핵심 역량</p>
                  <p className="text-slate-600 text-sm">에너지 리스크 관리 및 시스템 설계 전문가</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="font-bold text-slate-700 text-sm mb-1">강점</p>
                  <p className="text-slate-600 text-sm">PFTI-12G 고효율 유닛 공법 고안 및 현장 감독 총괄. 설비 안정성 확보.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-indigo-900 rounded-[2rem] p-12 text-white text-center shadow-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20"></div>
            <div className="relative z-10">
              <h4 className="text-2xl font-bold mb-8">금융 신뢰 레퍼런스</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                <div>
                  <p className="text-4xl font-extrabold text-emerald-400 mb-2">13년</p>
                  <p className="text-sm text-slate-300">누적 무결점 운영</p>
                </div>
                <div>
                  <p className="text-4xl font-extrabold text-emerald-400 mb-2">1.2억+</p>
                  <p className="text-sm text-slate-300">원금 상환 완료</p>
                </div>
                <div>
                  <p className="text-4xl font-extrabold text-emerald-400 mb-2">0건</p>
                  <p className="text-sm text-slate-300">연체 및 부실 기록</p>
                </div>
                <div>
                  <p className="text-4xl font-extrabold text-emerald-400 mb-2">265%</p>
                  <p className="text-sm text-slate-300">자산 가치 증대 예상</p>
                </div>
              </div>
              <button className="mt-12 px-8 py-3 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full font-bold flex items-center gap-2 mx-auto transition-all">
                상환 영수증 및 이력 증빙 보기 <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white pt-24 pb-12 px-4 border-t border-slate-800">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 mb-16">
            <div>
              <div className="flex items-center gap-4 mb-8">
                <img src={IMAGES.logo} alt="Rebloom Logo" className="h-12 w-auto brightness-0 invert" />
                <div className="h-8 w-px bg-slate-700"></div>
                <img src="https://upload.wikimedia.org/wikipedia/commons/e/e9/Woori_Bank_logo.svg" alt="Woori Bank" className="h-6 brightness-0 invert opacity-60" />
              </div>
              <h5 className="text-2xl font-bold mb-4">"13년의 신뢰를 넘어, 새로운 성장을 약속합니다."</h5>
              <p className="text-slate-400 leading-relaxed mb-8">
                (주)리블럼은 태양광 자산의 가치 혁신을 통해 지속 가능한 에너지를 창출하고, 
                금융 파트너사와의 신뢰를 최우선 가치로 여기는 에너지 기술 전문 기업입니다.
              </p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div>
                <h6 className="font-bold text-slate-200 mb-4 uppercase tracking-widest text-xs">Contact Us</h6>
                <ul className="space-y-4">
                  <li className="flex items-center gap-3 text-slate-400">
                    <Phone size={16} className="text-emerald-500" />
                    <span>010-9145-1732 (대표)</span>
                  </li>
                  <li className="flex items-center gap-3 text-slate-400">
                    <Mail size={16} className="text-emerald-500" />
                    <span>a01050451732@gmail.com</span>
                  </li>
                  <li className="flex items-start gap-3 text-slate-400">
                    <MapPin size={16} className="text-emerald-500 mt-1" />
                    <span>경기도 안성시 일죽면 죽화로 324-37</span>
                  </li>
                </ul>
              </div>
              <div className="bg-slate-800/50 p-6 rounded-2xl border border-slate-700 text-center">
                <img src={IMAGES.logo} alt="Small Logo" className="h-10 mx-auto mb-4 brightness-0 invert opacity-40" />
                <h6 className="font-bold text-slate-200 mb-4 text-sm">사업 참여 문의</h6>
                <button className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold transition-all shadow-lg hover:shadow-emerald-500/20">
                  실시간 상담 신청
                </button>
              </div>
            </div>
          </div>
          
          <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
            <p>© 2024 (주)리블럼. All Rights Reserved. | 대표이사 유미선 | Fax: 0504-364-1732</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-white">이용약관</a>
              <a href="#" className="hover:text-white">개인정보처리방침</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
