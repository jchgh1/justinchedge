# Updating Justin's website from your phone

The site is built with Jekyll. A commit to the production branch on GitHub starts a Cloudflare Pages deployment.

## Quick guide

| To change | Edit this file |
| --- | --- |
| Add or revise an essay | `_posts/YYYY-MM-DD-your-title.md` |
| Change the homepage bio | `_data/site.yml` |
| Log an arrival or update the current country | `_data/travel.yml` |
| Update monthly and long reads | `_data/bookclub.yml` |
| Add a quote | `_data/quotes.yml` |
| Link an article you recommend | `_data/articles.yml` |
| Add a book, change its read date, or recommend it | `_data/books.yml` |

You usually only need these files. Leave the HTML, CSS, JavaScript, and `_config.yml` alone unless you want to change how the site works or looks.

## Homepage shortcut

Triple-click **Justin Hedge** in the top-left corner of the homepage to open `/secret/`. Edit `secret.html` to change the greeting. Anyone with the link can view the page.

## Quotes

Add favorite quotes to `_data/quotes.yml`. Each quote needs `text` and `author` fields. The Quotes page groups them by author. An author with multiple quotes can be expanded. Add an optional `book` field to show the source below the author.

```yaml
- text: >-
    A quote you want to remember.
  author: Author Name
```

## Add an essay

On your phone, open the repository on GitHub in a browser. Choose **Add file → Create new file** and enter a path like:

`_posts/2026-12-11-a-short-title.md`

Paste this at the top, then write the essay below the second `---` using Markdown:

```markdown
---
layout: post
title: "A Short Title"
date: 2026-12-11
type: essay
---

Write your essay here.
```

Set `type: travel`, `type: essay`, or `type: fiction` at the top of the Markdown file to choose its homepage filter. Omit `type` or use `type: misc` for writing that appears only under All.

Use the same date in the filename and `date` field. To edit an essay, open its file in `_posts/` and tap the pencil/edit control. Commit the change to the production branch (usually `main`) to publish it. GitHub's browser editor supports creating files in folders by typing the folder path in the filename field. [GitHub instructions](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files)

### Optional footnotes

Use the same marker twice, once in the sentence and once below the text. Leave a blank line before the note.

```markdown
I kept the original ticket.[^1]

[^1]: The ink is almost gone.
```

Readers can tap the number to open or close the note. Progress and links to the previous and next piece of the same type are automatic.

## Change the homepage bio

Edit the paragraph under `bio: >-` in `_data/site.yml`.

## Update the Travel Log

With the repository connected, tell ChatGPT something like “I arrived in Japan on March 14, 2027. Add it to my Travel Log.” Include the arrival date when catching up after time offline. Ask to publish when ready.

Append an entry at the bottom of `_data/travel.yml` for each arrival, including return visits. The Travel Log displays your current stay above the list of previous visits, newest first. For arrivals with the same date or month, enter them in travel order. The last one listed is the most recent. The website never checks your device location.

```yaml
- date: "2027-03-14"
  country: Japan
  cities: [Tokyo, Kyoto, Osaka]
```

The `cities` line is optional. List cities in the order you visited them. Selecting a visit reveals its cities and closes the previous visit. Leave the line out for a plain entry.

Use a quoted `"YYYY-MM"` if only the month is known. A city or region can go in an optional `place` field on the same entry. If two visits share a date, the first can use the date as its key. Give later visits a unique `id` such as `us-2026-10` for linking.

## Optional fields for individual posts

Regular Markdown posts need no changes. Add one of these lines between the opening and closing `---` when relevant.

| Field | What it does |
| --- | --- |
| `review: "On the Road"` | Links that title in Book Club to this post. Match the title in `_data/bookclub.yml` exactly. Use `type: essay` for the Essays filter. |
| `place: Japan` | Lists the post under the latest matching country or place on or before the publication date. |
| `visit: "2027-03-14"` | Links to a specific visit even if you write about it later. Use the entry’s `id` instead of the date if it has one. This takes priority over `place`. |

Use `type: travel` to include a piece in the Travel filter with or without a visit. Reviews and travel writing live in `_posts` once and remain searchable on the homepage.

## Recommend an article

Add a title, an optional author and a full link at the top of `_data/articles.yml`. Every entry appears under Recommendations in file order. All books stays book-only. Click either count to filter, then click it again to show both sections.

## Update the books list

Edit `_data/books.yml`. Each book is one small block. On your phone, use the browser's **Find in Page** command to locate an existing title, then edit only the field you need. Add this block at the end for a new book; the site sorts the list by title automatically:

```yaml
- title: "Book title"
  author: "Author name"
  recommend: false
  rating: null
  original_year: null
  pages: null
  date_read: "2026-12-11"
```

Change `recommend` to `true` to show the book in the recommendations list. Use a quoted date like `"2026-12-11"`, a quoted year like `"2026"`, or `null` if the year is unknown. When editing an existing book, change only the field you need.

To group a series in All books, give each book the same `series` name and a `volume` number starting at 1. Each book still counts individually, and its `recommend` flag controls whether it appears in Recommendations. Date sorting uses the first or last read date among the matching volumes.

## After you commit

Cloudflare Pages builds the site from the commit. Check the commit or deployment status in GitHub/Cloudflare if the change does not appear after the build finishes.
