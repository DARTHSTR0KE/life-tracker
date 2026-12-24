import { memo } from 'react';
import { useThemeStore } from '../theme/themeStore';
import type { ThemeId } from '../theme/vocabulary';
import { figure, type FigureOptions, type Who } from './figure';
import css from './person.module.css';

/** Ro's or Ar's face in a small circle. */
export const Face = memo(function Face({ who = 'ro', mood = 'open', size = 40, theme: of }: { who?: Who; mood?: FigureOptions['mood']; size?: number; theme?: ThemeId }) {
  const current = useThemeStore((s) => s.theme);
  const theme = of ?? current;
  return <svg className={css.face} width={size} height={size} viewBox="38 20 128 128" aria-hidden dangerouslySetInnerHTML={{ __html: figure(who, theme, { mood, shadow: false, legs: false }) }} />;
});

/** The whole figure, standing still. */
export const Person = memo(function Person({ who = 'ro', height = 160, flip, ...o }: { who?: Who; height?: number; flip?: boolean } & FigureOptions) {
  const theme = useThemeStore((s) => s.theme);
  return <svg className={css.person} style={flip ? { transform: 'scaleX(-1)' } : undefined} width={(height * 220) / 320} height={height} viewBox="-10 0 220 320" aria-hidden dangerouslySetInnerHTML={{ __html: figure(who, theme, o) }} />;
});
