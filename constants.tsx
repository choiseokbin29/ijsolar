
import React from 'react';
import { ComparisonData, QuoteItem, RepaymentData } from './types';

export const COLORS = {
  primary: '#0F172A', // Slate 900
  accent: '#10B981', // Emerald 500
  secondary: '#3B82F6', // Blue 500
  background: '#F8FAFC',
};

export const COMPARISON_DATA: ComparisonData[] = [
  { year: '2013년 (과거)', investment: 6.8, capacity: 200 },
  { year: '2026년 (계획)', investment: 5.28, capacity: 385 },
];

export const QUOTE_ITEMS: QuoteItem[] = [
  { name: 'PFTI 유닛 (모듈/인버터 포함)', unitPrice: '1.32억', quantity: '4동', amount: '5.28억 원' },
  { name: '설치 및 시스템 연계 비용', unitPrice: '포함', quantity: '-', amount: '0원 (턴키)' },
];

export const REPAYMENT_HISTORY: RepaymentData[] = [
  { month: '매출', revenue: 1100, interest: 0, principal: 0 },
  { month: '지출/상환', revenue: 0, interest: 210, principal: 890 },
];

export const IMAGES = {
  logo: 'https://i.ibb.co/Vp8pCPrL/rebloom-logo.png', // Official Polar Bear Logo
  hero: 'https://images.unsplash.com/photo-1509391366360-fe5bb58583bb?auto=format&fit=crop&q=80&w=1920',
  factory: 'https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?auto=format&fit=crop&q=80&w=800',
  module: 'https://images.unsplash.com/photo-1548337138-e87d889cc98b?auto=format&fit=crop&q=80&w=800',
};

// Placeholder URLs for Google Drive PDFs. Replace with actual 'preview' links.
export const QUOTE_PDF_URL = "https://docs.google.com/viewer?srcid=YOUR_QUOTE_FILE_ID&pid=explorer&efp=true&a=v&chrome=false&embedded=true";
export const BUSINESS_PLAN_PDF_URL = "https://docs.google.com/viewer?srcid=YOUR_PLAN_FILE_ID&pid=explorer&efp=true&a=v&chrome=false&embedded=true";
