import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const getTheme = (): Theme => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

const subscribe = (onChange: () => void) => {
    document.addEventListener('themechange', onChange);
    return () => document.removeEventListener('themechange', onChange);
};

/** Theme đang bật. Việc đổi và ghi nhớ theme do public/theme.js làm. */
export function useTheme(): Theme {
    return useSyncExternalStore(subscribe, getTheme);
}
