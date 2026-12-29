export function SproutSplashGlyph() {
  return (
    <svg width="34" height="34" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <path d="M14 23V12" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 12C14 8 17.2 5 21.5 5C21.5 9 18.4 12 14 12Z" fill="#34D399" />
      <path d="M14 15C14 11.5 11 9 7 9C7 12.6 10 15 14 15Z" fill="#FFF6D6" />
      <path
        d="M4 19.5C6.5 18 9 21 11.5 19.5M16.5 19.5C19 18 21.5 21 24 19.5"
        stroke="#F5D076"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SproutTopGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 20V11" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 11C12 7.5 14.8 5 18.5 5C18.5 8.5 15.8 11 12 11Z" fill="#34D399" />
      <path d="M12 13.5C12 10.5 9.4 8.2 6 8.2C6 11.4 8.5 13.5 12 13.5Z" fill="#FFF6D6" />
    </svg>
  );
}
