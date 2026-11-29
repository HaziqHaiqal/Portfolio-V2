'use client';

import {
  type FocusEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Check, PlayCircle, ShoppingCart } from 'lucide-react';
import type { WebsiteTemplate } from '@lib/supabase';
import type { FeaturedDeal } from '@lib/data';
import { formatRM } from '@lib/format';
import { HANDOFF, takeHandoff } from '@lib/handoff';
import {
  countLabel,
  packageOfTemplate,
  pageCount,
  realPriceOf,
  templateCategoryLabel,
  TEMPLATE_PROMO_TARGET,
  templatePromoTarget,
} from '@constants/services';
import UniversalImage from '@components/Media/UniversalImage';
import { PromoPrice } from '@components/Promo/PromoParts';
import { bestOffer } from './TemplateGallery';
import TemplateOrder from './TemplateOrder';
import { SIDE, TRY } from './PriceParts';

const FRAME = 'relative block overflow-hidden bg-gray-100 dark:bg-gray-900';
const HAIRLINE = 'ring-1 ring-gray-900/5 dark:ring-white/10';
const REDUCED = '(prefers-reduced-motion: reduce)';
const STAY = 6000;
// After a tap or click: long enough to read a demo's details.
const STAY_LONGER = 12000;
// Runs clockwise from the top centre, just outside a 160 by 100 thumbnail.
const RING =
  'M80-5H145.6A19.4 19.4 0 0 1 165 14.4V85.6A19.4 19.4 0 0 1 145.6 105H14.4A19.4 19.4 0 0 1-5 85.6V14.4A19.4 19.4 0 0 1 14.4-5Z';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function Shot({
  template,
  eager,
}: {
  template: WebsiteTemplate;
  eager?: boolean;
}) {
  return template.preview_image_url ? (
    <UniversalImage
      src={template.preview_image_url}
      alt={`${template.name} template preview`}
      width={0}
      height={0}
      className="absolute inset-0 h-full w-full object-cover"
      loading={eager ? 'eager' : undefined}
    />
  ) : null;
}

