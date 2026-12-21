---
layout: post
title: Quotes I Like
date: 2026-12-20
type: essay
permalink: /quotes-i-like/
---

{% assign quotes_by_author = site.data.quotes | group_by: "author" %}
{% for author_group in quotes_by_author %}
  {% assign first_quote = author_group.items | first %}
  {% assign quote_count = author_group.items | size %}
<details class="quote-author-group">
  <summary class="quote-author-toggle">
    <div class="quote-entry">
      <p class="quote-text">{{ first_quote.text | escape }}</p>
    </div>
    <span class="quote-author-name">{{ author_group.name | escape }}</span>
    {% if quote_count > 1 %}<span class="quote-more">more</span>{% endif %}
  </summary>
  {% if quote_count > 1 %}
    {% for quote in author_group.items offset:1 %}
  <div class="quote-entry quote-extra">
    <p class="quote-text">{{ quote.text | escape }}</p>
  </div>
    {% endfor %}
  {% endif %}
</details>
{% endfor %}
