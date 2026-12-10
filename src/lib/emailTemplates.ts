import type { Company, EmailTemplateEventType } from '../types.ts';

export const EMAIL_TEMPLATE_VARIABLES = [
  { key: '{{clientName}}', label: 'Nom du client' },
  { key: '{{companyName}}', label: 'Nom de l’établissement' },
  { key: '{{serviceName}}', label: 'Prestation' },
  { key: '{{date}}', label: 'Date du RDV' },
  { key: '{{time}}', label: 'Heure du RDV' },
  { key: '{{staffName}}', label: 'Intervenant' },
  { key: '{{address}}', label: 'Adresse' },
  { key: '{{phone}}', label: 'Téléphone' },
  { key: '{{reason}}', label: 'Motif' },
] as const;

export const EMAIL_TEMPLATE_EVENT_LABELS: Record<EmailTemplateEventType, string> = {
  confirmation: 'Confirmation',
  reminder: 'Rappel',
  cancellation: 'Annulation',
};

export interface EmailTemplateDraft {
  name: string;
  eventType: EmailTemplateEventType;
  subject: string;
  body: string;
  active: boolean;
  isDefault: boolean;
}

export const DEFAULT_EMAIL_TEMPLATES: EmailTemplateDraft[] = [
  {
    name: 'Confirmation standard',
    eventType: 'confirmation',
    subject: 'Confirmation de votre rendez-vous chez {{companyName}}',
    body: [
      'Bonjour {{clientName}},',
      '',
      'Votre rendez-vous pour « {{serviceName}} » est confirmé le {{date}} à {{time}} avec {{staffName}}.',
      'Lieu : {{address}}.',
      '',
      'En cas d’empêchement, merci de nous prévenir au {{phone}}.',
      '',
      'À bientôt,',
      '{{companyName}}',
    ].join('\n'),
    active: true,
    isDefault: true,
  },
  {
    name: 'Rappel 24h / 2h avant RDV',
    eventType: 'reminder',
    subject: 'Rappel : votre rendez-vous du {{date}} à {{time}} — {{companyName}}',
    body: [
      'Bonjour {{clientName}},',
      '',
      'Nous vous rappelons votre rendez-vous prévu le {{date}} à {{time}} chez {{companyName}} ({{serviceName}}).',
      'Adresse : {{address}}.',
      '',
      'Pour toute modification, contactez-nous au {{phone}}.',
      '',
      'Bien cordialement,',
      'L’équipe {{companyName}}',
    ].join('\n'),
    active: true,
    isDefault: true,
  },
  {
    name: 'Notification d’annulation',
    eventType: 'cancellation',
    subject: 'Annulation de votre rendez-vous du {{date}} — {{companyName}}',
    body: [
      'Bonjour {{clientName}},',
      '',
      'Votre rendez-vous initialement prévu le {{date}} à {{time}} pour « {{serviceName}} » a bien été annulé.',
      'Motif enregistré : {{reason}}.',
      '',
      'Vous pouvez reprendre rendez-vous à tout moment depuis RDV Pro ou nous joindre au {{phone}}.',
      '',
      'Cordialement,',
      '{{companyName}}',
    ].join('\n'),
    active: true,
    isDefault: true,
  },
];

export interface EmailTemplateContext {
  clientName: string;
  companyName: string;
  serviceName: string;
  date: string;
  time: string;
  staffName: string;
  address: string;
  phone: string;
  reason: string;
}

export function buildSampleTemplateContext(
  company?: Pick<Company, 'name' | 'address' | 'city' | 'publicPhone'> | null,
): EmailTemplateContext {
  const fullAddress = company
    ? [company.address, company.city].filter(Boolean).join(', ')
    : 'Boulevard du Bord de Mer, Libreville';
  return {
    clientName: 'Marie Martin',
    companyName: company?.name || 'Votre Établissement',
    serviceName: 'Consultation diagnostique',
    date: '20 novembre 2026',
    time: '10:30',
    staffName: 'Dr. Claire Dubois',
    address: fullAddress,
    phone: company?.publicPhone || '+241 01 23 45 67',
    reason: 'Suivi annuel et bilan complet',
  };
}

export function renderEmailTemplate(
  template: { subject: string; body: string },
  context: EmailTemplateContext,
): { subject: string; body: string } {
  const replacements: Record<string, string> = {
    '{{clientName}}': context.clientName,
    '{{companyName}}': context.companyName,
    '{{serviceName}}': context.serviceName,
    '{{date}}': context.date,
    '{{time}}': context.time,
    '{{staffName}}': context.staffName,
    '{{address}}': context.address,
    '{{phone}}': context.phone,
    '{{reason}}': context.reason,
  };

  const replaceAllTokens = (raw: string): string => {
    let output = String(raw ?? '');
    for (const [token, val] of Object.entries(replacements)) {
      output = output.split(token).join(val);
    }
    return output;
  };

  return {
    subject: replaceAllTokens(template.subject),
    body: replaceAllTokens(template.body),
  };
}

export function validateEmailTemplateInput(draft: Partial<EmailTemplateDraft>): string[] {
  const errors: string[] = [];
  const name = String(draft.name ?? '').trim();
  const subject = String(draft.subject ?? '').trim();
  const body = String(draft.body ?? '').trim();
  const eventType = draft.eventType;

  if (name.length < 2 || name.length > 80) {
    errors.push('Le nom du modèle doit contenir entre 2 et 80 caractères.');
  }
  if (!eventType || !['confirmation', 'reminder', 'cancellation'].includes(eventType)) {
    errors.push('Le type d’événement doit être Confirmation, Rappel ou Annulation.');
  }
  if (subject.length < 3 || subject.length > 160) {
    errors.push('L’objet de l’e-mail doit contenir entre 3 et 160 caractères.');
  }
  if (body.length < 10 || body.length > 2000) {
    errors.push('Le contenu du message doit contenir entre 10 et 2000 caractères.');
  }
  return errors;
}
