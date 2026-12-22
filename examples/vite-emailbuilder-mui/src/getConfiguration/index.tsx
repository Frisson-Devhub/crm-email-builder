import { TBranding, TStarter } from '../bridge/protocol';
import { TEditorBlock, TEditorConfiguration } from '../documents/editor/core';

const FALLBACK_BRAND_COLOR = '#8B7355';
const SIDE = 32;
const MUTED = '#5C5C5C';

/**
 * Hero photo shipped with this app (public/email-assets). Saved templates keep this absolute URL, so
 * the file must stay at this path on the editor's domain for sent emails to show it.
 */
const HERO_PATH = '/email-assets/default-hero.jpg';

/** Branding values go into markdown text blocks: escape markdown so names like "A*B Homes" stay literal. */
function md(value: string): string {
  return value.replace(/([\\`*_{}[\]()#+\-.!|>~<])/g, '\\$1');
}

/** The page every email starts from: grey backdrop, white canvas, dark text. */
function layout(childrenIds: string[]): TEditorBlock {
  return {
    type: 'EmailLayout',
    data: {
      backdropColor: '#F5F5F5',
      canvasColor: '#FFFFFF',
      textColor: '#262626',
      fontFamily: 'MODERN_SANS',
      childrenIds,
    },
  };
}

/** A blank canvas: only the "+" button. */
export function buildEmptyDocument(): TEditorConfiguration {
  return { root: layout([]) };
}

/**
 * PropCRM's ready-made email, laid out for phones as well as desktop (one column, no fixed heights):
 * logo or company name, hero photo, heading, greeting with {{first_name}}, message, a highlights card,
 * a contact button, the agent's signature and a footer. Everything stays editable.
 */
export function buildDefaultDocument(branding: TBranding): TEditorConfiguration {
  const color = branding.brandColor ?? FALLBACK_BRAND_COLOR;
  const company = branding.companyName;
  const blocks: Record<string, TEditorBlock> = {};
  const order: string[] = [];
  const add = (id: string, block: TEditorBlock, topLevel = true) => {
    blocks[id] = block;
    if (topLevel) {
      order.push(id);
    }
  };

  if (branding.logoUrl) {
    add('block-logo', {
      type: 'Image',
      data: {
        style: { padding: { top: 24, bottom: 20, left: SIDE, right: SIDE }, textAlign: 'center' },
        props: { url: branding.logoUrl, alt: company, height: 40, linkHref: null, contentAlignment: 'middle' },
      },
    });
  } else {
    add('block-logo', {
      type: 'Heading',
      data: {
        style: { color, textAlign: 'center', padding: { top: 24, bottom: 20, left: SIDE, right: SIDE } },
        props: { level: 'h3', text: company },
      },
    });
  }

  // Width only: a fixed height would squash the photo when phones shrink it to fit.
  add('block-hero', {
    type: 'Image',
    data: {
      style: { padding: { top: 0, bottom: 0, left: 0, right: 0 }, textAlign: 'center' },
      props: {
        url: new URL(HERO_PATH, window.location.origin).href,
        alt: 'A bright, modern living room',
        width: 600,
        linkHref: null,
        contentAlignment: 'middle',
      },
    },
  });

  add('block-eyebrow', {
    type: 'Text',
    data: {
      style: { color, fontSize: 12, fontWeight: 'bold', padding: { top: 32, bottom: 0, left: SIDE, right: SIDE } },
      props: { text: 'HOMES PICKED FOR YOU' },
    },
  });
  add('block-heading', {
    type: 'Heading',
    data: {
      style: { textAlign: 'left', padding: { top: 8, bottom: 16, left: SIDE, right: SIDE } },
      props: { level: 'h2', text: 'Find your next home with us' },
    },
  });
  add('block-greeting', {
    type: 'Text',
    data: {
      style: { fontSize: 16, fontWeight: 'normal', padding: { top: 0, bottom: 12, left: SIDE, right: SIDE } },
      props: { text: 'Hi {{first_name}},' },
    },
  });
  add('block-message', {
    type: 'Text',
    data: {
      style: {
        color: MUTED,
        fontSize: 16,
        fontWeight: 'normal',
        padding: { top: 0, bottom: 24, left: SIDE, right: SIDE },
      },
      props: {
        text:
          'Thank you for your interest in our projects. We’ve shortlisted homes that match what you’re looking ' +
          'for, and we’d love to show you around. Replace this with your news: a new launch, a price update or ' +
          'an open-house invitation.',
      },
    },
  });

  // A tinted card, inset from the edges: an outer container for the margin, an inner one for the card.
  add(
    'block-highlights-text',
    {
      type: 'Text',
      data: {
        style: { fontSize: 15, fontWeight: 'normal', padding: { top: 0, bottom: 0, left: 0, right: 0 } },
        props: {
          markdown: true,
          text: [
            '**Why buyers choose us**',
            '',
            '- **Prime locations** close to schools, offices and transport',
            '- **Clear paperwork** and trusted builders',
            '- **Site visits** at a time that suits you',
          ].join('\n'),
        },
      },
    },
    false
  );
  add(
    'block-highlights-card',
    {
      type: 'Container',
      data: {
        style: {
          backgroundColor: '#FAF7F2',
          borderColor: '#EFE6DA',
          borderRadius: 8,
          // The markdown paragraph and list bring their own vertical margins.
          padding: { top: 4, bottom: 4, left: 24, right: 24 },
        },
        props: { childrenIds: ['block-highlights-text'] },
      },
    },
    false
  );
  add('block-highlights', {
    type: 'Container',
    data: {
      style: { padding: { top: 0, bottom: 8, left: SIDE, right: SIDE } },
      props: { childrenIds: ['block-highlights-card'] },
    },
  });

  const buttonUrl = branding.agentEmail
    ? `mailto:${branding.agentEmail}?subject=${encodeURIComponent('Site visit')}`
    : branding.agentPhone
      ? `tel:${branding.agentPhone.replace(/[^\d+]/g, '')}`
      : null;
  if (buttonUrl) {
    add('block-button', {
      type: 'Button',
      data: {
        style: {
          fontSize: 16,
          fontWeight: 'bold',
          textAlign: 'left',
          padding: { top: 24, bottom: 32, left: SIDE, right: SIDE },
        },
        props: {
          buttonBackgroundColor: color,
          buttonTextColor: '#FFFFFF',
          buttonStyle: 'rounded',
          size: 'large',
          text: 'Book a site visit',
          url: buttonUrl,
        },
      },
    });
  }

  add('block-divider', {
    type: 'Divider',
    data: {
      style: { padding: { top: buttonUrl ? 0 : 24, bottom: 0, left: SIDE, right: SIDE } },
      props: { lineColor: '#EFE6DA', lineHeight: 1 },
    },
  });

  const contact = [branding.agentPhone, branding.agentEmail].filter(Boolean).map((v) => md(String(v)));
  const signature = [
    'Warm regards,',
    branding.agentName && `**${md(branding.agentName)}**`,
    md(company),
    contact.length > 0 && contact.join(' · '),
  ]
    .filter(Boolean)
    .join('\n');
  add('block-signature', {
    type: 'Text',
    data: {
      style: { fontSize: 15, fontWeight: 'normal', padding: { top: 24, bottom: 32, left: SIDE, right: SIDE } },
      props: { markdown: true, text: signature },
    },
  });

  const footerLine = [company, branding.address]
    .filter(Boolean)
    .map((v) => md(String(v)))
    .join(' · ');
  add('block-footer', {
    type: 'Text',
    data: {
      style: {
        fontSize: 12,
        color: '#8A8A8A',
        textAlign: 'center',
        padding: { top: 0, bottom: 28, left: SIDE, right: SIDE },
      },
      props: {
        markdown: true,
        text: `${footerLine}\nYou’re receiving this email because you enquired about a property with ${md(company)}.`,
      },
    },
  });

  const root = layout(order);
  if (root.type === 'EmailLayout') {
    root.data = {
      ...root.data,
      backdropColor: '#F4EFE8',
      borderColor: '#EFE6DA',
      borderRadius: 12,
      textColor: '#2E2E2E',
    };
  }
  return { root, ...blocks };
}

export function buildStarterDocument(starter: TStarter, branding: TBranding): TEditorConfiguration {
  return starter === 'default' ? buildDefaultDocument(branding) : buildEmptyDocument();
}
