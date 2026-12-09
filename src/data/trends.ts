/**
 * 한국 트렌드 (catalog.json의 trends). 매주 대표가 한국 랭킹을 보고 정한다.
 * 트렌드마다 우리가 공급할 수 있는 상품 id를 묶어 둔다. 없으면 앱은 예전처럼 탐색(스와이프)부터 시작한다.
 */
export type Trend = {
  id: string;
  title: string;
  /** 왜 뜨는지 한두 줄 (예: "무신사·에이블리 랭킹 상위") */
  desc: string;
  productIds: string[];
};

export const TRENDS: Trend[] = [];

/** 세트 할인 (%). 2벌 이상 세트로 요청하면 적용. 0이면 할인 표시 안 함. */
export const SET_DEAL = { percent: 0, minItems: 2, note: '' };

export function replaceTrends(trends: Trend[], deal?: Partial<typeof SET_DEAL>) {
  TRENDS.length = 0;
  TRENDS.push(...trends);
  if (deal) Object.assign(SET_DEAL, deal);
}

/** "[여리루즈핏🤎] 미슈 루즈핏 니트 / 개강 데이트룩 클래식블랑" → "미슈 루즈핏 니트" */
export function shortTitle(title: string): string {
  const t = title.replace(/^\s*\[[^\]]*\]\s*/, '').split(' / ')[0].trim();
  return t || title;
}
