import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import {
  MAX_TICKER_SPEED,
  MIN_TICKER_SPEED,
  TICKER_SPEED_PRESETS,
  TickerItem,
  TickerPriority,
  TickerScheduleStatus,
  clampTickerSpeed,
  createDefaultTickerConfig,
  getTickerItemScheduleStatus,
  getVisibleTickerItems,
  isSafeTickerUrl,
} from '../../data/tickerDefaults';
import { NewsTickerStrip } from '../NewsTickerStrip';
import {
  HoldToConfirm,
  ToggleSquashSwitch,
} from '../motion/MotionPrimitives';

interface HeadlineFormState {
  id?: string;
  text: string;
  textUr: string;
  priority: TickerPriority;
  linkUrl: string;
  startDate: string;
  endDate: string;
  enabled: boolean;
}

const emptyHeadlineForm: HeadlineFormState = {
  text: '',
  textUr: '',
  priority: 'normal',
  linkUrl: '',
  startDate: '',
  endDate: '',
  enabled: true,
};

const PRIORITY_LABELS: Record<TickerPriority, string> = {
  high: 'High priority',
  normal: 'Normal priority',
  low: 'Low priority',
};

const STATUS_META: Record<
  TickerScheduleStatus,
  { label: string; className: string }
> = {
  active: { label: 'Live', className: 'text-[#064E3B] font-semibold' },
  scheduled: { label: 'Scheduled', className: 'text-[#8B6A1A] font-semibold' },
  expired: { label: 'Expired', className: 'text-[#9B1C1C] font-semibold' },
  disabled: { label: 'Disabled', className: 'text-[#777777] font-medium' },
};

