import { languages, useLanguage } from '../content/language';

export function LanguageToggle() {
  const { language, setLanguage, copy } = useLanguage();

  return (
    <div className="language-toggle" role="group" aria-label={copy.language.label} data-language-toggle>
      {languages.map((option) => {
        const active = option === language;
        const label = option === 'vi' ? copy.language.useVietnamese : copy.language.useEnglish;
        return (
          <button
            key={option}
            type="button"
            aria-label={label}
            aria-pressed={active}
            onClick={() => setLanguage(option)}
          >
            <span lang={option}>{option.toUpperCase()}</span>
          </button>
        );
      })}
    </div>
  );
}
