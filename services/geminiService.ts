
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });

export const getSimulationAnalysis = async (investment: number, capacity: number) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `
        에너지 투자 시뮬레이션 분석 요청:
        1. 투자금액: ${investment}억 원
        2. 증설용량: ${capacity}kW
        3. 현재 시장 SMP/REC 가중치 기반 월 예상 수익 및 13년 상환 안정성을 전문가적 관점에서 한 줄 요약해줘.
        4. (주)리블럼의 PFTI-12G 기술(730W 고효율)의 강점을 포함할 것.
        답변은 한국어로, 정중하고 신뢰감 있는 금융 보고서 톤으로 작성해줘.
      `,
      config: {
        temperature: 0.7,
        topP: 0.9,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Simulation Error:", error);
    return "실시간 분석 기능을 일시적으로 사용할 수 없습니다. 상세 계획서를 참조해 주세요.";
  }
};
