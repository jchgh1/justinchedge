---
layout: post
title: Quotes I Like
date: 2026-12-20
type: essay
permalink: /quotes-i-like/
---

{% for quote in site.data.quotes %}
<div class="quote-entry">
  <p class="quote-text">{{ quote.text }}</p>
  <p class="quote-author">{{ quote.author }}</p>
</div>
{% endfor %}
