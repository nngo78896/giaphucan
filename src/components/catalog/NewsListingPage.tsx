import React from 'react';
import { CalendarDays, Newspaper } from 'lucide-react';
import { NewsArticleItem } from '../../types/store';
import { ProductImage } from '../common/ProductImage';

interface NewsListingPageProps {
  articles: NewsArticleItem[];
  onSelectNews: (article: NewsArticleItem) => void;
}

export const NewsListingPage: React.FC<NewsListingPageProps> = ({ articles, onSelectNews }) => (
  <section className="mx-auto w-full max-w-[1360px] px-4 py-6 pb-24 sm:px-6 sm:py-8 sm:pb-24 md:pb-8 lg:px-8">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <div className="flex items-center gap-2 text-sm font-semibold text-[#009B70]">
          <Newspaper className="h-4 w-4" aria-hidden="true" />
          <span>Tin tức & sự kiện</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold text-[#172033] sm:text-3xl">Tin tức GPA Tools</h1>
      </div>
      <span className="text-sm text-[#64748B]">{articles.length} bài viết</span>
    </div>

    {articles.length === 0 ? (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
        Chưa có bài viết nào.
      </div>
    ) : (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <button
            key={article.id}
            type="button"
            onClick={() => onSelectNews(article)}
            className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#16A37A] hover:shadow-md"
          >
            <div className="aspect-[16/9] w-full overflow-hidden bg-[#F1F3F6]">
              <ProductImage
                src={article.imageUrl}
                alt={article.title}
                visualKind={article.visualKind}
                accentColor={article.accentColor}
                loading="lazy"
                className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                <span className="rounded-full bg-[#ECFDF5] px-2 py-1 font-semibold text-[#00845F]">
                  {article.category}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  {article.publishedAt}
                </span>
              </div>
              <h2 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-[#172033] group-hover:text-[#00845F]">
                {article.title}
              </h2>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[#64748B]">
                {article.summary}
              </p>
              <span className="mt-4 text-sm font-semibold text-[#009B70]">Đọc bài viết →</span>
            </div>
          </button>
        ))}
      </div>
    )}
  </section>
);
