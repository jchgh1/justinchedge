# Updating Justin's website from your phone

The site is built with Jekyll. A commit to the production branch on GitHub starts a Cloudflare Pages deployment.

## Quick guide

| To change | Edit this file |
| --- | --- |
| Add or revise an essay | `_posts/YYYY-MM-DD-your-title.md` |
| Change the homepage bio or pinned links | `_data/site.yml` |
| Add a book, change its read date, or recommend it | `_data/books.yml` |

You usually only need these files. Leave the HTML, CSS, JavaScript, and `_config.yml` alone unless you want to change how the site works or looks.

## Private tracker and quotes

Triple-click **Justin Hedge** in the top-left corner of the homepage to open the tracker. Enter the password `jazz`. Update these files to change the lists:

- `_data/tracker_read.yml`
- `_data/tracker_listen.yml`
- `_data/tracker_watch.yml`
- `_data/tracker_misc.yml`
- `_data/tracker_todo.yml`

Add items under `items` with a title. `url` and `done` are optional. Commit the changes to publish them, then open the site from any device. The password screen is a casual visual lock. The published page and YAML data are public in this static site.

```yaml
items:
  - title: "A book, movie, podcast, or task"
    url: "https://example.com"
    done: false
```

Add favorite quotes to `_data/quotes.yml`. Each quote needs `text` and `author` fields. The Quotes I Like page groups them by author. An author with multiple quotes can be expanded. Add an optional `book` field to show the source below the author.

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

Set `type: travel`, `type: essay`, or `type: fiction` at the top of the Markdown file to choose its homepage filter. Omit `type` or use `type: misc` for writing that appears only under All. The two pinned pages appear under All.

Use the same date in the filename and `date` field. To edit an essay, open its file in `_posts/` and tap the pencil/edit control. Commit the change to the production branch (usually `main`) to publish it. GitHub's browser editor supports creating files in folders by typing the folder path in the filename field. [GitHub instructions](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files)

### Optional footnotes

Use the same marker twice, once in the sentence and once below the text. Leave a blank line before the note.

```markdown
I kept the original ticket.[^1]

[^1]: The ink is almost gone.
```

Readers can tap the number to open or close the note. Progress and links to the previous and next piece of the same type are automatic.

## Change the homepage bio or pinned links

Edit `_data/site.yml`.

- Replace the text under `bio: >-` to update the homepage paragraph.
- Under `pinned_posts:`, edit a pinned item's `title`, `url`, or `date`.
- To pin another item, copy the three indented fields under the existing list item. Use a site path for `url`, such as `/reading.html` or `/your-post-title/`.

Keep text values indented under their labels. Put quotes around dates in `YYYY-MM-DD` format.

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

Change `recommend` to `true` to show the book in the recommendations list. Use `date_read: null` if you do not know the date; otherwise use `YYYY-MM-DD`. When editing an existing book, change only the field you need.

## After you commit

Cloudflare Pages builds the site from the commit. Check the commit or deployment status in GitHub/Cloudflare if the change does not appear after the build finishes.
