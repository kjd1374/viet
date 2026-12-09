import { useMemo, useState } from 'react';
import type { Category } from '../data/figure';
import { formatPrice, PRODUCT_BY_ID, type Product } from '../data/products';
import { SET_DEAL, shortTitle, TRENDS, type Trend } from '../data/trends';
import type { Decision } from '../store/types';
import { store } from '../store/instance';
import { wear, type Outfit } from '../store/outfit';
import { IconBack, IconBookmark } from './Icons';

const CAT_LABEL: Record<Category, string> = { top: '상의', bottom: '하의', dress: '원피스', outer: '아우터' };
const CAT_ORDER: Category[] = ['top', 'bottom', 'dress', 'outer'];

const productsOf = (t: Trend) => t.productIds.map((id) => PRODUCT_BY_ID.get(id)).filter((p): p is Product => !!p);

/** 첫 화면: 이번 주 한국에서 뜨는 스타일 카드 목록 */
export function TrendHome({ savedCount, onOpen, onSaved, onDeck }: {
  savedCount: number;
  onOpen: (trendId: string) => void;
  onSaved: () => void;
  onDeck: () => void;
}) {
  return (
    <section className="trends" aria-label="한국 트렌드">
      <header className="list-head">
        <h1>이번 주 한국 트렌드</h1>
        <button className="nav-btn" onClick={onSaved} aria-label={`담은 옷 ${savedCount}개`}>
          <IconBookmark size={18} />
          <b className="nav-count">{savedCount}</b>
        </button>
      </header>
      {SET_DEAL.note && <p className="trend-note">{SET_DEAL.note}</p>}
      <div className="trend-list">
        {TRENDS.map((t, i) => {
          const ps = productsOf(t);
          const cats = CAT_ORDER.filter((c) => ps.some((p) => p.category === c));
          return (
            <button key={t.id} className="trend-card" onClick={() => onOpen(t.id)} data-trend-id={t.id}>
              <span className="trend-cover">
                {ps.slice(0, 3).map((p) => (
                  <img key={p.id} src={p.imageUrl} alt="" loading={i < 2 ? 'eager' : 'lazy'} draggable={false} />
                ))}
              </span>
              <span className="trend-body">
                <span className="trend-rank">#{i + 1}</span>
                <span className="trend-title">{t.title}</span>
                {t.desc && <span className="trend-desc">{t.desc}</span>}
                <span className="trend-meta">
                  {cats.map((c) => CAT_LABEL[c]).join(' · ')} · {ps.length}벌
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <button className="btn-text trend-all" onClick={onDeck}>
        전체 상품 스와이프로 보기
      </button>
    </section>
  );
}

/** 트렌드 하나: 카테고리를 고르면 우리가 공급할 수 있는 옷을 쭉 보여 주고, 담아서 세트로 맞춘다 */
export function TrendDetail({ trendId, decisions, outfit, onBack, onInfo, onSet }: {
  trendId: string;
  decisions: Readonly<Record<string, Decision>>;
  outfit: Outfit;
  onBack: () => void;
  onInfo: (productId: string) => void;
  onSet: () => void;
}) {
  const trend = TRENDS.find((t) => t.id === trendId);
  const ps = useMemo(() => (trend ? productsOf(trend) : []), [trend]);
  const cats = CAT_ORDER.filter((c) => ps.some((p) => p.category === c));
  const [cat, setCat] = useState<Category | 'all'>('all');
  const shown = cat === 'all' ? ps : ps.filter((p) => p.category === cat);
  const isSaved = (id: string) => decisions[id]?.state === 'saved';
  const savedHere = ps.filter((p) => isSaved(p.id)).length;
  const savedAll = Object.values(decisions).filter((d) => d.state === 'saved').length;

  if (!trend)
    return (
      <section className="trends">
        <header className="list-head">
          <button className="icon-btn" onClick={onBack} aria-label="트렌드 목록으로">
            <IconBack />
          </button>
          <h1>트렌드</h1>
        </header>
        <div className="empty">
          <p className="empty-title">이 트렌드는 이제 없어요</p>
          <button className="btn" onClick={onBack}>트렌드 목록</button>
        </div>
      </section>
    );

  // 세트 맞추기: 이 트렌드에서 담은 옷 중 최근 것으로 비어 있는 자리를 채워서 보드를 연다
  const openSet = () => {
    const mine = ps
      .filter((p) => isSaved(p.id))
      .sort((a, b) => (decisions[b.id]?.updatedAt ?? 0) - (decisions[a.id]?.updatedAt ?? 0));
    let o = outfit;
    // 다른 트렌드에서 고른 옷이 자리에 있으면 이 트렌드 옷으로 바꾼다
    const here = new Set(trend.productIds);
    const savedNow = (id: string | null) => !!id && here.has(id) && decisions[id]?.state === 'saved';
    for (const p of mine) {
      const filled = (c: Category) => savedNow(o[c]);
      if (filled(p.category)) continue;
      if (p.category === 'dress' && (filled('top') || filled('bottom'))) continue;
      if ((p.category === 'top' || p.category === 'bottom') && filled('dress')) continue;
      o = wear(o, p);
    }
    if (o !== outfit) store.setOutfit(o);
    onSet();
  };

  const toggle = (p: Product) =>
    store.commit(p.id, isSaved(p.id) ? 'unseen' : 'saved', { expect: [decisions[p.id]?.state ?? 'unseen'] });

  return (
    <section className="trends trend-detail" aria-label={trend.title}>
      <header className="list-head">
        <button className="icon-btn" onClick={onBack} aria-label="트렌드 목록으로">
          <IconBack />
        </button>
        <h1>{trend.title}</h1>
      </header>
      {trend.desc && <p className="trend-note">{trend.desc}</p>}
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={cat === 'all'} className={cat === 'all' ? 'tab on' : 'tab'} onClick={() => setCat('all')}>
          전체 <span>{ps.length}</span>
        </button>
        {cats.map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} className={cat === c ? 'tab on' : 'tab'} onClick={() => setCat(c)}>
            {CAT_LABEL[c]} <span>{ps.filter((p) => p.category === c).length}</span>
          </button>
        ))}
      </div>
      <div className="trend-grid">
        {shown.map((p) => {
          const on = isSaved(p.id);
          return (
            <div key={p.id} className="tg-item" data-product-id={p.id}>
              <button className="tg-img" onClick={() => onInfo(p.id)} aria-label={`${shortTitle(p.title)} 자세히`}>
                <img src={p.imageUrl} alt="" loading="lazy" draggable={false} />
              </button>
              <button
                className={on ? 'tg-save on' : 'tg-save'}
                onClick={() => toggle(p)}
                aria-pressed={on}
                aria-label={on ? '담기 취소' : '세트에 담기'}
              >
                <IconBookmark size={18} />
              </button>
              <span className="tg-cap">
                <span className="tg-title">{shortTitle(p.title)}</span>
                <b>{formatPrice(p)}</b>
              </span>
            </div>
          );
        })}
      </div>
      <div className="trend-foot">
        <span className="muted small">
          이 트렌드에서 {savedHere}벌 담음
          {SET_DEAL.percent > 0 && ` · ${SET_DEAL.minItems}벌 이상 세트 ${SET_DEAL.percent}% 할인`}
        </span>
        <button className="btn btn-save" onClick={openSet} disabled={savedAll === 0}>
          세트 맞추기 {savedAll > 0 && <b>{savedAll}</b>}
        </button>
      </div>
    </section>
  );
}
