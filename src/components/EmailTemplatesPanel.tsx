import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Eye,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { AppEnvelopeIcon } from './AppIcons.tsx';
import type { Company, EmailTemplate, EmailTemplateEventType } from '../types.ts';
import {
  buildSampleTemplateContext,
  DEFAULT_EMAIL_TEMPLATES,
  EMAIL_TEMPLATE_VARIABLES,
  renderEmailTemplate,
  validateEmailTemplateInput,
  type EmailTemplateDraft,
} from '../lib/emailTemplates.ts';
import {
  createEmailTemplate,
  removeEmailTemplate,
  seedDefaultEmailTemplates,
  updateEmailTemplate,
} from '../lib/firestoreStore.ts';
import { useAppPreferences } from '../context/AppPreferencesContext.tsx';
import {
  translateEmailTemplateEvent,
  translateEmailTemplateVar,
} from '../lib/i18n.ts';

const EVENT_BADGE_STYLES: Record<EmailTemplateEventType, string> = {
  confirmation: 'bg-[#edf9df] text-[#2f6f1d] border-[#cbe8a6]',
  reminder: 'bg-teal-50 text-teal-900 border-teal-200',
  cancellation: 'bg-rose-50 text-rose-800 border-rose-200',
};

export function EmailTemplatesPanel({
  company,
  ownerUid,
  templates,
  loading,
  error,
}: {
  company: Company;
  ownerUid: string;
  templates: EmailTemplate[];
  loading: boolean;
  error: string | null;
}) {
  const { language, t } = useAppPreferences();
  const [filterEvent, setFilterEvent] = useState<'all' | EmailTemplateEventType>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [activeField, setActiveField] = useState<'subject' | 'body'>('body');

  const [draft, setDraft] = useState<EmailTemplateDraft>({
    name: '',
    eventType: 'confirmation',
    subject: '',
    body: '',
    active: true,
    isDefault: false,
  });

  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const sampleContext = useMemo(() => buildSampleTemplateContext(company), [company]);

  const filteredTemplates = useMemo(() => {
    if (filterEvent === 'all') return templates;
    return templates.filter((t) => t.eventType === filterEvent);
  }, [templates, filterEvent]);

  const livePreview = useMemo(
    () => renderEmailTemplate({ subject: draft.subject, body: draft.body }, sampleContext),
    [draft.subject, draft.body, sampleContext],
  );

  const startCreate = (eventType: EmailTemplateEventType = 'confirmation') => {
    const starter =
      DEFAULT_EMAIL_TEMPLATES.find((t) => t.eventType === eventType) ?? DEFAULT_EMAIL_TEMPLATES[0];
    setEditingId('new');
    setFormError(null);
    setStatusMessage(null);
    setDraft({
      name: '',
      eventType,
      subject: starter.subject,
      body: starter.body,
      active: true,
      isDefault: !templates.some((t) => t.eventType === eventType && t.isDefault),
    });
  };

  const startEdit = (tpl: EmailTemplate) => {
    setEditingId(tpl.id);
    setFormError(null);
    setStatusMessage(null);
    setDraft({
      name: tpl.name,
      eventType: tpl.eventType,
      subject: tpl.subject,
      body: tpl.body,
      active: tpl.active,
      isDefault: tpl.isDefault,
    });
  };

  const insertToken = (token: string) => {
    setDraft((prev) => ({
      ...prev,
      [activeField]: prev[activeField] ? `${prev[activeField]} ${token}` : token,
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const issues = validateEmailTemplateInput(draft);
    if (issues.length > 0) {
      setFormError(issues[0]);
      return;
    }

    setSaving(true);
    setFormError(null);
    setStatusMessage(null);
    try {
      if (editingId === 'new') {
        await createEmailTemplate(company.id, ownerUid, draft, templates);
        setStatusMessage(t('emailTpl.savedSuccess'));
      } else if (editingId) {
        await updateEmailTemplate(company.id, editingId, draft, templates);
        setStatusMessage(t('emailTpl.savedSuccess'));
      }
      setEditingId(null);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('emailTpl.saveErr'),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    setFormError(null);
    setStatusMessage(null);
    try {
      await seedDefaultEmailTemplates(company.id, ownerUid);
      setStatusMessage(t('emailTpl.resetSuccess'));
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('emailTpl.resetErr'),
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleToggleActive = async (tpl: EmailTemplate) => {
    setBusyId(tpl.id);
    setFormError(null);
    try {
      await updateEmailTemplate(
        company.id,
        tpl.id,
        {
          name: tpl.name,
          eventType: tpl.eventType,
          subject: tpl.subject,
          body: tpl.body,
          active: !tpl.active,
          isDefault: tpl.isDefault,
        },
        templates,
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('emailTpl.saveErr'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSetDefault = async (tpl: EmailTemplate) => {
    setBusyId(tpl.id);
    setFormError(null);
    try {
      await updateEmailTemplate(
        company.id,
        tpl.id,
        {
          name: tpl.name,
          eventType: tpl.eventType,
          subject: tpl.subject,
          body: tpl.body,
          active: true,
          isDefault: true,
        },
        templates,
      );
      setStatusMessage(
        `${tpl.name} · ${t('emailTpl.defaultTag')} (${translateEmailTemplateEvent(tpl.eventType, language)})`,
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('emailTpl.saveErr'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (tpl: EmailTemplate) => {
    setBusyId(tpl.id);
    setFormError(null);
    setStatusMessage(null);
    try {
      await removeEmailTemplate(company.id, tpl.id);
      if (editingId === tpl.id) setEditingId(null);
      if (previewId === tpl.id) setPreviewId(null);
      setStatusMessage(t('emailTpl.deletedSuccess'));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('emailTpl.deleteErr'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="border-t border-border p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: `${t('dashboard.filterAll')} (${templates.length})` },
              {
                id: 'confirmation',
                label: `${translateEmailTemplateEvent('confirmation', language)} (${templates.filter((item) => item.eventType === 'confirmation').length})`,
              },
              {
                id: 'reminder',
                label: `${translateEmailTemplateEvent('reminder', language)} (${templates.filter((item) => item.eventType === 'reminder').length})`,
              },
              {
                id: 'cancellation',
                label: `${translateEmailTemplateEvent('cancellation', language)} (${templates.filter((item) => item.eventType === 'cancellation').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterEvent(tab.id)}
              data-testid={`filter-email-templates-${tab.id}`}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                filterEvent === tab.id
                  ? 'bg-[#1c1f1d] text-white'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => startCreate(filterEvent === 'all' ? 'confirmation' : filterEvent)}
          data-testid="button-new-email-template"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#a3eb58] px-3.5 py-1.5 text-xs font-bold text-[#181b18] hover:bg-[#93df46]"
        >
          <Plus size={14} />
          <span>{t('emailTpl.addTemplate')}</span>
        </button>
      </div>

      {(error || formError) && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-destructive">
          {formError ?? error}
        </p>
      )}

      {statusMessage && (
        <p className="rounded-lg border border-[#cbe8a6] bg-[#edf9df] px-3 py-2 text-xs font-semibold text-[#2f6f1d]">
          {statusMessage}
        </p>
      )}

      {editingId && (
        <form
          onSubmit={handleSave}
          data-testid="form-email-template"
          className="rounded-xl border border-[#cbe8a6] bg-background p-4 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h3 className="display text-sm font-bold text-[#181b18]">
              {editingId === 'new' ? t('emailTpl.newTitle') : t('emailTpl.editTitle')}
            </h3>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              aria-label={t('emailTpl.cancelEdit')}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            >
              <X size={15} />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-foreground">
              {t('emailTpl.nameLabel')}
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder={t('emailTpl.namePh')}
                data-testid="input-template-name"
                className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-[#2f6f1d]"
              />
            </label>

            <label className="block text-xs font-semibold text-foreground">
              {t('emailTpl.eventLabel')}
              <select
                value={draft.eventType}
                onChange={(e) =>
                  setDraft({ ...draft, eventType: e.target.value as EmailTemplateEventType })
                }
                data-testid="select-template-event"
                className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-[#2f6f1d]"
              >
                <option value="confirmation">{translateEmailTemplateEvent('confirmation', language)}</option>
                <option value="reminder">{translateEmailTemplateEvent('reminder', language)}</option>
                <option value="cancellation">{translateEmailTemplateEvent('cancellation', language)}</option>
              </select>
            </label>
          </div>

          <label className="block text-xs font-semibold text-foreground">
            {t('emailTpl.subjectLabel')}
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={draft.subject}
              onFocus={() => setActiveField('subject')}
              onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
              placeholder={t('emailTpl.subjectPh')}
              data-testid="input-template-subject"
              className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-[#2f6f1d]"
            />
          </label>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                {t('emailTpl.insertVar')}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {activeField === 'subject' ? t('emailTpl.subjectLabel') : t('emailTpl.bodyLabel')}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {EMAIL_TEMPLATE_VARIABLES.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  onClick={() => insertToken(v.key)}
                  title={translateEmailTemplateVar(v.key, language)}
                  className="rounded-md border border-border bg-card px-2 py-1 font-mono text-[11px] font-semibold text-[#181b18] hover:border-[#2f6f1d] hover:bg-[#edf9df]"
                >
                  {v.key}
                </button>
              ))}
            </div>
          </div>

          <label className="block text-xs font-semibold text-foreground">
            {t('emailTpl.bodyLabel')} ({draft.body.length}/2000)
            <textarea
              required
              minLength={10}
              maxLength={2000}
              value={draft.body}
              onFocus={() => setActiveField('body')}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              placeholder={t('emailTpl.bodyPh')}
              data-testid="textarea-template-body"
              className="mt-1 min-h-32 w-full resize-y rounded-lg border border-border bg-card p-3 text-sm leading-relaxed outline-none focus:border-[#2f6f1d]"
            />
          </label>

          <div className="flex flex-wrap gap-4 text-xs font-medium text-foreground">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                className="size-4 accent-[#2f6f1d]"
              />
              <span>{t('catalog.active')}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isDefault}
                onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })}
                data-testid="checkbox-template-default"
                className="size-4 accent-[#2f6f1d]"
              />
              <span>{t('emailTpl.defaultTag')}</span>
            </label>
          </div>

          {/* Live Preview */}
          <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-xs">
            <p className="inline-flex items-center gap-1.5 font-bold text-[#181b18]">
              <Eye size={13} />
              <span>{t('emailTpl.livePreview')}</span>
            </p>
            <p className="mt-2 font-semibold text-foreground">
              {t('emailTpl.previewSubject')} {livePreview.subject || t('emailTpl.emptySub')}
            </p>
            <pre className="mt-1.5 whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted-foreground">
              {livePreview.body || t('emailTpl.previewBody')}
            </pre>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="rounded-full border border-border px-3.5 py-2 text-xs font-bold text-foreground hover:bg-muted"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="button-save-email-template"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1c1f1d] px-4 py-2 text-xs font-bold text-white hover:bg-[#2c312e] disabled:opacity-55"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              <span>{saving ? t('emailTpl.saving') : t('emailTpl.saveTemplate')}</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
          <Loader2 size={14} className="animate-spin" />
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-background/70 p-4 text-center space-y-2.5">
          <AppEnvelopeIcon size={20} className="mx-auto text-[#181b18]" />
          <p className="text-xs font-semibold text-foreground">
            {t('emailTpl.noneFound')}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {t('emailTpl.subtitle')}
          </p>
          {templates.length === 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleSeedDefaults()}
                disabled={seeding}
                data-testid="button-seed-email-templates"
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-bold text-[#181b18] hover:bg-muted disabled:opacity-55"
              >
                {seeding ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Sparkles size={13} className="text-[#2f6f1d]" />
                )}
                <span>{t('emailTpl.resetDefault')}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredTemplates.map((tpl) => {
            const isPreviewOpen = previewId === tpl.id;
            const rendered = isPreviewOpen ? renderEmailTemplate(tpl, sampleContext) : null;
            const isBusy = busyId === tpl.id;
            return (
              <div
                key={tpl.id}
                data-testid={`email-template-card-${tpl.id}`}
                className="rounded-xl border border-border bg-background p-3.5 transition-colors"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${EVENT_BADGE_STYLES[tpl.eventType]}`}
                      >
                        {translateEmailTemplateEvent(tpl.eventType, language)}
                      </span>
                      <span className="text-sm font-bold text-foreground">{tpl.name}</span>
                      {tpl.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#edf9df] px-2 py-0.5 text-[10px] font-bold text-[#2f6f1d]">
                          <Star size={10} className="fill-current" />
                          {t('emailTpl.defaultTag')}
                        </span>
                      )}
                      {!tpl.active && (
                        <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          {t('catalog.inactive')}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {t('emailTpl.previewSubject')} <span className="font-medium text-foreground">{tpl.subject}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewId(isPreviewOpen ? null : tpl.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-muted"
                    >
                      <Eye size={12} />
                      <span>{isPreviewOpen ? t('header.close') : t('emailTpl.livePreview')}</span>
                    </button>
                    {!tpl.isDefault && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSetDefault(tpl)}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-[#181b18] hover:bg-muted disabled:opacity-50"
                      >
                        {t('emailTpl.defaultTag')}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleActive(tpl)}
                      className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-bold text-foreground hover:bg-muted disabled:opacity-50"
                    >
                      {tpl.active ? t('settings.disable') : t('settings.enable')}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(tpl)}
                      aria-label={`${t('emailTpl.editBtn')} ${tpl.name}`}
                      className="rounded-lg border border-border bg-card p-1.5 text-foreground hover:bg-muted"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDelete(tpl)}
                      aria-label={`${t('emailTpl.deleteBtn')} ${tpl.name}`}
                      className="rounded-lg border border-red-200 bg-red-50/70 p-1.5 text-destructive hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {isPreviewOpen && rendered && (
                  <div className="mt-3 rounded-lg border border-border bg-card p-3 text-xs">
                    <p className="font-semibold text-foreground">{t('emailTpl.previewSubject')} {rendered.subject}</p>
                    <pre className="mt-1.5 whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted-foreground">
                      {rendered.body}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
