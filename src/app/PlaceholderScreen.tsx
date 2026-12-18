import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { Card } from '../components/Card';
import { ScreenHeader } from '../components/ScreenHeader';
import { useVocab } from '../theme/themeStore';
import type { Vocabulary } from '../theme/vocabulary';
import s from './screens.module.css';

interface Props {
  titleKey: keyof Vocabulary['titles'];
  message?: string;
  eyebrow?: string;
  backTo?: string;
  children?: ReactNode;
}

export function PlaceholderScreen({ titleKey, message, eyebrow, backTo, children }: Props) {
  const v = useVocab();
  return (
    <>
      <ScreenHeader
        eyebrow={eyebrow}
        title={v.titles[titleKey]}
        aside={
          backTo && (
            <Link to={backTo} className={s.back} aria-label="Back">
              <ChevronLeft size={24} strokeWidth={1.6} aria-hidden />
            </Link>
          )
        }
      />
      {message && (
        <Card>
          <p className={s.muted}>{message}</p>
        </Card>
      )}
      {children}
    </>
  );
}