/** One demo shown big; it moves on to the next every few seconds, or later after a tap or click. */
export default function DemoSpotlight({
  templates,
  whatsappHref,
  deals = [],
}: {
  templates: WebsiteTemplate[];
  whatsappHref: string;
  deals?: FeaturedDeal[];
}) {
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [timer, setTimer] = useState({ turn: 0, ms: STAY });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [ordering, setOrdering] = useState<WebsiteTemplate | null>(null);
  const reduced = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED).matches,
    () => false
  );

  // "Order" on a demo hands its slug over to open the order.
  useEffect(() => {
    const slug = takeHandoff(HANDOFF.templateOrder);
    const at = templates.findIndex((item) => item.slug === slug);
    if (at < 0) return;
    const frame = requestAnimationFrame(() => {
      root.current?.scrollIntoView({ block: 'start' });
      setIndex(at);
      setOrdering(templates[at]);
    });
    return () => cancelAnimationFrame(frame);
  }, [templates]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { threshold: 0.4 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Keep the current thumbnail in view when the row scrolls sideways.
  useEffect(() => {
    const list = strip.current;
    const thumb = list?.children[index] as HTMLElement | undefined;
    if (!list || !thumb || list.scrollWidth <= list.clientWidth) return;
    const start = thumb.offsetLeft;
    if (
      start >= list.scrollLeft &&
      start + thumb.offsetWidth <= list.scrollLeft + list.clientWidth
    )
      return;
    const padding = parseFloat(getComputedStyle(list).scrollPaddingLeft) || 0;
    list.scrollTo({
      left: start - padding,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [index, reduced]);

  if (!templates.length) return null;

  const playing = !reduced && templates.length > 1;
  const running = playing && onScreen && !hovered && !focused && !ordering;
  const offers = templates.map((item) => bestOffer(deals, item, true));
  const template = templates[index];
  const offer = offers[index];

  const restart = (ms: number) =>
    setTimer(({ turn }) => ({ turn: turn + 1, ms }));
  const pick = (at: number) => {
    setIndex(at);
    restart(STAY_LONGER);
  };
  const hover = (value: boolean) => (event: PointerEvent) => {
    if (event.pointerType === 'mouse') setHovered(value);
  };
  // Not on the thumbnails, or the ring would look stuck after a click.
  const pauseOnHover = {
    onPointerEnter: hover(true),
    onPointerLeave: hover(false),
  };

  return (
    <>
      <div
        ref={root}
        className="scroll-mt-28"
        onPointerDown={() => restart(STAY_LONGER)}
        onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setFocused(false);
        }}
      >
        <div className="grid gap-6 max-sm:gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-x-12 lg:gap-y-10">
          <a
            href={template.demo_url ?? undefined}
            aria-label={`Try the ${template.name} demo live`}
            {...pauseOnHover}
            className={`${FRAME} ${HAIRLINE} aspect-[16/10] rounded-3xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-500/40`}
          >
            {templates.map((item, k) => (
              <span
                key={item.id}
                className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${
                  k === index ? 'z-[1] opacity-100' : 'opacity-0 delay-700'
                }`}
              >
                <Shot template={item} eager={k === 0} />
              </span>
            ))}
            {offer && (
              <span className="absolute left-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-1 text-xs text-white shadow-lg">
                <span className="font-bold uppercase tracking-wider">Deal</span>
                {formatRM(offer.saving)} off
              </span>
            )}
          </a>

          <div {...pauseOnHover} className="order-3 grid min-w-0 lg:order-2">
            {templates.map((item, k) => {
              const pkg = packageOfTemplate(item);
              const real = realPriceOf(item);
              const count = pageCount(item.pages);
              const active = k === index;
              return (
                <div
                  key={item.id}
                  inert={!active}
                  className={`col-start-1 row-start-1 flex min-w-0 flex-col transition motion-reduce:transition-none max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:grid-rows-[auto_auto_1fr_auto] max-sm:gap-x-3 lg:justify-center ${
                    active
                      ? 'opacity-100 delay-150 duration-300'
                      : 'translate-y-2 opacity-0 duration-150'
                  }`}
                >
                  <p className="text-sm text-gray-500 dark:text-gray-400 max-sm:row-start-2">
                    {templateCategoryLabel(item.category)}
                    {count !== null && ` · ${countLabel(count, 'page')}`}
                  </p>
                  <h3 className="mt-1 text-3xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 max-sm:row-start-1 max-sm:mt-0 max-sm:text-2xl">
                    {item.name}
                  </h3>
                  {/* Short phones have no room for it above the buttons. */}
                  <p className="mt-3 leading-relaxed text-gray-600 dark:text-gray-400 max-sm:col-span-2 max-sm:row-start-3 max-sm:mt-2 max-sm:text-sm max-sm:leading-relaxed max-sm:[@media(max-height:759px)]:hidden">
                    {item.description}
                  </p>
                  <ul className="mt-5 hidden space-y-2 sm:block">
                    {item.features.slice(0, 3).map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300"
                      >
                        <Check
                          size={16}
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-green-600 dark:text-green-400"
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-6 text-3xl font-black tracking-tight text-gray-900 dark:text-white max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 max-sm:mt-0 max-sm:flex-col max-sm:flex-nowrap max-sm:items-end max-sm:pt-0 max-sm:text-2xl lg:mt-0">
                    <span className="sm:contents max-sm:[&>s]:text-sm">
                      <PromoPrice
                        target={[
                          TEMPLATE_PROMO_TARGET.id,
                          templatePromoTarget(item.slug),
                        ]}
                        price={item.price}
                        salePrice={
                          offers[k] ? item.price - offers[k].saving : undefined
                        }
                      />
                    </span>
                    {real > item.price && (
                      <span className="text-sm font-medium tracking-normal text-gray-500 dark:text-gray-400">
                        <span className="sr-only">
                          {real > pkg.bundle.price
                            ? 'Custom build price: '
                            : `${pkg.bundle.name} package price: `}
                        </span>
                        <s>{formatRM(real)}</s>
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400 max-sm:hidden">
                    {pkg.bundle.name} package, ready-made design
                  </p>
                  <div className="mt-5 flex items-center gap-2 max-sm:col-span-2 max-sm:row-start-4 max-sm:mt-4 sm:max-w-sm">
                    <a href={item.demo_url ?? undefined} className={TRY}>
                      <PlayCircle size={18} aria-hidden="true" />
                      Try it live
                    </a>
                    <button
                      type="button"
                      onClick={() => setOrdering(item)}
                      aria-label={`Order ${item.name}`}
                      className={`${SIDE} gap-2`}
                    >
                      <ShoppingCart size={20} aria-hidden="true" />
                      Order
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            ref={strip}
            role="group"
            aria-label="Choose a demo"
            className="relative order-2 -mx-6 -mt-2 flex snap-x scroll-px-6 gap-4 overflow-x-auto px-6 pb-1 pt-2 [scrollbar-width:none] max-sm:gap-3.5 max-sm:pb-0 sm:-mx-2 sm:scroll-px-2 sm:px-2 lg:order-3 lg:col-span-2 lg:mx-0 lg:grid lg:grid-cols-8 lg:overflow-visible lg:px-0"
          >
            {templates.map((item, k) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={k === index}
                onClick={() => pick(k)}
                className="group relative w-28 shrink-0 snap-start text-left focus-visible:outline-none max-sm:w-16 max-sm:py-1 lg:w-auto"
              >
                <span className="relative block">
                  <span
                    className={`${FRAME} ${HAIRLINE} aspect-[16/10] rounded-[9%/14.4%] transition group-focus-visible:ring-4 group-focus-visible:ring-green-500/40 ${
                      k === index ? '' : 'opacity-60 group-hover:opacity-100'
                    }`}
                  >
                    <Shot template={item} />
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 160 100"
                    fill="none"
                    strokeWidth={3}
                    strokeLinecap="round"
                    className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible transition-opacity motion-reduce:transition-none max-sm:[stroke-width:5] ${
                      timer.ms === STAY ? 'duration-300' : 'duration-0'
                    } ${k === index ? 'opacity-100' : 'opacity-0'}`}
                  >
                    <path
                      d={RING}
                      className="stroke-gray-900/10 dark:stroke-white/15"
                    />
                    <path
                      key={timer.turn}
                      d={RING}
                      pathLength={1}
                      strokeDasharray="1 1"
                      onAnimationEnd={() => {
                        setIndex((k + 1) % templates.length);
                        restart(STAY);
                      }}
                      style={{
                        animationDuration: `${timer.ms}ms`,
                        animationPlayState: running ? 'running' : 'paused',
                      }}
                      className={`stroke-green-500 dark:stroke-green-400 ${
                        k === index && playing
                          ? 'animate-[tpl-draw_6s_linear_both]'
                          : ''
                      }`}
                    />
                  </svg>
                </span>
                <span
                  className={`mt-3 block truncate text-sm font-semibold max-sm:sr-only ${
                    k === index
                      ? 'text-gray-900 dark:text-white'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {item.name}
                </span>
                <span className="block text-xs tabular-nums text-gray-500 dark:text-gray-400 max-sm:sr-only">
                  {formatRM(
                    offers[k] ? item.price - offers[k].saving : item.price
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {ordering && (
        <TemplateOrder
          key={ordering.id}
          template={ordering}
          sale={bestOffer(deals, ordering, true)?.deal ?? null}
          suggestion={bestOffer(deals, ordering, false)?.deal ?? null}
          whatsappHref={whatsappHref}
          onClose={() => {
            setOrdering(null);
            restart(STAY_LONGER);
          }}
        />
      )}
    </>
  );
}
