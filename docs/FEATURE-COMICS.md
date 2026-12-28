# Round 3, part three: manga, manhwa and comics

> **Built (Dec 2026).** Where things are: `SPEC.md` (Shelf), `RULES.md`, `DATA-MODEL.md` (`series`, `series_logs`, `comic-search`). What differs from this page:
> - Under More there is one more row, "The newest one out", so that this number can be changed by itself. `series` has one more column for it, `source_out`.
> - A series without a fixed day whose newest chapter nobody knows says "Chapter 15 is next" and always has +1. It counts as nothing new.
> - MangaUpdates doesn't give the newest chapter in its search, so "chapter 214" appears in the list of hits a moment later. "Weekly" isn't said: it doesn't know it.
> - `COMIC_VINE_KEY` isn't set, so American comics are typed in for now.

He reads series that get a new chapter every week. A book is read one at a time, from its first to its last page; a series goes on, and he follows many. So they are on the Shelf, but in a table and a card of their own. Pages: `design/round-3/pages/14-comics.webp`. `design/round-3/comics-look.patch` is a trial of the look with made-up comics (on top of `full-screen.patch`): take the layout from it, not the data.

The app only keeps track. It never shows, loads or links to chapters by itself.

## 18. What he sees
- **Shelf:** a card "New chapters" between "On the go" and "Up next". Only with at least one series; without one, Shelf stays as it is. First those with something new (newest first), then the others by their next day. Three rows, then "All 7". On the laptop four cards: `398fr 378fr 192fr 304fr`.
- **A row:** cover, name, one line and **+1** when there is something to read. The lines: "Chapter 214 is out", "Chapters 87 to 89 are out", more than nine waiting: "Chapter 87 is next", nothing new: "Up to date. Next on Wednesday" or "Up to date". Comics say "Issue". Never a count of what he is behind, never red.
- **One of them** (`/shelf/comic/:id`): the cover, what is next, "I’ve read up to" with less and more (or typed), and one big button "Read 214". It marks that chapter as read, with Undo. "Open where I read it" is there only when he has set a link of his own. Under More: the day new ones come on, "Tell me when one is out" (off), "Where I read it" (a web address he pastes; only `https`), the kind, "Put it aside", "It has ended, I’m through", "Take it off the shelf".
- **Adding:** the same line as for books and games. Hits say "Manhwa, chapter 214" or "Manga, ended, 48 chapters". Typed by hand there is a third choice, "Manga or comic", then which: Manga, Manhwa, Manhua, Comic. Then "Where are you in it?" (empty means from the start) and the day.
- **Everything on the shelf:** a filter "Comics", with Following, Put aside, Finished. Search and Ctrl K find them too.
- **Find me one for tonight:** a series with something new takes part, as short and easy. "One chapter, about five minutes." With 30 minutes it comes before a book he hasn't begun.
- **A free half hour** (the note and the card) may offer one chapter when no task fits.

## 19. Rules (also into RULES.md, with tests)
- A chapter counts as **5 pages** for the reading habit, an issue of a comic as **10**. So two chapters do the reading of a day. The limit for extra pages holds as it is.
- Only +1 and "Read 214" count, for today or, with "for yesterday", for yesterday. Setting the number (less, more, typed, at adding) only says where he is: no pages, no points.
- Undo takes back exactly what it gave.
- Finished: 10 points and XP for each chapter read here, at least 50, at most 500, once. It isn't a book: it doesn't count for the year goal, First chapter, Bookworm or the average pages of a book. Year and week show "31 chapters" on a line of their own, and leave their pages out of the pages of books.
- As many series at once as he likes. Put aside: no new chapters are looked up, no notes.
- Half chapters exist (12.5): numbers with one decimal place. +1 goes to the next whole one.
- `picture` is `read`.

## 20. Data
- A new table `series`: `title`, `author`, `kind` ('manga' | 'manhwa' | 'manhua' | 'comic'), `source`, `source_id`, `cover_url`, `chapter numeric(7,1)`, `chapters_out numeric(7,1)`, `out_day date`, `weekday smallint` (null: no fixed day), `ended bool`, `status` ('following' | 'aside' | 'finished'), `link`, `tell bool`, `checked_at`, `finished_at`. And `series_logs`: `series_id`, `day`, `chapters`, `pages`.
- A table of its own, so an older app on another device doesn't take a series for a book.
- Everywhere a table has to be: Dexie, `sync/tables.ts`, row policies, realtime, `lt_refuse_old`, backup and restore, the demo, `supabase/tests`. New migration, only additions.
- **Start fresh:** `series_logs` goes. A series that stays **keeps its chapter**, because he would never find his place again. It goes only when he also clears the shelf. In `fresh.ts` and in the function on the server, with a test. Test it on the throwaway Postgres only, never on his account.

## 21. Where the names and numbers come from
A new Edge Function `comic-search` (signed in, like `igdb-search`; the app never asks these sites itself):
- **Manga, manhwa, manhua: MangaUpdates** (`api.mangaupdates.com`). No key for searching. Its rules: a `User-Agent` that names the app and a contact (the address of the repository, not his e-mail), at most two searches a second, honour `Retry-After`, keep answers, a link to MangaUpdates where its data is shown. Put that link small on the page of the series, under More. **Check the fields for type, newest chapter, cover and "ended" in its current documentation first**; they could not be read while this was written.
- If it doesn't answer: AniList (`graphql.anilist.co`, no key, free when no money is earned). It is only for name, cover and country. It is not reliable for the newest chapter of a running series.
- **American and other comics: Comic Vine**, only when the secret `COMIC_VINE_KEY` is there (free, not for earning money, 200 requests an hour, a link back). Without it this part is simply not there: no error, and he types the comic in. He may add the key later in Supabase.
- Leave out what the source marks as adult.
- **New chapters:** ask for the series he follows when the app opens or comes to the front, each at most every 6 hours, one request for all of them (at most 20). Offline or no answer: what was known stays, nothing is said.
- Typed in by hand, or the source doesn't know the number: on his weekday `chapters_out` goes up by one, and the line says "Chapter 15 should be out". Only while he is up to date, so that it never runs away. He can set it himself.
- The newest number can be of a chapter that isn't out in his language yet. So every number can be changed, and what he sets himself holds until the source has a higher one.
- The lookup's weekday is only a suggestion, from the last releases if the source has them. Otherwise he picks it.

## 22. Telling him
Off at first, for each series on its own. On: one note a day for all of them together, in the evening, never while he works or sleeps, within the limit for notes. "Chapter 214 is out" / "The Last Ferryman. About five minutes." Two or more: "Two new chapters" / "The Last Ferryman and Kite School." Buttons: Read it (opens the page), Later. Picture `read`.

## Done when
- He can add a manga, a manhwa and a comic, by looking up and by hand, and follow ten at once while a book is on the go.
- +1 moves the chapter, fills the reading habit by 5 (or 10) pages, and Undo takes both back. Typing a number gives nothing.
- With `comic-search` switched off, everything but the looking up works.
- The Shelf looks like the page in three worlds, by day and by night, on the phone, at 1440 × 900 and at 1920 × 1048, and without any series as it was before.
- The books, the year goal and the yearly wrap have the same numbers as before for someone who only reads comics.
- An older app syncs next to it without errors. `supabase/tests/run.sh` passes, with the new tables.