export const TickerManager: React.FC = () => {
  const { config, updateTickerConfig } = useStore();
  const { showToast } = useToast();
  const ticker = config.ticker;

  const [form, setForm] = useState<HeadlineFormState>(emptyHeadlineForm);
  const [formError, setFormError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [previewUrdu, setPreviewUrdu] = useState(false);

  const orderedItems = useMemo(
    () =>
      [...ticker.items].sort((a, b) => {
        const orderDiff = a.order - b.order;
        if (orderDiff !== 0) return orderDiff;
        return a.createdAt.localeCompare(b.createdAt);
      }),
    [ticker.items]
  );

  const activeCount = useMemo(
    () => getVisibleTickerItems(ticker).length,
    [ticker]
  );

  const openAddForm = () => {
    setForm(emptyHeadlineForm);
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (item: TickerItem) => {
    setForm({
      id: item.id,
      text: item.text,
      textUr: item.textUr || '',
      priority: item.priority,
      linkUrl: item.linkUrl || '',
      startDate: item.startDate || '',
      endDate: item.endDate || '',
      enabled: item.enabled,
    });
    setFormError('');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(emptyHeadlineForm);
    setFormError('');
  };

  const handleSaveHeadline = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = form.text.trim();
    const trimmedUr = form.textUr.trim();
    const trimmedLink = form.linkUrl.trim();

    if (!trimmedText) {
      setFormError('Please enter a headline message in English.');
      return;
    }

    if (trimmedLink && !isSafeTickerUrl(trimmedLink)) {
      setFormError(
        'Enter a relative store path starting with / (e.g. /shop) or a full https:// URL.'
      );
      return;
    }

    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setFormError('End date cannot be earlier than start date.');
      return;
    }

    const nowIso = new Date().toISOString();

    if (form.id) {
      updateTickerConfig((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === form.id
            ? {
                ...item,
                text: trimmedText,
                textUr: trimmedUr || undefined,
                priority: form.priority,
                linkUrl: trimmedLink || undefined,
                startDate: form.startDate || undefined,
                endDate: form.endDate || undefined,
                enabled: form.enabled,
                updatedAt: nowIso,
              }
            : item
        ),
      }));
      showToast('Ticker headline updated.');
    } else {
      const nextOrder =
        orderedItems.length > 0
          ? orderedItems[orderedItems.length - 1].order + 1
          : 0;
      const newItem: TickerItem = {
        id: `ticker-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        text: trimmedText,
        textUr: trimmedUr || undefined,
        priority: form.priority,
        linkUrl: trimmedLink || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        enabled: form.enabled,
        order: nextOrder,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      updateTickerConfig((prev) => ({
        ...prev,
        items: [...prev.items, newItem],
      }));
      showToast('Ticker headline added.');
    }

    closeForm();
  };

  const handleToggleItem = (id: string, nextEnabled: boolean) => {
    updateTickerConfig((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id
          ? { ...item, enabled: nextEnabled, updatedAt: new Date().toISOString() }
          : item
      ),
    }));
  };

  const handleDeleteItem = (id: string) => {
    updateTickerConfig((prev) => {
      const remaining = prev.items
        .filter((item) => item.id !== id)
        .sort((a, b) => a.order - b.order)
        .map((item, idx) => ({ ...item, order: idx }));
      return { ...prev, items: remaining };
    });
    if (form.id === id) {
      closeForm();
    }
    showToast('Ticker headline deleted.', 'info');
  };

  const handleMoveItem = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedItems.length) return;

    const reordered = [...orderedItems];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const normalized = reordered.map((item, idx) => ({
      ...item,
      order: idx,
      updatedAt: new Date().toISOString(),
    }));

    updateTickerConfig((prev) => ({
      ...prev,
      items: normalized,
    }));
  };

  const handleResetDefaults = () => {
    updateTickerConfig(createDefaultTickerConfig());
    closeForm();
    showToast(`Default ${config.brandName} ticker headlines restored.`, 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header & Honest Local-Only Persistence Notice */}
      <div className="bg-white border border-[#E6E3DA] p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-[#0B0B0B]">
              Announcement / News Ticker Management
            </h2>
            <p className="text-xs text-[#6B7280] mt-1">
              Control the top scrolling headline bar shown beside your phone numbers and language switch.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-[#6B7280] tabular-nums">
              {activeCount} active · {orderedItems.length} total
            </span>
          </div>
        </div>
        <p className="text-xs text-[#6B7280] bg-[#F8F7F2] border border-[#E6E3DA] px-4 py-2.5">
          Storage notice: Headline edits and speed settings save to{' '}
          <strong className="font-semibold text-[#0B0B0B]">this browser&apos;s localStorage only</strong>.
          Changes will not sync to other visitors&apos; devices until connected to a central backend API or database.
        </p>
      </div>

      {/* Live Preview */}
      <div className="bg-white border border-[#E6E3DA] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#0B0B0B]">
            Live Ticker Preview
          </span>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setPreviewUrdu(false)}
              className={`px-2.5 py-1 border transition-colors cursor-pointer ${
                !previewUrdu
                  ? 'bg-[#064E3B] text-white border-[#064E3B]'
                  : 'bg-white text-[#0B0B0B] border-[#E6E3DA] hover:border-[#064E3B]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setPreviewUrdu(true)}
              className={`px-2.5 py-1 border transition-colors cursor-pointer ${
                previewUrdu
                  ? 'bg-[#064E3B] text-white border-[#064E3B]'
                  : 'bg-white text-[#0B0B0B] border-[#E6E3DA] hover:border-[#064E3B]'
              }`}
            >
              اردو
            </button>
          </div>
        </div>

        <div className="bg-[#022C22] border border-[#D4AF37]/30 min-h-[36px] flex items-stretch overflow-hidden">
          {ticker.enabled && activeCount > 0 ? (
            <NewsTickerStrip ticker={ticker} isUrdu={previewUrdu} />
          ) : (
            <div className="px-4 py-2 text-xs text-white/75 flex items-center">
              {ticker.enabled
                ? 'No live headlines scheduled for today. Add or enable a headline below.'
                : 'Ticker is currently disabled. Phone numbers and the language toggle remain visible.'}
            </div>
          )}
        </div>
      </div>

      {/* Playback & Appearance Controls */}
      <div className="bg-white border border-[#E6E3DA] p-6 space-y-5">
        <h3 className="font-serif text-xl text-[#0B0B0B]">Playback Settings</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <ToggleSquashSwitch
            checked={ticker.enabled}
            onChange={(checked) => updateTickerConfig({ enabled: checked })}
            label="Enable news ticker"
            description="Show or hide scrolling headlines globally in this browser"
          />

          <ToggleSquashSwitch
            checked={ticker.pauseOnHover}
            onChange={(checked) => updateTickerConfig({ pauseOnHover: checked })}
            label="Pause on hover"
            description="Desktop visitors can pause motion by hovering the bar"
          />

          <ToggleSquashSwitch
            checked={ticker.showLabel}
            onChange={(checked) => updateTickerConfig({ showLabel: checked })}
            label="Show channel label"
            description="Display the gold left label cell beside headlines"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#E6E3DA]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="ticker-speed-slider"
                className="text-xs font-semibold text-[#0B0B0B]"
              >
                Scrolling Speed (seconds per loop)
              </label>
              <span className="text-xs font-semibold text-[#064E3B] tabular-nums">
                {ticker.speedSeconds}s
              </span>
            </div>

            <input
              id="ticker-speed-slider"
              type="range"
              min={MIN_TICKER_SPEED}
              max={MAX_TICKER_SPEED}
              step={2}
              value={ticker.speedSeconds}
              onChange={(e) =>
                updateTickerConfig({
                  speedSeconds: clampTickerSpeed(Number(e.target.value)),
                })
              }
              className="w-full accent-[#064E3B] cursor-pointer"
            />

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(
                [
                  { id: 'slow', label: 'Slow', value: TICKER_SPEED_PRESETS.slow },
                  { id: 'medium', label: 'Medium', value: TICKER_SPEED_PRESETS.medium },
                  { id: 'fast', label: 'Fast', value: TICKER_SPEED_PRESETS.fast },
                ] as const
              ).map((preset) => {
                const isActive = ticker.speedSeconds === preset.value;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateTickerConfig({ speedSeconds: preset.value })}
                    className={`px-3 py-1 border text-xs transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#064E3B] text-white border-[#064E3B]'
                        : 'bg-white text-[#0B0B0B] border-[#E6E3DA] hover:border-[#064E3B]'
                    }`}
                  >
                    {preset.label} ({preset.value}s)
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#6B7280]">
              Lower values scroll faster; higher values scroll slower for easier reading.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="ticker-label-text"
              className="block text-xs font-semibold text-[#0B0B0B]"
            >
              Channel Label Text
            </label>
            <input
              id="ticker-label-text"
              type="text"
              maxLength={18}
              disabled={!ticker.showLabel}
              value={ticker.labelText}
              onChange={(e) =>
                updateTickerConfig({ labelText: e.target.value })
              }
              placeholder="UPDATES"
              className="w-full max-w-xs px-3.5 py-2 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B] disabled:bg-[#F8F7F2] disabled:text-[#777777]"
            />
            <p className="text-[11px] text-[#6B7280]">
              Short label shown at the left edge of the scrolling track (e.g. Updates, News, Velmora).
            </p>
          </div>
        </div>
      </div>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveHeadline}
          className="bg-white border border-[#064E3B]/40 p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E6E3DA]">
            <h3 className="font-serif text-xl text-[#0B0B0B]">
              {form.id ? 'Edit Headline' : 'Add New Headline'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close headline form"
              className="p-1.5 text-[#777777] hover:text-[#0B0B0B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <p
              role="alert"
              className="text-xs text-[#9B1C1C] bg-[#9B1C1C]/5 border border-[#9B1C1C]/25 px-3.5 py-2.5"
            >
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block md:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-[#0B0B0B]">
                  Headline Text (English) *
                </span>
                <span className="text-[11px] text-[#6B7280] tabular-nums">
                  {form.text.length}/180
                </span>
              </div>
              <input
                type="text"
                required
                maxLength={180}
                value={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.value })}
                placeholder="e.g. 🎉 NEW YEAR SALE – Enjoy up to 20% OFF!"
                className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
              />
            </label>

            <label className="block md:col-span-2">
              <span className="block text-xs font-medium text-[#0B0B0B] mb-1">
                Urdu Translation (Optional)
              </span>
              <input
                type="text"
                maxLength={180}
                dir="rtl"
                value={form.textUr}
                onChange={(e) => setForm({ ...form, textUr: e.target.value })}
                placeholder="اردو میں اعلان درج کریں (اختیاری)"
                className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#0B0B0B] mb-1">
                Priority
              </span>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({
                    ...form,
                    priority: e.target.value as TickerPriority,
                  })
                }
                className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm bg-white focus:outline-none focus:border-[#064E3B]"
              >
                <option value="high">High (scrolls first)</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#0B0B0B] mb-1">
                Optional Link URL
              </span>
              <input
                type="text"
                value={form.linkUrl}
                onChange={(e) => setForm({ ...form, linkUrl: e.target.value })}
                placeholder="/shop?filter=sale or https://..."
                className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm focus:outline-none focus:border-[#064E3B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#0B0B0B] mb-1">
                Start Date (Optional)
              </span>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-[#0B0B0B] mb-1">
                End Date (Optional)
              </span>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-[#E6E3DA] text-sm tabular-nums focus:outline-none focus:border-[#064E3B]"
              />
            </label>
          </div>

          <div className="pt-1">
            <ToggleSquashSwitch
              checked={form.enabled}
              onChange={(checked) => setForm({ ...form, enabled: checked })}
              label="Headline enabled"
              description="Uncheck to save as a draft without displaying in the ticker"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#E6E3DA]">
            <button
              type="button"
              onClick={closeForm}
              className="px-5 py-2 border border-[#E6E3DA] text-xs font-medium text-[#6B7280] hover:text-[#0B0B0B] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-[#064E3B] text-white text-xs font-medium hover:bg-[#022C22] transition-colors cursor-pointer"
            >
              {form.id ? 'Save Headline' : 'Add Headline'}
            </button>
          </div>
        </form>
      )}

      {/* Headlines List */}
      <div className="bg-white border border-[#E6E3DA]">
        <div className="px-6 py-4 border-b border-[#E6E3DA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl text-[#0B0B0B]">
              Scrolling Headlines
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              High priority items appear first in the ticker; items with the same priority scroll in this list order.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#064E3B] text-white text-xs font-medium hover:bg-[#022C22] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Headline
          </button>
        </div>

        {orderedItems.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-3">
            <p className="text-sm text-[#6B7280]">
              No headlines configured yet.
            </p>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[#064E3B] text-[#064E3B] text-xs font-medium hover:bg-[#064E3B] hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Load Sample Headlines
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E6E3DA]">
            {orderedItems.map((item, idx) => {
              const status = getTickerItemScheduleStatus(item);
              const meta = STATUS_META[status];
              return (
                <div
                  key={item.id}
                  className={`px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    status === 'disabled' || status === 'expired' ? 'bg-[#F8F7F2]/60' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <span className="text-xs font-semibold text-[#6B7280] tabular-nums pt-0.5 shrink-0 w-6">
                      #{idx + 1}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p
                        className={`text-sm break-words ${
                          status === 'disabled' || status === 'expired'
                            ? 'text-[#6B7280]'
                            : 'text-[#0B0B0B] font-medium'
                        }`}
                      >
                        {item.text}
                      </p>

                      {item.textUr && (
                        <p dir="rtl" className="text-xs text-[#6B7280] break-words">
                          {item.textUr}
                        </p>
                      )}

                      {/* Unboxed metadata separated by typographic dots */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
                        <span className={meta.className}>{meta.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{PRIORITY_LABELS[item.priority]}</span>
                        {(item.startDate || item.endDate) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {item.startDate || 'Now'} to {item.endDate || 'Ongoing'}
                            </span>
                          </>
                        )}
                        {item.linkUrl && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#064E3B] truncate max-w-[220px]">
                              {item.linkUrl.startsWith('http') ? (
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              ) : (
                                <Link2 className="w-3 h-3 shrink-0" />
                              )}
                              <span className="truncate">{item.linkUrl}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0 pl-10 lg:pl-0">
                    <ToggleSquashSwitch
                      checked={item.enabled}
                      onChange={(checked) => handleToggleItem(item.id, checked)}
                      label={item.enabled ? 'On' : 'Off'}
                    />

                    <div className="inline-flex items-center border border-[#E6E3DA]">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveItem(idx, -1)}
                        aria-label={`Move headline ${idx + 1} up`}
                        title="Move up"
                        className="p-2 text-[#0B0B0B] hover:bg-[#F8F7F2] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedItems.length - 1}
                        onClick={() => handleMoveItem(idx, 1)}
                        aria-label={`Move headline ${idx + 1} down`}
                        title="Move down"
                        className="p-2 text-[#0B0B0B] hover:bg-[#F8F7F2] border-l border-[#E6E3DA] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      aria-label={`Edit headline ${idx + 1}`}
                      title="Edit headline"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E6E3DA] text-xs font-medium text-[#0B0B0B] hover:border-[#064E3B] hover:text-[#064E3B] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      aria-label={`Delete headline ${idx + 1}`}
                      title="Delete headline"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E6E3DA] text-xs font-medium text-[#9B1C1C] hover:border-[#9B1C1C] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="px-6 py-4 bg-[#F8F7F2] border-t border-[#E6E3DA] flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-[#6B7280]">
            Need to start over? Restoring defaults replaces all custom headlines with the 5 {config.brandName} sample announcements.
          </p>
          <HoldToConfirm
            onConfirm={handleResetDefaults}
            label="Reset Default Headlines"
            holdingLabel="Keep holding to reset..."
            confirmedLabel="Defaults Restored"
            helperText="Press & hold to restore defaults"
            variant="subtle"
          />
        </div>
      </div>
    </div>
  );
};
