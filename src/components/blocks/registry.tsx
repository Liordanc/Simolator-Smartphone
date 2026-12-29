'use client';

/**
 * All 12 M3 component blocks — dual renderWireframe()/renderPreview() modes.
 * Dimensions follow official M3: top app bar 64dp, search bar 56dp,
 * navigation bar 80dp, list item 72dp (two-line), FAB 56dp, switch 52×32dp.
 * Accent wiring: --app-primary drives FAB, nav bar, primary buttons,
 * outgoing chat bubbles — instantly reactive to per-screen App Accent.
 */
import { useState } from 'react';
import {
  Search, Send, MessageSquare, MessageSquarePlus, Phone, CircleDashed, Star, Plus, Check, ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import { BLOCK_RENDERERS, type BlockContext } from './index';
import { parseProps, REGISTRY } from '@/engine/component-registry';
import type { ComponentBlock } from '@/schemas/component-block';
import type { ChatMessage, ComponentType } from '@/schemas/component-block';

const ICONS: Record<string, LucideIcon> = {
  search: Search, send: Send, message: MessageSquare, 'message-plus': MessageSquarePlus,
  phone: Phone, updates: CircleDashed, star: Star, plus: Plus, check: Check,
  back: ArrowRight, // RTL: back points toward inline-start (physical right)
};
const icon = (name: string | undefined, size = 20) => {
  const C = ICONS[name ?? ''] ?? Star;
  return <C size={size} />;
};

/** click routing: preview → actions; edit → select (plain helper, not a hook) */
function interact(block: ComponentBlock, ctx: BlockContext) {
  return {
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      if (ctx.preview) ctx.onAction(block);
      else ctx.onSelect(block.id);
    },
    selCls: ctx.selectedBlockId === block.id ? 'ring-2 ring-[var(--studio-focus-ring)] ring-offset-1' : '',
  };
}

/** typed per-block props (validated through the registry Zod schema) */
const P = <T extends ComponentType>(type: T, block: ComponentBlock) =>
  parseProps(type, block.props);

