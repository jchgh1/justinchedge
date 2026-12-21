---
layout: post
title: Quotes I Like
date: 2026-12-20
type: essay
permalink: /quotes-i-like/
---

{% for quote in site.data.quotes %}
> {{ quote.text }}
>
> **{{ quote.author }}**

{% endfor %}
