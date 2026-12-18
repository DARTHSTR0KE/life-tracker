import { PlaceholderScreen } from './PlaceholderScreen';

export function BooksScreen() {
  return <PlaceholderScreen titleKey="books" message="Your current book, today's pages and reading list arrive here soon. Log today's pages on the Today screen for now." />;
}

export function GamesScreen() {
  return <PlaceholderScreen titleKey="games" message="What you're playing now and your backlog arrive here soon." />;
}
