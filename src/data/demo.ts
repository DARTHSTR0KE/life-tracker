import { addBook, readPages } from './booksRepo';
import { db } from './db';
import { addGame, finishGame } from './gamesRepo';
import { addSampleHistory, updateToday } from './habitsRepo';
import { addTask } from './tasksRepo';

/**
 * Dev-only demo data for screenshot checks and trying the look in a browser.
 * Goes through the normal repositories (and so the rules), never writes balances directly.
 */
export async function seedDemo(): Promise<void> {
  await addSampleHistory();
  await updateToday({ pushups_done: true, steps: 4200 });
  await addTask({ title: 'Send the invoice to Meera', list: 'work', quadrant: 1, estimate_min: 15, due_date: null, steps: [{ title: 'Open last month’s invoice', est_min: 2 }, 'Change the dates', 'Email it'] });
  await addTask({ title: 'Renew car insurance', list: 'personal', quadrant: 1, estimate_min: 30, due_date: null, steps: [] });
  await addTask({ title: 'Plan the Goa trip', list: 'personal', quadrant: 2, estimate_min: 60, due_date: null, steps: ['List three hotels', 'Check train times'] });
  await addTask({ title: 'Reply to the society WhatsApp', list: 'personal', quadrant: 4, estimate_min: 5, due_date: null, steps: [] });
  await addTask({ title: 'Clear old downloads', list: 'work', quadrant: 3, estimate_min: null, due_date: null, steps: [] });
  const book = await addBook({ title: 'The Midnight Library', author: 'Matt Haig', pages_total: 320 });
  await addBook({ title: 'Project Hail Mary', author: 'Andy Weir', pages_total: 496 });
  await addBook({ title: 'Atomic Habits', author: 'James Clear', pages_total: 320 });
  await db.books.update(book.id, { current_page: 136 }); // pages read on earlier days
  await readPages(book.id, 6); // today
  // Made-up game titles (covers come from IGDB on a real device).
  const done = await addGame({ title: 'Paper Comets', est_hours: 30 });
  await finishGame(done.id);
  const game = await addGame({ title: 'Harbour Lights', hltb_main_hours: 25 });
  await addGame({ title: 'Lantern Road', est_hours: 12 });
  await db.games.update(game.id, { hours_logged: 9 });
}