/* ---------------- top_app_bar (64dp, tabs 48dp) ---------------- */
BLOCK_RENDERERS.top_app_bar = {
  render: (block, ctx) => {
    const p = P('top_app_bar' as const, block);
    const it = interact(block, ctx);
    const [activeTab, setActiveTab] = useState(p.activeTab);
    if (ctx.wireframe) {
      return (
        <div onClick={it.onClick} className={`h-16 border-b border-dashed border-[var(--app-wireframe-stroke)] px-4 ${it.selCls}`}>
          <div className="flex h-8 items-center gap-3">
            {p.showBack && <div className="h-6 w-6 rounded-sm border border-dashed border-[var(--app-wireframe-stroke)]" />}
            <span className="text-title-sm text-[var(--app-on-surface)]">{p.title.he}</span>
            <div className="ms-auto h-6 w-6 rounded-full border border-dashed border-[var(--app-wireframe-stroke)]" />
          </div>
          {p.tabs.length > 0 && (
            <div className="mt-1 flex gap-4">
              {p.tabs.map((t, i) => (
                <div key={i} className={`h-1.5 w-10 rounded-full ${i === activeTab ? 'bg-[var(--app-wireframe-stroke-strong)]' : 'border border-dashed border-[var(--app-wireframe-stroke)]'}`} />
              ))}
            </div>
          )}
        </div>
      );
    }
    return (
      <div onClick={it.onClick} className={it.selCls}>
        <div className="flex h-16 items-center gap-3 px-4 pt-2">
          {p.showBack && (
            <button className="grid h-12 w-12 place-items-center rounded-full text-[var(--app-on-surface)]" aria-label="חזרה">
              {icon('back', 22)}
            </button>
          )}
          <div className="min-w-0">
            <div className="truncate text-title-md text-[var(--app-on-surface)]">{p.title.he}</div>
            {p.subtitle && <div className="truncate text-label-md text-[var(--app-on-surface-variant)]">{p.subtitle.he}</div>}
          </div>
          <div className="ms-auto flex h-12 w-12 items-center justify-center rounded-full">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-[var(--app-primary)] text-[var(--app-on-primary)] text-label-md">
              {(p.title.he.match(/[\u0590-\u05FF]/g)?.slice(0, 2).join('')) || 'A'}
            </div>
          </div>
        </div>
        {p.tabs.length > 0 && (
          <div className="flex h-12 items-stretch">
            {p.tabs.map((t, i) => (
              <button
                key={i}
                onClick={(e) => { e.stopPropagation(); setActiveTab(i); }}
                className={`relative flex-1 text-label-lg ${
                  i === activeTab ? 'text-[var(--app-primary)]' : 'text-[var(--app-on-surface-variant)]'
                }`}
              >
                {t.he}
                {i === activeTab && (
                  <span className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-[var(--app-primary)]" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  },
};

/* ---------------- search_bar (56dp) ---------------- */
BLOCK_RENDERERS.search_bar = {
  render: (block, ctx) => {
    const p = P('search_bar' as const, block);
    const it = interact(block, ctx);
    const base = 'flex h-14 w-full items-center gap-3 rounded-full px-4';
    return ctx.wireframe ? (
      <div onClick={it.onClick} className={`${base} border border-dashed border-[var(--app-wireframe-stroke)] bg-[var(--app-wireframe-fill)] ${it.selCls}`}>
        <div className="h-6 w-6 rounded-full border border-dashed border-[var(--app-wireframe-stroke)]" />
        <div className="h-3 w-24 rounded-full bg-[var(--app-wireframe-fill)] border border-dashed border-[var(--app-wireframe-stroke)]" />
      </div>
    ) : (
      <div onClick={it.onClick} className={`${base} bg-[color:var(--app-on-surface)]/10 ${it.selCls}`}>
        <span className="text-[var(--app-on-surface-variant)]">{icon('search', 20)}</span>
        <span className="text-body-md text-[var(--app-on-surface-variant)]">{p.placeholder.he}</span>
      </div>
    );
  },
};

/* ---------------- navigation_bar (80dp, 3–5 destinations) ---------------- */
BLOCK_RENDERERS.navigation_bar = {
  render: (block, ctx) => {
    const p = P('navigation_bar' as const, block);
    const it = interact(block, ctx);
    const [active, setActive] = useState(p.activeIndex);
    return (
      <div onClick={it.onClick} className={`flex h-20 items-stretch border-t border-[var(--app-outline-variant)] ${it.selCls}`}>
        {p.labels.map((l, i) => {
          const on = i === active;
          return (
            <button
              key={i}
              onClick={(e) => { e.stopPropagation(); setActive(i); }}
              className="flex flex-1 flex-col items-center justify-center gap-1"
              aria-current={on ? 'page' : undefined}
            >
              <span
                className={`grid h-8 w-16 place-items-center rounded-full transition-colors ${
                  on && !ctx.wireframe
                    ? 'bg-[var(--app-primary)] text-[var(--app-on-primary)]'
                    : 'text-[var(--app-on-surface-variant)]'
                }`}
              >
                {icon(p.icons[i] ?? 'message', 20)}
              </span>
              <span className={`text-label-md ${on ? 'text-[var(--app-on-surface)]' : 'text-[var(--app-on-surface-variant)]'}`}>
                {l.he}
              </span>
            </button>
          );
        })}
      </div>
    );
  },
};

/* ---------------- filter_chips (32dp, interactive toggle) ---------------- */
BLOCK_RENDERERS.filter_chips = {
  render: (block, ctx) => {
    const p = P('filter_chips' as const, block);
    const it = interact(block, ctx);
    const [sel, setSel] = useState(p.selected);
    return (
      <div onClick={it.onClick} className={`flex flex-wrap gap-2 ${it.selCls}`}>
        {p.chips.map((c, i) => {
          const on = i === sel;
          return (
            <button
              key={i}
              onClick={(e) => { e.stopPropagation(); setSel(on ? -1 : i); }}
              className={`flex h-8 items-center gap-1 rounded-full border px-3 text-label-lg transition-colors ${
                ctx.wireframe
                  ? 'border-dashed border-[var(--app-wireframe-stroke)] text-[var(--app-on-surface)]'
                  : on
                    ? 'border-transparent bg-[var(--app-primary)] text-[var(--app-on-primary)]'
                    : 'border-[var(--app-outline-variant)] text-[var(--app-on-surface-variant)]'
              }`}
            >
              {on && !ctx.wireframe && <Check size={14} />}
              {c.he}
            </button>
          );
        })}
      </div>
    );
  },
};

/* ---------------- list_item (72dp two-line + avatar 40dp) ---------------- */
BLOCK_RENDERERS.list_item = {
  render: (block, ctx) => {
    const p = P('list_item' as const, block);
    const it = interact(block, ctx);
    if (ctx.wireframe) {
      return (
        <div onClick={it.onClick} className={`flex min-h-[72px] items-center gap-3 px-4 ${it.selCls}`}>
          <div className="h-10 w-10 shrink-0 rounded-full border border-dashed border-[var(--app-wireframe-stroke)]" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="h-3 w-2/5 rounded-full bg-[var(--app-wireframe-fill)] border border-dashed border-[var(--app-wireframe-stroke)]" />
            <div className="h-2.5 w-3/5 rounded-full border border-dashed border-[var(--app-wireframe-stroke)]" />
          </div>
          <span className="text-label-sm text-[var(--app-on-surface-variant)]">{p.timestamp ?? ''}</span>
        </div>
      );
    }
    return (
      <div onClick={it.onClick} className={`flex min-h-[72px] items-center gap-3 px-4 hover:bg-[color:var(--app-on-surface)]/5 ${it.selCls}`}>
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--app-primary)] text-label-lg text-[var(--app-on-primary)]">
          {p.avatarInitials ?? ''}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="truncate text-body-lg text-[var(--app-on-surface)]">{p.title.he}</span>
            {p.unread > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--app-primary)] px-1 text-label-sm text-[var(--app-on-primary)]">
                {p.unread}
              </span>
            )}
          </div>
          {p.subtitle && (
            <div className="truncate text-body-md text-[var(--app-on-surface-variant)]">{p.subtitle.he}</div>
          )}
        </div>
        <span className="shrink-0 self-start pt-1 text-label-md text-[var(--app-on-surface-variant)]">{p.timestamp ?? ''}</span>
      </div>
    );
  },
};

/* ---------------- card ---------------- */
BLOCK_RENDERERS.card = {
  render: (block, ctx) => {
    const p = P('card' as const, block);
    const it = interact(block, ctx);
    return ctx.wireframe ? (
      <div onClick={it.onClick} className={`rounded-m3-lg border border-dashed border-[var(--app-wireframe-stroke)] p-4 ${it.selCls}`}>
        <div className="mb-2 h-3 w-1/2 rounded-full border border-dashed border-[var(--app-wireframe-stroke)]" />
        <div className="h-2.5 w-full rounded-full border border-dashed border-[var(--app-wireframe-stroke)]" />
      </div>
    ) : (
      <div onClick={it.onClick} className={`rounded-m3-lg bg-[color:var(--app-on-surface)]/8 p-4 ${it.selCls}`}>
        <div className="mb-1 text-title-md text-[var(--app-on-surface)]">{p.title.he}</div>
        {p.message && <div className="text-body-md text-[var(--app-on-surface-variant)]">{p.message.he}</div>}
      </div>
    );
  },
};

/* ---------------- section_divider ---------------- */
BLOCK_RENDERERS.section_divider = {
  render: (block, ctx) => {
    const p = P('section_divider' as const, block);
    const it = interact(block, ctx);
    return (
      <div onClick={it.onClick} className={`flex items-center gap-3 px-4 py-2 ${it.selCls}`}>
        <span className="h-px flex-1 bg-[var(--app-outline-variant)]" />
        {p.label && <span className="text-label-md text-[var(--app-on-surface-variant)]">{p.label.he}</span>}
        <span className="h-px flex-1 bg-[var(--app-outline-variant)]" />
      </div>
    );
  },
};

/* ---------------- chat_stream (RTL bubbles + ✓✓ + live sending) ---------------- */
BLOCK_RENDERERS.chat_stream = {
  render: (block, ctx) => {
    const p = P('chat_stream' as const, block);
    const it = interact(block, ctx);
    const [draft, setDraft] = useState('');
    const [extra, setExtra] = useState<ChatMessage[]>([]);

    const send = () => {
      const text = draft.trim();
      if (!text) return;
      const now = new Date();
      setExtra((m) => [
        ...m,
        { text: { he: text }, variant: 'outgoing', time: `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`, status: 'sent' },
      ]);
      setDraft('');
      if (ctx.preview) ctx.onAction(block);
    };

    const messages = [...p.messages, ...extra];

    return (
      <div onClick={it.onClick} className={`flex min-h-24 flex-col ${it.selCls}`}>
        <div className="flex flex-1 flex-col justify-end gap-2 py-2">
          {messages.map((m, i) => {
            const outgoing = m.variant === 'outgoing';
            return (
              <div key={i} className={`flex ${outgoing ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[75%] px-3 py-2 text-body-md ${
                    ctx.wireframe
                      ? 'rounded-m3-md border border-dashed border-[var(--app-wireframe-stroke)] text-[var(--app-on-surface)]'
                      : outgoing
                        ? 'rounded-m3-lg rounded-ee-sm bg-[var(--app-primary)] text-[var(--app-on-primary)]'
                        : 'rounded-m3-lg rounded-es-sm bg-[color:var(--app-on-surface)]/10 text-[var(--app-on-surface)]'
                  }`}
                  dir="rtl"
                >
                  {m.text.he}
                  <span className="ms-2 inline-flex items-center gap-0.5 align-bottom text-[10px] opacity-70" dir="ltr">
                    {m.time}
                    {outgoing && (m.status === 'read' ? <span className="text-[var(--app-on-primary)] opacity-100">✓✓</span> : <span>✓✓</span>)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); send(); } }}
            placeholder={p.placeholder.he}
            disabled={!ctx.preview}
            className={`h-12 flex-1 rounded-full px-4 text-body-md outline-none ${
              ctx.wireframe
                ? 'border border-dashed border-[var(--app-wireframe-stroke)] bg-[var(--app-wireframe-fill)] text-[var(--app-on-surface)]'
                : 'bg-[color:var(--app-on-surface)]/10 text-[var(--app-on-surface)] placeholder:text-[var(--app-on-surface-variant)]'
            }`}
          />
          <button
            onClick={(e) => { e.stopPropagation(); send(); }}
            aria-label="שלח"
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${
              ctx.wireframe
                ? 'border border-dashed border-[var(--app-wireframe-stroke)] text-[var(--app-on-surface)]'
                : 'bg-[var(--app-primary)] text-[var(--app-on-primary)]'
            }`}
          >
            {icon('send', 18)}
          </button>
        </div>
      </div>
    );
  },
};

/* ---------------- button (40dp, 4 variants) ---------------- */
BLOCK_RENDERERS.button = {
  render: (block, ctx) => {
    const p = P('button' as const, block);
    const it = interact(block, ctx);
    const variants: Record<string, string> = {
      filled: 'bg-[var(--app-primary)] text-[var(--app-on-primary)]',
      tonal: 'bg-[var(--app-primary)]/25 text-[var(--app-on-surface)]',
      outlined: 'border border-[var(--app-outline-variant)] text-[var(--app-primary)]',
      text: 'text-[var(--app-primary)]',
    };
    return (
      <button
        onClick={it.onClick}
        className={`flex h-10 items-center justify-center gap-2 self-center rounded-full px-6 text-label-lg ${
          ctx.wireframe
            ? 'border border-dashed border-[var(--app-wireframe-stroke)] text-[var(--app-on-surface)]'
            : variants[p.variant]
        } ${it.selCls}`}
      >
        {p.icon && icon(p.icon, 16)}
        {p.label.he}
      </button>
    );
  },
};

/* ---------------- fab (56dp) ---------------- */
BLOCK_RENDERERS.fab = {
  render: (block, ctx) => {
    const p = P('fab' as const, block);
    const it = interact(block, ctx);
    return (
      <button
        onClick={it.onClick}
        aria-label={p.label?.he ?? 'פעולה'}
        className={`flex h-14 items-center gap-2 self-end rounded-m3-lg px-4 shadow-lg ${
          ctx.wireframe
            ? 'border-2 border-dashed border-[var(--app-wireframe-stroke-strong)] text-[var(--app-on-surface)]'
            : 'bg-[var(--app-primary)] text-[var(--app-on-primary)]'
        } ${it.selCls}`}
      >
        {icon(p.icon, 22)}
        {p.label && !ctx.wireframe && <span className="text-label-lg">{p.label.he}</span>}
      </button>
    );
  },
};

/* ---------------- switch_row (52×32dp M3 switch, interactive) ---------------- */
BLOCK_RENDERERS.switch_row = {
  render: (block, ctx) => {
    const p = P('switch_row' as const, block);
    const it = interact(block, ctx);
    const [on, setOn] = useState(p.checked);
    return (
      <div
        onClick={it.onClick}
        className={`flex min-h-16 items-center gap-4 px-1 ${it.selCls}`}
        role="group"
      >
        <div className="min-w-0 flex-1">
          <div className="text-body-lg text-[var(--app-on-surface)]">{p.label.he}</div>
          {p.description && <div className="text-body-md text-[var(--app-on-surface-variant)]">{p.description.he}</div>}
        </div>
        <button
          role="switch"
          aria-checked={on}
          aria-label={p.label.he}
          onClick={(e) => { e.stopPropagation(); setOn(!on); if (ctx.preview) ctx.onAction(block); }}
          className={`relative h-8 w-[52px] shrink-0 rounded-full transition-colors m3-motion-short4 ${
            ctx.wireframe
              ? 'border-2 border-dashed border-[var(--app-wireframe-stroke)]'
              : on
                ? 'bg-[var(--app-primary)]'
                : 'border-2 border-[var(--app-outline-variant)] bg-[color:var(--app-on-surface)]/10'
          }`}
        >
          <span
            className={`absolute top-1/2 -translate-y-1/2 transition-all m3-motion-short4 ${
              ctx.wireframe ? 'bg-[var(--app-wireframe-stroke-strong)]' : on ? 'bg-[var(--app-on-primary)]' : 'bg-[var(--app-outline)]'
            } ${on ? 'h-6 w-6' : 'h-4 w-4'}`}
            style={{ [on ? 'insetInlineStart' : 'insetInlineEnd']: '4px' } as React.CSSProperties}
          />
        </button>
      </div>
    );
  },
};

/* ---------------- icon_tile (80dp column tile) ---------------- */
BLOCK_RENDERERS.icon_tile = {
  render: (block, ctx) => {
    const p = P('icon_tile' as const, block);
    const it = interact(block, ctx);
    return (
      <div onClick={it.onClick} className={`flex h-20 w-20 flex-col items-center justify-center gap-1 ${it.selCls}`}>
        <div className={`relative grid h-12 w-12 place-items-center rounded-m3-lg ${
          ctx.wireframe ? 'border border-dashed border-[var(--app-wireframe-stroke)] text-[var(--app-on-surface)]' : 'bg-[var(--app-primary)]/20 text-[var(--app-primary)]'
        }`}>
          {icon(p.icon, 22)}
          {p.badge > 0 && (
            <span className="absolute -top-1 -end-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--app-primary)] px-1 text-label-sm text-[var(--app-on-primary)]">
              {p.badge}
            </span>
          )}
        </div>
        <span className="w-full truncate text-center text-label-md text-[var(--app-on-surface)]">{p.label.he}</span>
      </div>
    );
  },
};

export {};
