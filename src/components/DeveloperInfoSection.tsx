import React, { useState } from 'react';

const TIKTOK_LINKS = {
  gooming_12: 'https://vm.tiktok.com/ZS9amkJQ8pCHv-tdVD4/',
  tryys23: 'https://vm.tiktok.com/ZS9amhc7got1S-8BGvC/',
};

const GMAIL_ADDRESS = 'want48251@gmail.com';

const TikTokLogoIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
  </svg>
);

export const DeveloperInfoSection: React.FC = () => {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(GMAIL_ADDRESS);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = GMAIL_ADDRESS;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const mailtoHref = `mailto:${GMAIL_ADDRESS}?subject=${encodeURIComponent(
    'Saran & Masukan - Ujian Kita ExamBrowser'
  )}`;

  return (
    <section className="dev-info-editorial" aria-label="Informasi Pengembang">
      <div className="dev-info-row">
        <span className="dev-info-label">Nama Pembuat:</span>
        <span className="dev-info-value">RWNT.DEV</span>
      </div>

      <div className="dev-info-block">
        <div className="dev-info-label">Sosial Media:</div>
        <div className="dev-social-list">
          <a
            href={TIKTOK_LINKS.gooming_12}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok gooming_12"
            className="editorial-action-link inline-flex items-center gap-2"
          >
            <TikTokLogoIcon className="w-4 h-4 shrink-0" />
            <span>gooming_12</span>
          </a>
          <a
            href={TIKTOK_LINKS.tryys23}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="TikTok tryys23"
            className="editorial-action-link inline-flex items-center gap-2"
          >
            <TikTokLogoIcon className="w-4 h-4 shrink-0" />
            <span>tryys23</span>
          </a>
        </div>
      </div>

      <div className="dev-info-block">
        <a
          href={mailtoHref}
          className="editorial-action-link inline-flex items-center gap-2 text-sm hover:opacity-80 self-start"
          aria-label="Kirim email ke RWNT.DEV"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="2" y="4" width="20" height="16" rx="2.5" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
          <span className="dev-info-value break-all">{GMAIL_ADDRESS}</span>
        </a>
        <p className="dev-quote-note">
          &ldquo;Punya saran?. Yuk kirim ke gmail kita, kita bales satu satu kok :&gt;&rdquo;
        </p>
        <div className="editorial-inline-actions">
          <a href={mailtoHref} className="editorial-action-link">
            Kirim via Gmail
          </a>
          <span className="editorial-dot-sep" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="editorial-action-link"
          >
            {copied ? 'Email Disalin' : 'Salin Email'}
          </button>
        </div>
      </div>
    </section>
  );
};
