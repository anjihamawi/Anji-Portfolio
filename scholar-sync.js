/* ============================================================================
   Automatic Live Publications Sync for Anji Ayman Hamwi's LEGO AI Portfolio
   ----------------------------------------------------------------------------
   Zero-touch auto-updating architecture:
   1. Loads instant local seed + optional data/publications.json (kept fresh
      automatically by .github/workflows/sync-publications.yml on GitHub Pages).
   2. Live-queries official CORS-enabled academic indexes directly in the browser:
      - OpenAlex API (verified Author ID A5139009053 + exact name search)
      - Crossref API (catches brand-new DOIs the day publishers mint them)
   3. Automatically classifies every discovered paper into the matching LEGO
      research section (Security, Language, Task, Knowledge, Inference &
      Compression, FlyMind, Physical AI) and renders it live under that section
      alongside Anji's Google Scholar link.
   ============================================================================ */
(function(){
  // TIP: Paste your personal Google Scholar profile URL here once you copy it
  // (e.g. 'https://scholar.google.com/citations?user=YOUR_ID&hl=en')
  const CONFIG = {
    authorName: 'Anji Ayman Hamwi',
    openalexId: 'A5139009053',
    googleScholarUrl: 'https://scholar.google.com/scholar?q=%22Anji+Ayman+Hamwi%22',
    cacheKey: 'anji_lego_pubs_v1',
    cacheTtlMs: 30 * 60 * 1000 // refresh live every 30 minutes (or immediately via button)
  };

  // Instant built-in seed so the portfolio renders immediately even offline / file://
  const SEED_PUBS = [
    {
      id: '10.1038/s41598-026-58750-1',
      title: 'FL-TWIN: A Unified Federated Learning System for Intrusion Detection with Digital Twins Modelling',
      venue: 'Scientific Reports · Nature Portfolio',
      year: 2026,
      doi: '10.1038/s41598-026-58750-1',
      url: 'https://doi.org/10.1038/s41598-026-58750-1',
      citations: 6,
      authors: ['Anji Ayman Hamwi', 'Meenakshi Mittal'],
      sections: ['security']
    }
  ];

  // Keyword rules that automatically place any new publication under its matching LEGO pillar
  const SECTION_RULES = [
    {
      id: 'security',
      label: 'LEGO Security',
      keywords: [
        'fl-twin', 'federated', 'digital twin', 'intrusion', 'ddos', 'cybersecurity',
        'cyber security', 'security', 'privacy', 'adversarial', 'blockchain',
        'poisoning', 'backdoor', 'attack', 'differential privacy', 'ids'
      ]
    },
    {
      id: 'language',
      label: 'LEGO Language',
      keywords: [
        'lego language', 'multilingual', 'cross-lingual', 'language module', 'language brick',
        'arabic', 'english', 'russian', 'hindi', 'german', 'turkish', 'linguistic', 'translation', 'nlp', 'subnetwork', 'language'
      ]
    },
    {
      id: 'task-knowledge',
      label: 'LEGO Task & Knowledge',
      keywords: [
        'lego task', 'lego knowledge', 'skill brick', 'skill module', 'task decomposition',
        'multi-task', 'compositional', 'task transfer', 'modular task', 'task arithmetic',
        'knowledge edit', 'knowledge plug', 'unlearning', 'continual learning',
        'catastrophic forgetting', 'knowledge injection', 'model editing', 'memory module', 'knowledge', 'skills'
      ]
    },
    {
      id: 'speed',
      label: 'LEGO Inference & Compression',
      keywords: [
        'qira', 'kera', 'early exit', 'early-exit', 'inference', 'compression',
        'quantum', 'superposition', 'physics-inspired', 'physics', 'chemistry', 'chemical',
        'mathematics', 'mathematical', 'pruning', 'quantization', 'distillation',
        'compact model', 'efficiency', 'acceleration', 'faster', 'smaller'
      ]
    },
    {
      id: 'flymind',
      label: 'LEGO FlyMind',
      keywords: [
        'flymind', 'drosophila', 'fly brain', 'connectome', 'biological neuron',
        'spiking', 'neuromorphic', 'super ai', 's(ai)', 'brain-inspired', 'scratch'
      ]
    },
    {
      id: 'physical',
      label: 'LEGO Physical AI',
      keywords: [
        'physical ai', 'humanoid', 'robot', 'robotics', 'embodied', 'mars',
        'locomotion', 'manipulation', 'motor control', 'autonomous agent'
      ]
    }
  ];

  function normTitle(s){
    return (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function cleanDoi(d){
    if(!d) return '';
    return String(d).replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim().toLowerCase();
  }

  function isAnjiAuthor(authorList){
    if(!Array.isArray(authorList) || !authorList.length) return false;
    return authorList.some(a => {
      const n = String(a || '').toLowerCase();
      return n.includes('hamwi') && (n.includes('anji') || n.includes('a.'));
    });
  }

  function classifySections(pub){
    if(Array.isArray(pub.sections) && pub.sections.length) return pub.sections;
    const hay = `${pub.title || ''} ${pub.abstract || ''} ${(pub.topics || []).join(' ')}`.toLowerCase();
    const scored = SECTION_RULES.map(rule => {
      let score = 0;
      for(const kw of rule.keywords){
        if(hay.includes(kw)) score += kw.includes(' ') ? 3 : 1;
      }
      return { id: rule.id, score };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

    if(!scored.length) return ['language']; // fallback to modular LEGO core
    const top = scored[0].score;
    // Assign primary section (+ secondary only if very strong co-match)
    return scored.filter(x => x.score >= Math.max(3, top * 0.7)).slice(0, 2).map(x => x.id);
  }

  function mergePubs(lists){
    const map = new Map();
    for(const list of lists){
      for(const raw of (list || [])){
        if(!raw || !raw.title) continue;
        const doi = cleanDoi(raw.doi || raw.id);
        const key = doi || normTitle(raw.title);
        const prev = map.get(key);
        const sections = classifySections(raw);
        if(!prev){
          map.set(key, {
            id: doi || key,
            title: raw.title.trim(),
            venue: raw.venue || 'Published Research',
            year: Number(raw.year) || '',
            doi,
            url: raw.url || (doi ? `https://doi.org/${doi}` : CONFIG.googleScholarUrl),
            citations: typeof raw.citations === 'number' ? raw.citations : null,
            authors: raw.authors || [],
            sections
          });
        } else {
          // Keep richest metadata & highest citation count
          if((raw.citations || 0) > (prev.citations || 0)) prev.citations = raw.citations;
          if(raw.venue && raw.venue.length > (prev.venue || '').length) prev.venue = raw.venue;
          if(raw.url && (!prev.url || prev.url.includes('scholar.google.com'))) prev.url = raw.url;
          if(raw.year && !prev.year) prev.year = Number(raw.year);
          prev.sections = [...new Set([...(prev.sections || []), ...sections])];
        }
      }
    }
    return [...map.values()].sort((a, b) => (b.year || 0) - (a.year || 0));
  }

  function decodeOpenAlexAbstract(inv){
    if(!inv || typeof inv !== 'object') return '';
    const words = [];
    for(const [w, positions] of Object.entries(inv)){
      for(const p of positions) words[p] = w;
    }
    return words.filter(Boolean).join(' ');
  }

  function parseOpenAlexWork(w){
    const authors = (w.authorships || []).map(a => a.author && a.author.display_name).filter(Boolean);
    const doi = cleanDoi(w.doi);
    const src = w.primary_location && w.primary_location.source && w.primary_location.source.display_name;
    const topics = (w.topics || []).map(t => t.display_name).filter(Boolean);
    return {
      id: doi || w.id,
      title: w.display_name || w.title || '',
      venue: src || 'Indexed Publication',
      year: w.publication_year || '',
      doi,
      url: doi ? `https://doi.org/${doi}` : (w.primary_location && w.primary_location.landing_page_url) || w.id,
      citations: typeof w.cited_by_count === 'number' ? w.cited_by_count : null,
      authors,
      topics,
      abstract: decodeOpenAlexAbstract(w.abstract_inverted_index)
    };
  }

  async function fetchOpenAlex(){
    const urls = [
      `https://api.openalex.org/works?filter=author.id:${CONFIG.openalexId}&sort=publication_year:desc&per-page=25`,
      `https://api.openalex.org/works?filter=raw_author_name.search:${encodeURIComponent(CONFIG.authorName)}&sort=publication_year:desc&per-page=25`
    ];
    const results = [];
    await Promise.all(urls.map(async u => {
      try{
        const res = await fetch(u, { headers: { Accept: 'application/json' } });
        if(!res.ok) return;
        const json = await res.json();
        for(const w of (json.results || [])){
          const p = parseOpenAlexWork(w);
          if(p.title && isAnjiAuthor(p.authors)) results.push(p);
        }
      }catch(_){}
    }));
    return results;
  }

  async function fetchCrossref(){
    try{
      const url = `https://api.crossref.org/works?query.author=${encodeURIComponent(CONFIG.authorName)}&rows=20&sort=published&order=desc`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if(!res.ok) return [];
      const json = await res.json();
      const out = [];
      for(const item of ((json.message && json.message.items) || [])){
        const authors = (item.author || []).map(a => [a.given, a.family].filter(Boolean).join(' '));
        if(!isAnjiAuthor(authors)) continue;
        const title = Array.isArray(item.title) ? item.title[0] : item.title;
        if(!title) continue;
        const venue = (Array.isArray(item['container-title']) ? item['container-title'][0] : item['container-title']) || 'Published Research';
        const parts = (item.published && item.published['date-parts'] && item.published['date-parts'][0])
          || (item.issued && item.issued['date-parts'] && item.issued['date-parts'][0]) || [];
        const doi = cleanDoi(item.DOI);
        out.push({
          id: doi || normTitle(title),
          title,
          venue,
          year: parts[0] || '',
          doi,
          url: doi ? `https://doi.org/${doi}` : item.URL,
          citations: typeof item['is-referenced-by-count'] === 'number' ? item['is-referenced-by-count'] : null,
          authors
        });
      }
      return out;
    }catch(_){
      return [];
    }
  }

  async function fetchLocalJson(){
    if(location.protocol === 'file:') return [];
    try{
      const res = await fetch('data/publications.json?t=' + Math.floor(Date.now() / 60000));
      if(!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json.publications) ? json.publications : [];
    }catch(_){
      return [];
    }
  }

  function esc(s){
    return String(s || '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  function scholarSearchUrl(queryHint){
    if(CONFIG.googleScholarUrl.includes('/citations?')) return CONFIG.googleScholarUrl;
    if(!queryHint) return CONFIG.googleScholarUrl;
    return `https://scholar.google.com/scholar?q=${encodeURIComponent('"' + CONFIG.authorName + '" ' + queryHint)}`;
  }

  function renderShelves(pubs, syncState){
    // Also populate any standalone Google Scholar links in Hero / Contact
    document.querySelectorAll('[data-scholar-link]').forEach(a => {
      a.href = CONFIG.googleScholarUrl;
    });

    document.querySelectorAll('.pub-shelf[data-pub-section]').forEach(el => {
      const secId = el.getAttribute('data-pub-section');
      const hint = el.getAttribute('data-scholar-hint') || '';
      const matched = pubs.filter(p => (p.sections || []).includes(secId));
      const scholarHref = scholarSearchUrl(hint);

      if(matched.length){
        el.innerHTML = `
          <div class="pub-list">
            ${matched.map(p => `
              <article class="pub-card glow-box">
                <div class="pub-meta">
                  <span class="pub-badge"><i></i>${esc(p.venue)}${p.year ? ' · ' + esc(p.year) : ''}</span>
                  ${p.citations !== null && p.citations > 0 ? `<span class="pub-cite">${p.citations} citation${p.citations === 1 ? '' : 's'}</span>` : ''}
                </div>
                <h4>${esc(p.title)}</h4>
                <div class="pub-actions">
                  <a class="btn pub-btn" href="${esc(p.url)}" target="_blank" rel="noopener">Read paper ↗</a>
                  <a class="pub-scholar" href="${esc(scholarHref)}" target="_blank" rel="noopener">
                    <span class="s-dot"></span>Google Scholar ↗
                  </a>
                </div>
              </article>
            `).join('')}
          </div>
        `;
      } else {
        const statusText = syncState === 'syncing'
          ? 'Checking Google Scholar & academic indexes…'
          : 'Auto-synced · Upcoming papers in this LEGO pillar appear here automatically';
        el.innerHTML = `
          <div class="pub-empty">
            <span class="pub-live"><i class="${syncState === 'syncing' ? 'spin' : ''}"></i>${esc(statusText)}</span>
            <a class="pub-scholar" href="${esc(scholarHref)}" target="_blank" rel="noopener">
              <span class="s-dot"></span>Google Scholar ↗
            </a>
          </div>
        `;
      }
    });
  }

  function readCache(){
    try{
      const raw = localStorage.getItem(CONFIG.cacheKey);
      if(!raw) return null;
      return JSON.parse(raw);
    }catch(_){
      return null;
    }
  }

  function writeCache(pubs){
    try{
      localStorage.setItem(CONFIG.cacheKey, JSON.stringify({ ts: Date.now(), pubs }));
    }catch(_){}
  }

  async function syncPublications(force = false){
    const cached = readCache();
    const initial = mergePubs([SEED_PUBS, cached && cached.pubs]);
    renderShelves(initial, 'syncing');

    const fresh = cached && (Date.now() - cached.ts < CONFIG.cacheTtlMs);
    if(fresh && !force){
      renderShelves(initial, 'synced');
      return;
    }

    const [localJson, openAlex, crossref] = await Promise.all([
      fetchLocalJson(),
      fetchOpenAlex(),
      fetchCrossref()
    ]);

    const merged = mergePubs([SEED_PUBS, localJson, openAlex, crossref]);
    writeCache(merged);
    renderShelves(merged, 'synced');
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', () => syncPublications(false));
  } else {
    syncPublications(false);
  }
})();
